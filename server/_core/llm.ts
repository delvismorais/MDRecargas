import { GoogleGenAI } from "@google/genai";
import { ENV } from "./env";

// --- Tipos de dados (mantidos para compatibilidade com a estrutura original) ---

export type Role = "system" | "user" | "assistant" | "tool" | "function";

export type TextContent = {
  type: "text";
  text: string;
};

export type ImageContent = {
  type: "image_url";
  image_url: {
    url: string;
    detail?: "auto" | "low" | "high";
  };
};

export type FileContent = {
  type: "file_url";
  file_url: {
    url: string;
    mime_type?: "audio/mpeg" | "audio/wav" | "application/pdf" | "audio/mp4" | "video/mp4";
  };
};

export type MessageContent = string | TextContent | ImageContent | FileContent;

export type Message = {
  role: Role;
  content: MessageContent | MessageContent[];
  name?: string;
  tool_call_id?: string;
  tool_calls?: ToolCall[];
};

export type Tool = {
  type: "function";
  function: {
    name: string;
    description?: string;
    parameters?: Record<string, unknown>;
  };
};

export type ToolChoicePrimitive = "none" | "auto" | "required";
export type ToolChoiceByName = { name: string };
export type ToolChoiceExplicit = {
  type: "function";
  function: {
    name: string;
  };
};

export type ToolChoice =
  | ToolChoicePrimitive
  | ToolChoiceByName
  | ToolChoiceExplicit;

export type InvokeParams = {
  messages: Message[];
  tools?: Tool[];
  toolChoice?: ToolChoice;
  tool_choice?: ToolChoice;
  maxTokens?: number;
  max_tokens?: number;
  outputSchema?: OutputSchema;
  output_schema?: OutputSchema;
  responseFormat?: ResponseFormat;
  response_format?: ResponseFormat;
};

export type ToolCall = {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
};

export type InvokeResult = {
  id: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: Role;
      content: string | Array<TextContent | ImageContent | FileContent>;
      tool_calls?: ToolCall[];
    };
    finish_reason: string | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
};

export type JsonSchema = {
  name: string;
  schema: Record<string, unknown>;
  strict?: boolean;
};

export type OutputSchema = JsonSchema;

export type ResponseFormat =
  | { type: "text" }
  | { type: "json_object" }
  | { type: "json_schema"; json_schema: JsonSchema };

// --- Funções de Adaptação ---

/**
 * Converte o array de mensagens no formato compatível com a API do Gemini.
 * Lida corretamente com tool_calls do assistant e tool responses.
 */
function toGeminiMessages(messages: Message[]): any[] {
  return messages.map(msg => {
    let parts: any[] = [];

    // 1. Mensagem do assistant com tool_calls → model com functionCall parts
    if (msg.role === "assistant" && msg.tool_calls && msg.tool_calls.length > 0) {
      for (const tc of msg.tool_calls) {
        let args: any = {};
        try {
          args = JSON.parse(tc.function.arguments);
        } catch {}
        parts.push({
          functionCall: {
            name: tc.function.name,
            args: args,
          }
        });
      }
      // Se também tiver texto, adicionar
      if (msg.content && typeof msg.content === "string" && msg.content.trim()) {
        parts.unshift({ text: msg.content });
      }
      return { role: "model", parts };
    }

    // 2. Mensagem de tool/function → functionResponse
    if (msg.role === "tool" || msg.role === "function") {
      const contentStr = typeof msg.content === "string" ? msg.content : 
        Array.isArray(msg.content) ? msg.content.map((p: any) => typeof p === "string" ? p : p.text || "").join("") : "";
      parts = [{
        functionResponse: {
          name: msg.name || "unknown",
          response: {
            content: contentStr
          }
        }
      }];
      return { role: "user", parts };
    }

    // 3. Mensagens normais (system, user, assistant sem tool_calls)
    const contentArray = Array.isArray(msg.content) ? msg.content : [msg.content];
    for (const part of contentArray) {
      if (typeof part === "string") {
        if (part.trim()) parts.push({ text: part });
      } else if (part && (part as any).type === "text") {
        parts.push({ text: (part as TextContent).text });
      }
    }

    // Garantir que parts não está vazio
    if (parts.length === 0) {
      parts.push({ text: " " });
    }

    let role: string;
    if (msg.role === "system") role = "user"; // será extraído como systemInstruction antes
    else if (msg.role === "assistant") role = "model";
    else role = "user";

    return { role, parts };
  });
}

