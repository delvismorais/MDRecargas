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
 * @param messages Mensagens no formato do projeto.
 * @returns Mensagens no formato do Gemini.
 */
function toGeminiMessages(messages: Message[]): any[] {
  return messages.map(msg => {
    // Adaptação de role: 'function' e 'tool' para 'tool' no Gemini
    const role = msg.role === "function" || msg.role === "tool" ? "tool" : msg.role;
    
    // Conteúdo
    let parts: any[] = [];
    const contentArray = Array.isArray(msg.content) ? msg.content : [msg.content];

    for (const part of contentArray) {
      if (typeof part === "string") {
        parts.push({ text: part });
      } else if (part.type === "text") {
        parts.push({ text: part.text });
      } else if (part.type === "image_url") {
        // Gemini requer a imagem em base64 ou um FilePart, não URL.
        // Para simplificar, vamos ignorar imagens por enquanto, ou exigir que o frontend
        // converta para base64 e envie como texto/string se for o caso.
        // Se for uma URL, o backend precisaria buscar a imagem.
        // Por enquanto, vamos logar um aviso e ignorar.
        console.warn("Image URL content not fully supported in this simplified Gemini adapter.");
      } else if (part.type === "file_url") {
        // Similarmente, ignorar arquivos por enquanto.
        console.warn("File URL content not fully supported in this simplified Gemini adapter.");
      }
    }

    // Chamadas de ferramenta (tool_calls)
    if (msg.role === "assistant" && (msg as any).tool_calls) {
        // O formato do Gemini para tool_calls é diferente.
        // No Gemini, as chamadas de função são passadas como 'functionCall' dentro de 'parts'.
        // Como o formato de entrada do projeto usa o padrão OpenAI, vamos ignorar a conversão
        // de tool_calls do assistente para o Gemini, pois o Gemini as retorna, mas não as recebe
        // no formato de mensagem de entrada.
    }

    // Resultados de ferramenta (tool_call_id)
    if (msg.role === "tool" || msg.role === "function") {
        // No Gemini, o resultado da função é passado como 'functionResponse' dentro de 'parts'.
        if (msg.name && parts.length > 0) {
            parts = [{
                functionResponse: {
                    name: msg.name,
                    response: {
                        content: parts[0].text // Assumindo que o resultado é um JSON stringificado no 'text'
                    }
                }
            }];
        }
    }

    return {
      role: role === "assistant" ? "model" : role, // 'assistant' é 'model' no Gemini
      parts: parts,
    };
  });
}

/**
 * Converte as ferramentas (tools) no formato compatível com a API do Gemini.
 * @param tools Ferramentas no formato do projeto.
 * @returns Ferramentas no formato do Gemini.
 */
function toGeminiTools(tools: Tool[]): any[] {
    return tools.map(tool => ({
        functionDeclarations: [{
            name: tool.function.name,
            description: tool.function.description,
            parameters: tool.function.parameters,
        }]
    }));
}

/**
 * Converte o resultado da API do Gemini para o formato de retorno do projeto.
 * @param geminiResult Resultado da API do Gemini.
 * @returns Resultado no formato do projeto.
 */
function toInvokeResult(geminiResult: any): InvokeResult {
    const choice = geminiResult.candidates[0];
    const message = choice.content;
    
    let content: string | Array<TextContent | ImageContent | FileContent> = "";
    let tool_calls: ToolCall[] | undefined = undefined;

    if (message.parts && message.parts.length > 0) {
        const firstPart = message.parts[0];
        
        if (firstPart.text) {
            content = firstPart.text;
        } else if (firstPart.functionCall) {
            tool_calls = [{
                id: `call_${Date.now()}`, // ID simulado
                type: "function",
                function: {
                    name: firstPart.functionCall.name,
                    arguments: JSON.stringify(firstPart.functionCall.args),
                }
            }];
        }
    }

    return {
        id: geminiResult.candidates[0].index.toString(),
        created: Math.floor(Date.now() / 1000),
        model: geminiResult.model,
        choices: [{
            index: 0,
            message: {
                role: "assistant",
                content: content,
                tool_calls: tool_calls,
            },
            finish_reason: choice.finishReason,
        }],
        usage: {
            prompt_tokens: geminiResult.usageMetadata?.promptTokenCount || 0,
            completion_tokens: geminiResult.usageMetadata?.candidatesTokenCount || 0,
            total_tokens: geminiResult.usageMetadata?.totalTokenCount || 0,
        }
    };
}

