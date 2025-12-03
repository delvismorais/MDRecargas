_Este é um novo documento, pois o `GUIA_CONFIGURACAO_RENDER.md` original se refere a uma API de terceiros e não à API oficial da Meta._

# Guia de Configuração para a API Oficial do WhatsApp Business (Meta)

Este guia detalha as alterações realizadas no seu projeto para integrar a API oficial do WhatsApp Business (WABA) da Meta e as novas variáveis de ambiente necessárias para que ele funcione corretamente.

## 1. Resumo das Alterações no Código

Para adaptar o sistema de notificações para a API oficial da Meta, as seguintes modificações foram implementadas:

1.  **Atualização das Variáveis de Ambiente (`server/_core/env.ts`):**
    *   As variáveis `WHATSAPP_API_URL`, `WHATSAPP_API_KEY` e `WHATSAPP_SENDER_NUMBER`, que eram usadas para uma API genérica de terceiros, foram **removidas**.
    *   Foram adicionadas duas novas variáveis, específicas para a API da Meta:
        *   `whatsappPhoneNumberId`: Armazena o **ID do número de telefone** (Phone Number ID) fornecido no seu painel de desenvolvedores da Meta.
        *   `whatsappAccessToken`: Armazena o **Token de Acesso** (Access Token) gerado para a sua aplicação.

2.  **Reescrita da Lógica de Envio (`server/_core/whatsapp.ts`):**
    *   O arquivo foi completamente modificado para interagir com o endpoint `https://graph.facebook.com/v19.0/{phone_number_id}/messages`.
    *   A função `sendWhatsappMessage` agora constrói e envia a requisição no formato esperado pela API da Meta, incluindo o `messaging_product`, o `type` da mensagem e o corpo do texto.
    *   A autenticação é feita usando o `Authorization: Bearer {access_token}`, conforme a documentação oficial.

## 2. Novas Variáveis de Ambiente Necessárias

Para que as notificações via WhatsApp funcionem, você **DEVE** configurar as seguintes variáveis de ambiente no seu serviço de hospedagem (Render, Vercel, etc.).

| Variável | Descrição | Exemplo de Valor (Fictício) |
| :--- | :--- | :--- |
| `WHATSAPP_PHONE_NUMBER_ID` | O **ID do número de telefone** da sua conta do WhatsApp Business. | `109876543210987` |
| `WHATSAPP_ACCESS_TOKEN` | O **Token de Acesso Permanente** gerado no painel de aplicativos da Meta. | `EAAJ...` |
| `ADMIN_WHATSAPP_NUMBER` | O número de WhatsApp do administrador que receberá as notificações (com código do país). | `+5511998765432` |

**Onde encontrar essas informações:**

1.  Acesse o [Painel de Aplicativos da Meta](https://developers.facebook.com/apps/).
2.  Selecione o seu aplicativo que está configurado com a API do WhatsApp.
3.  No menu lateral, vá para **WhatsApp > Configuração da API**.
4.  Você encontrará o **ID do número de telefone** e poderá gerar um **Token de Acesso**. Lembre-se de usar um token de acesso permanente para produção.

## 3. Próximos Passos

1.  **Commit e Push:** Faça o commit das alterações e envie-as para o seu repositório do GitHub.
2.  **Configuração no Render:** Acesse o painel do seu serviço no Render, vá para a seção **Environment** e adicione as três novas variáveis de ambiente listadas acima.
3.  **Deploy:** Inicie um novo deploy para que as alterações no código e as novas variáveis de ambiente entrem em vigor.

Após o deploy, o sistema estará pronto para enviar notificações de novos pedidos diretamente através da API oficial do WhatsApp Business da Meta.