/**
 * Converte as ferramentas (tools) no formato compatível com a API do Gemini.
 * Agrupa todas as function declarations em um único objeto tools.
 */
function toGeminiTools(tools: Tool[]): any[] {
  // Gemini espera um array com um objeto contendo functionDeclarations
  const declarations = tools.map(tool => ({
    name: tool.function.name,
    description: tool.function.description || "",
    // A API Gemini recebe JSON Schema padrão neste campo. O campo `parameters`
    // exige enums SchemaType do Google e rejeita o formato OpenAI usado pelo router.
    parametersJsonSchema: tool.function.parameters || { type: "object", properties: {} },
  }));
  return [{ functionDeclarations: declarations }];
}

/**
 * Converte o resultado da API do Gemini para o formato de retorno do projeto.
 * Lida com múltiplos parts (texto + functionCall).
 */
function toInvokeResult(geminiResult: any, model: string): InvokeResult {
  const candidate = geminiResult.candidates?.[0];
  if (!candidate || !candidate.content) {
    return {
      id: "0",
      created: Math.floor(Date.now() / 1000),
      model,
      choices: [{
        index: 0,
        message: {
          role: "assistant",
          content: "Desculpe, não consegui processar sua pergunta. Tente novamente.",
          tool_calls: undefined,
        },
        finish_reason: "stop",
      }],
      usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
    };
  }

  const message = candidate.content;
  let content: string | Array<TextContent | ImageContent | FileContent> = "";
  let tool_calls: ToolCall[] | undefined = undefined;

  if (message.parts && message.parts.length > 0) {
    const textParts: string[] = [];
    const functionCalls: ToolCall[] = [];

    for (const part of message.parts) {
      if (part.text) {
        textParts.push(part.text);
      } else if (part.functionCall) {
        functionCalls.push({
          id: `call_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          type: "function",
          function: {
            name: part.functionCall.name,
            arguments: JSON.stringify(part.functionCall.args || {}),
          }
        });
      }
    }

    if (functionCalls.length > 0) {
      tool_calls = functionCalls;
      content = textParts.join("\n") || "";
    } else {
      content = textParts.join("\n") || "";
    }
  }

  return {
    id: String(candidate.index || "0"),
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [{
      index: 0,
      message: {
        role: "assistant",
        content: content,
        tool_calls: tool_calls,
      },
      finish_reason: candidate.finishReason || "stop",
    }],
    usage: {
      prompt_tokens: geminiResult.usageMetadata?.promptTokenCount || 0,
      completion_tokens: geminiResult.usageMetadata?.candidatesTokenCount || 0,
      total_tokens: geminiResult.usageMetadata?.totalTokenCount || 0,
    }
  };
}

// --- Integração interna OpenAI-compatible ---

function forgeChatUrl() {
  const base = ENV.forgeApiUrl.replace(/\/$/, "");
  return base.endsWith("/v1") ? `${base}/chat/completions` : `${base}/v1/chat/completions`;
}

function toForgeMessage(message: Message): Record<string, unknown> {
  const content = Array.isArray(message.content)
    ? message.content.map((part: any) => typeof part === "string" ? part : part.text || "").join("\n")
    : message.content;

  if (message.role === "tool") {
    return {
      role: "tool",
      content: typeof content === "string" ? content : JSON.stringify(content),
      tool_call_id: message.tool_call_id,
      name: message.name,
    };
  }

  const result: Record<string, unknown> = { role: message.role, content: content || "" };
  if (message.name) result.name = message.name;
  if (message.tool_calls) result.tool_calls = message.tool_calls;
  return result;
}

async function invokeOpenAICompatibleProvider(params: InvokeParams, options: { baseUrl: string; apiKey: string; model: string; provider: string }): Promise<InvokeResult> {
  const base = options.baseUrl.replace(/\/$/, "");
  const url = base.endsWith("/v1") ? `${base}/chat/completions` : `${base}/v1/chat/completions`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${options.apiKey}`,
      ...(options.provider === "openrouter" ? {
        "HTTP-Referer": "https://recargas.morasio.shop",
        "X-Title": "MD Recargas Assistente",
      } : {}),
    },
    body: JSON.stringify({
      model: options.model,
      messages: params.messages.map(toForgeMessage),
      tools: params.tools,
      tool_choice: params.tool_choice || params.toolChoice,
      max_tokens: params.maxTokens || params.max_tokens || 1200,
      ...(params.response_format || params.responseFormat ? { response_format: params.response_format || params.responseFormat } : {}),
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`${options.provider} respondeu HTTP ${response.status}: ${payload?.error?.message || "erro desconhecido"}`);
  }

  return {
    id: payload.id || `${options.provider}_${Date.now()}`,
    created: payload.created || Math.floor(Date.now() / 1000),
    model: payload.model || options.model,
    choices: (payload.choices || []).map((choice: any) => ({
      index: choice.index || 0,
      message: {
        role: "assistant" as const,
        content: typeof choice.message?.content === "string" ? choice.message.content : "",
        tool_calls: choice.message?.tool_calls,
      },
      finish_reason: choice.finish_reason || "stop",
    })),
    usage: payload.usage,
  };
}

async function invokeForgeLLM(params: InvokeParams): Promise<InvokeResult> {
  const response = await fetch(forgeChatUrl(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ENV.forgeApiKey}`,
    },
    body: JSON.stringify({
      model: ENV.llmModel,
      messages: params.messages.map(toForgeMessage),
      tools: params.tools,
      tool_choice: params.tool_choice || params.toolChoice,
      ...(ENV.llmModel.toLowerCase().includes("claude")
        ? { max_tokens: params.maxTokens || params.max_tokens || 1200 }
        : { max_completion_tokens: params.maxTokens || params.max_tokens || 1200 }),
      ...(params.response_format || params.responseFormat ? { response_format: params.response_format || params.responseFormat } : {}),
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`LLM interno respondeu HTTP ${response.status}: ${payload?.error?.message || "erro desconhecido"}`);
  }

  return {
    id: payload.id || `forge_${Date.now()}`,
    created: payload.created || Math.floor(Date.now() / 1000),
    model: payload.model || ENV.llmModel,
    choices: (payload.choices || []).map((choice: any) => ({
      index: choice.index || 0,
      message: {
        role: "assistant" as const,
        content: typeof choice.message?.content === "string" ? choice.message.content : "",
        tool_calls: choice.message?.tool_calls,
      },
      finish_reason: choice.finish_reason || "stop",
    })),
    usage: payload.usage,
  };
}

export function isLLMConfigured() {
  return Boolean(
    (ENV.llmProvider === "openrouter" && ENV.openRouterApiKey) ||
    (ENV.llmProvider === "groq" && ENV.groqApiKey) ||
    (ENV.llmProvider === "forge" && ENV.forgeApiUrl && ENV.forgeApiKey) ||
    (ENV.llmProvider === "gemini" && ENV.geminiApiKey) ||
    (ENV.llmProvider === "auto" && (ENV.openRouterApiKey || ENV.groqApiKey || (ENV.forgeApiUrl && ENV.forgeApiKey) || ENV.geminiApiKey))
  );
}

// --- Função Principal de Invocação ---

export async function invokeLLM(params: InvokeParams): Promise<InvokeResult> {
  const providers: Array<{ name: string; enabled: boolean; run: () => Promise<InvokeResult> }> = [
    { name: "openrouter", enabled: Boolean(ENV.openRouterApiKey), run: () => invokeOpenAICompatibleProvider(params, { baseUrl: "https://openrouter.ai/api", apiKey: ENV.openRouterApiKey, model: ENV.openRouterModel, provider: "openrouter" }) },
    { name: "groq", enabled: Boolean(ENV.groqApiKey), run: () => invokeOpenAICompatibleProvider(params, { baseUrl: "https://api.groq.com/openai", apiKey: ENV.groqApiKey, model: ENV.groqModel, provider: "groq" }) },
    { name: "forge", enabled: Boolean(ENV.forgeApiUrl && ENV.forgeApiKey), run: () => invokeForgeLLM(params) },
  ];

  if (ENV.llmProvider !== "auto") {
    const selected = providers.find((provider) => provider.name === ENV.llmProvider);
    if (selected?.enabled) {
      try {
        console.log(`[LLM] Invocando provedor selecionado: ${selected.name}`);
        return await selected.run();
      } catch (error: any) {
        console.error(`[LLM] Falha no provedor ${selected.name}:`, error?.message || error);
      }
    }
  } else {
    for (const provider of providers) {
      if (!provider.enabled) continue;
      try {
        console.log(`[LLM] Invocando provedor: ${provider.name}`);
        return await provider.run();
      } catch (error: any) {
        console.error(`[LLM] Falha no provedor ${provider.name}:`, error?.message || error);
      }
    }
  }

  if (!ENV.geminiApiKey) {
    throw new Error("Nenhum provedor de IA está configurado. Configure OPENROUTER_API_KEY, GROQ_API_KEY, BUILT_IN_FORGE_API_URL/BUILT_IN_FORGE_API_KEY ou GEMINI_API_KEY.");
  }
  const model = ENV.geminiModel;
  console.log(`[LLM] Iniciando invocação Gemini com modelo: ${model}`);

  const ai = new GoogleGenAI({ apiKey: ENV.geminiApiKey });

  const {
    messages,
    tools,
    maxTokens,
    max_tokens,
  } = params;

  const geminiMessages = toGeminiMessages(messages);
  const geminiTools = tools && tools.length > 0 ? toGeminiTools(tools) : undefined;

  // Extrair system instruction da primeira mensagem se for "system"
  let systemInstruction: string | undefined;
  const originalFirst = messages[0];
  if (originalFirst && originalFirst.role === "system") {
    const content = originalFirst.content;
    if (typeof content === "string") {
      systemInstruction = content;
    } else if (Array.isArray(content)) {
      systemInstruction = content.map((p: any) => typeof p === "string" ? p : p.text || "").join("\n");
    }
    geminiMessages.shift(); // Remove a system message do array
  }

  // Filtrar mensagens vazias que podem causar erro
  const filteredMessages = geminiMessages.filter((m: any) => m.parts && m.parts.length > 0);

  const tokenLimit = maxTokens || max_tokens || 4096;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: filteredMessages,
      config: {
        maxOutputTokens: tokenLimit,
        temperature: 0.35,
        ...(systemInstruction && { systemInstruction }),
        ...(geminiTools && { tools: geminiTools }),
      },
    });

    return toInvokeResult(response, model);
  } catch (error: any) {
    console.error("[LLM] ERRO ao invocar Gemini:", error?.message || error);
    console.error("[LLM] Stack trace:", error?.stack);
    // Retornar uma resposta de fallback em vez de crashar
      return {
      id: "error",
      created: Math.floor(Date.now() / 1000),
      model,
      choices: [{
        index: 0,
        message: {
          role: "assistant",
          content: "Desculpe, estou com dificuldades técnicas no momento. Por favor, tente novamente em alguns instantes ou entre em contato via WhatsApp: +244 973 929 712. [Erro: " + (error?.message?.substring(0, 50) || "desconhecido") + "]",
          tool_calls: undefined,
        },
        finish_reason: "error",
      }],
      usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
    };
  }
}