// --- Função Principal de Invocação ---

export async function invokeLLM(params: InvokeParams): Promise<InvokeResult> {
  if (!ENV.geminiApiKey) {
    throw new Error("GEMINI_API_KEY is not configured. Virtual Assistant is disabled.");
  }

  const ai = new GoogleGenAI({ apiKey: ENV.geminiApiKey });

  const {
    messages,
    tools,
    maxTokens,
  } = params;

  const geminiMessages = toGeminiMessages(messages);
  const geminiTools = tools ? toGeminiTools(tools) : undefined;

  // O Gemini usa 'system instruction' separada, vamos extrair a primeira mensagem 'system'
  let systemInstruction: string | undefined;
  const firstMessage = geminiMessages[0];
  if (firstMessage && firstMessage.role === "system" && firstMessage.parts[0]?.text) {
    systemInstruction = firstMessage.parts[0].text;
    geminiMessages.shift(); // Remove a mensagem 'system' do array principal
  }

  const generationConfig: any = {};
  if (maxTokens) {
    generationConfig.maxOutputTokens = maxTokens;
  }
  
  // O Gemini não suporta toolChoice/responseFormat da mesma forma que o OpenAI/Forge.
  // Vamos ignorar toolChoice e responseFormat por enquanto para manter a compatibilidade básica.

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash", // Modelo sugerido
      contents: geminiMessages,
      config: {
        ...generationConfig,
        ...(systemInstruction && { systemInstruction }),
        ...(geminiTools && { tools: geminiTools }),
      },
    });

    return toInvokeResult(response);
  } catch (error) {
    console.error("Gemini LLM invoke failed:", error);
    
    // Tratamento para chave de API inválida ou erro de conexão
    // Tratamento para chave de API inválida ou erro de conexão
    if (error instanceof Error && (error.message.includes("API key not valid") || error.message.includes("403") || error.message.includes("PERMISSION_DENIED"))) {
        console.warn("Returning default response due to invalid/leaked GEMINI_API_KEY.");
        return {
            id: "mock_response",
            created: Math.floor(Date.now() / 1000),
            model: "gemini-2.5-flash",
            choices: [{
                index: 0,
                message: {
                    role: "assistant",
                    content: "Olá! Sou o Freth RJA, seu assistente virtual. No momento, estou com dificuldades para acessar a base de conhecimento. Por favor, entre em contato diretamente pelo WhatsApp: +244 973 929 712 para obter ajuda imediata.",
                },
                finish_reason: "stop",
            }],
        };
    }

    throw new Error(`Gemini LLM invoke failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// --- Adaptação para Metadados do Site ---

/**
 * Função para buscar metadados do site.
 * O usuário mencionou que o assistente deve usar metadados do site.
 * Isso geralmente significa buscar informações de um sitemap, scraping ou de um endpoint de API.
 * Como não temos um endpoint de metadados, vamos criar uma função de "ferramenta"
 * que o LLM pode chamar para simular a busca de informações.
 * O conteúdo real dos metadados deve ser injetado no prompt do sistema (systemInstruction)
 * ou em uma ferramenta de busca (search tool).
 * 
 * Para a integração com metadados, a melhor abordagem é:
 * 1. Criar uma função de ferramenta (tool) que o LLM possa chamar, por exemplo, `search_site_metadata`.
 * 2. Implementar essa função para buscar dados do banco de dados (produtos, políticas, etc.) ou de arquivos estáticos.
 * 3. Injetar o esquema dessa ferramenta no `invokeLLM`.
 * 
 * Como o prompt do assistente já está em `server/routers.ts` (linha 798), vamos focar em
 * garantir que o `invokeLLM` funcione e depois adaptar o `routers.ts` para injetar a ferramenta
 * e o conteúdo relevante.
 */

// A implementação de metadados será feita no `server/routers.ts` na próxima etapa.
