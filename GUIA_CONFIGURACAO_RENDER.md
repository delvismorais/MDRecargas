# Guia de Configuração para Render e Solução de Problemas

Este guia detalha as alterações realizadas no seu projeto e as variáveis de ambiente necessárias para que ele funcione corretamente no ambiente de hospedagem Render, incluindo a ativação do assistente virtual com a API do Gemini e o novo sistema de notificações por e-mail e WhatsApp.

## 1. Variáveis de Ambiente Necessárias (Render)

As seguintes variáveis de ambiente **DEVEM** ser configuradas no seu painel do Render para garantir o funcionamento correto das novas funcionalidades.

| Variável | Descrição | Exemplo de Valor |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Chave da API do Google Gemini para o assistente virtual. | `AIzaSy...` |
| `EMAIL_PROVIDER` | Identifica o Zoho e ativa a validação específica. | `zoho` |
| `EMAIL_HOST` | Host SMTP validado na conta MD Recargas. | `smtp.zoho.com` |
| `EMAIL_PORT` | Porta TLS validada na conta MD Recargas. | `587` |
| `EMAIL_SECURE` | `false` na porta 587; `true` na 465. | `false` |
| `EMAIL_REQUIRE_TLS` | `true` na porta 587; `false` na 465. | `true` |
| `EMAIL_USER` | Caixa Zoho usada para autenticação. | `mdrecargas@morasio.shop` |
| `EMAIL_PASS` | Senha de aplicativo do Zoho, criada em Zoho Accounts. | `senha_de_aplicativo` |
| `EMAIL_FROM` | Remetente; deve ser a própria caixa ou alias validado. | `mdrecargas@morasio.shop` |
| `EMAIL_REPLY_TO` | Endereço que recebe respostas dos clientes. | `mdrecargas@morasio.shop` |
| `ADMIN_EMAIL` | E-mail que recebe os avisos internos de novos pedidos. | `mdrecargas@morasio.shop` |
| `WHATSAPP_API_URL` | URL da API de terceiros para envio de WhatsApp (ex: Twilio, MessageBird). | `https://api.twilio.com/2010-04-01/Accounts/...` |
| `WHATSAPP_API_KEY` | Chave de autenticação da API de WhatsApp. | `seu_auth_token` |
| `WHATSAPP_SENDER_NUMBER` | Número de telefone do remetente (com código do país). | `+244923000000` |
| `ADMIN_WHATSAPP_NUMBER` | Número de WhatsApp do administrador para receber notificações. | `+244923111111` |

**Configuração comprovada:** use `smtp.zoho.com:587` com TLS (`EMAIL_SECURE=false` e `EMAIL_REQUIRE_TLS=true`). Essa combinação enviou uma mensagem de teste com sucesso para `mdrecargas@morasio.shop`. O host `smtppro.zoho.com` foi recusado por essa caixa.

**Observação:** As variáveis `BUILT_IN_FORGE_API_URL` e `BUILT_IN_FORGE_API_KEY` foram desativadas no código, mas mantidas como strings vazias (`""`) para evitar erros de compilação. Você **NÃO** precisa configurá-las no Render.

## 2. Solução para o Assistente Virtual (Gemini e Metadados)

O assistente virtual foi completamente reescrito para usar a API do Gemini e agora possui a capacidade de consultar dados do seu site (metadados) em tempo real.

### Alterações Chave:

*   **Substituição da API:** O arquivo `server/_core/llm.ts` foi reescrito para usar o SDK `@google/genai` em vez da API do Forge.
*   **Integração de Metadados:** O arquivo `server/routers.ts` (na rota `/chat/invoke`) agora implementa o padrão **Tool-Calling**. O assistente pode chamar a função `search_site_metadata` para buscar:
    *   Produtos ativos.
    *   Banners promocionais ativos.
    *   Políticas estáticas (Devolução, Entrega, Pagamento).
*   **Melhoria do Prompt:** O prompt do sistema foi ajustado para instruir o assistente a usar a nova ferramenta de busca antes de responder a perguntas sobre produtos ou políticas.

**Ação Necessária:** Certifique-se de que a variável `GEMINI_API_KEY` esteja configurada no Render.

## 3. Solução para Notificações (E-mail e WhatsApp)

O erro de dependência do Forge API na criação de pedidos foi resolvido, pois o sistema de notificação (`server/_core/notification.ts`) foi substituído por uma solução independente.

### Alterações Chave:

*   **Novos Serviços:** Foram criados os arquivos `server/_core/email.ts` (usando Nodemailer) e `server/_core/whatsapp.ts` (API genérica).
*   **Notificação de Pedido:** Ao criar um novo pedido, a função `notifyOwner` agora envia notificações para o administrador via:
    1.  **E-mail:** Usando as variáveis `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS` e `ADMIN_EMAIL`.
    2.  **WhatsApp:** Usando as variáveis `WHATSAPP_API_URL`, `WHATSAPP_API_KEY`, `WHATSAPP_SENDER_NUMBER` e `ADMIN_WHATSAPP_NUMBER`.

**Ação Necessária:** Configure todas as variáveis de e-mail e WhatsApp listadas na **Seção 1**. Para o WhatsApp, você precisará de uma conta em um provedor de API (como Twilio, ClickSend, etc.) e preencher as variáveis com as credenciais fornecidas por eles.

## 4. Correção de Erros de Dependência do Forge API

Para evitar que o projeto falhe em outras partes que usavam o Forge API, os seguintes arquivos foram modificados para lançar erros mais informativos, caso sejam chamados:

| Arquivo | Funcionalidade | Mensagem de Erro |
| :--- | :--- | :--- |
| `server/_core/dataApi.ts` | APIs de Dados | "Data API não configurada. O projeto não está hospedado no Manus." |
| `server/_core/imageGeneration.ts` | Geração de Imagens | "Image Generation API não configurada. O projeto não está hospedado no Manus." |
| `server/_core/map.ts` | Google Maps Proxy | "Google Maps proxy credentials missing: O projeto não está hospedado no Manus." |
| `server/_core/voiceTranscription.ts` | Transcrição de Voz | "Serviço de transcrição de voz não configurado. O projeto não está hospedado no Manus." |

**Resultado:** O erro de criação de pedido foi resolvido, pois a dependência crítica (`notification.ts`) foi substituída. As outras funcionalidades que dependiam do Forge API agora falharão de forma controlada, sem quebrar o restante do seu aplicativo.

## 5. Próximos Passos

1.  **Commit e Push:** Faça o commit das alterações e envie-as para o seu repositório do GitHub.
2.  **Configuração no Render:** Acesse o painel do Render e configure todas as variáveis de ambiente listadas na **Seção 1**.
3.  **Deploy:** Inicie um novo deploy no Render.

Se precisar de ajuda para configurar o Nodemailer ou escolher um provedor de API de WhatsApp, me avise.
