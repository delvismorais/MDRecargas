type ErrorLike = {
  message?: unknown;
  data?: {
    message?: unknown;
    zodError?: {
      fieldErrors?: Record<string, string[] | undefined>;
      formErrors?: string[];
    };
  };
  shape?: {
    message?: unknown;
    data?: {
      message?: unknown;
      zodError?: {
        fieldErrors?: Record<string, string[] | undefined>;
        formErrors?: string[];
      };
    };
  };
};

const TECHNICAL_ERROR_PATTERNS = [
  /failed query/i,
  /database (not available|error|connection)/i,
  /unknown column/i,
  /sql syntax/i,
  /select .* from/i,
  /insert .* into/i,
  /update .* set/i,
  /delete .* from/i,
  /stack trace/i,
  /referenceerror/i,
  /typeerror/i,
  /syntaxerror/i,
  /\btrpc(clienterror)?\b/i,
  /\b(error|exception)\s*:\s*\w+\.(ts|tsx|js)/i,
  /at\s+\w+\s+\(/i,
  /ECONN(REFUSED|RESET|TIMEDOUT)/i,
  /ETIMEDOUT/i,
  /fetch failed/i,
  /internal server error/i,
  /unauthorized/i,
  /forbidden/i,
];

function asText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function extractStructuredMessage(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    for (const issue of value) {
      const message = extractStructuredMessage(issue);
      if (message) return message;
    }
    return undefined;
  }

  if (!value || typeof value !== "object") return undefined;
  const record = value as Record<string, unknown>;
  const direct = asText(record.message);
  if (direct) return direct;
  const issues = record.issues;
  if (Array.isArray(issues)) return extractStructuredMessage(issues);
  return undefined;
}

function extractRawMessage(error: unknown) {
  if (!error) return "";
  if (typeof error === "string") return error.trim();
  if (typeof error !== "object") return "";

  const candidate = error as ErrorLike;
  const zod = candidate.data?.zodError || candidate.shape?.data?.zodError;
  if (zod) {
    const fieldMessage = Object.values(zod.fieldErrors || {}).flat().find(Boolean);
    if (fieldMessage) return fieldMessage;
    const formMessage = zod.formErrors?.find(Boolean);
    if (formMessage) return formMessage;
  }

  const structured = extractStructuredMessage(candidate.data?.message) || extractStructuredMessage(candidate.shape?.data?.message);
  if (structured) return structured;
  return asText(candidate.message);
}

function isTechnicalMessage(message: string) {
  return TECHNICAL_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

export function getFriendlyErrorMessage(error: unknown, fallback = "Não foi possível concluir esta operação. Tente novamente.") {
  const raw = extractRawMessage(error).replace(/^TRPCClientError:\s*/i, "").trim();
  if (!raw) return fallback;

  let message = raw;
  if ((raw.startsWith("[") && raw.endsWith("]")) || (raw.startsWith("{") && raw.endsWith("}"))) {
    try {
      const parsed = JSON.parse(raw);
      message = extractStructuredMessage(parsed) || "";
    } catch {
      return fallback;
    }
  }

  message = message.replace(/\s+/g, " ").trim();
  if (!message || isTechnicalMessage(message) || message.length > 220) return fallback;
  return message;
}
