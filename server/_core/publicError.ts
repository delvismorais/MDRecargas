import type { TRPCError } from "@trpc/server";

const TECHNICAL_PATTERNS = [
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
  /trpc(clienterror)?/i,
  /at\s+\w+\s+\(/i,
  /ECONN(REFUSED|RESET|TIMEDOUT)/i,
  /ETIMEDOUT/i,
  /fetch failed/i,
  /internal server error/i,
];

function getFirstValidationMessage(cause: unknown) {
  if (!cause || typeof cause !== "object") return "";
  const issues = (cause as { issues?: Array<{ message?: unknown }> }).issues;
  const message = issues?.find((issue) => typeof issue.message === "string")?.message;
  return typeof message === "string" ? message.trim() : "";
}

function isTechnical(message: string) {
  return TECHNICAL_PATTERNS.some((pattern) => pattern.test(message));
}

export function sanitizePublicError(error: Pick<TRPCError, "code" | "message" | "cause">) {
  const validationMessage = getFirstValidationMessage(error.cause);
  if (validationMessage && validationMessage.length <= 180) return validationMessage;

  const message = typeof error.message === "string" ? error.message.replace(/\s+/g, " ").trim() : "";
  if (/unauthorized/i.test(message)) return "A sua sessão expirou. Entre novamente.";
  if (/forbidden/i.test(message)) return "Não tem permissão para realizar esta ação.";
  if (!message || isTechnical(message) || message.length > 220) return "Não foi possível concluir esta operação. Tente novamente.";
  return message;
}
