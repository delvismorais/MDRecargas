# Configuração do WhatsApp Business (Meta) — MD Recargas

A aplicação utiliza a API oficial WhatsApp Cloud API da Meta. Há dois fluxos separados:

- **Alertas para o administrador:** usam o envio de texto já existente e a variável `ADMIN_WHATSAPP_NUMBER`.
- **Notificações para o cliente:** usam um modelo (template) aprovado pela Meta, porque o negócio inicia a conversa quando envia a confirmação de um pedido. O envio ao cliente só acontece quando este autoriza explicitamente no checkout.

## 1. Variáveis de ambiente

No Render, mantém as credenciais que já configuraste e acrescenta:

| Variável | Utilização |
|---|---|
| `WHATSAPP_PHONE_NUMBER_ID` | Phone Number ID do número remetente na Meta |
| `WHATSAPP_ACCESS_TOKEN` | Token de acesso da WhatsApp Cloud API |
| `ADMIN_WHATSAPP_NUMBER` | Número que recebe alertas administrativos |
| `WHATSAPP_ORDER_TEMPLATE_NAME` | Nome exato do template aprovado, por exemplo `md_order_created` |
| `WHATSAPP_ORDER_TEMPLATE_LANGUAGE` | Código de idioma exato do template, por exemplo `pt_PT` |
| `ORDER_TRACKING_TOKEN_SECRET` | Segredo aleatório forte, recomendado com pelo menos 32 bytes |

O código usa `APP_SECRET_KEY` ou `JWT_SECRET` como alternativa para assinar links de acompanhamento quando `ORDER_TRACKING_TOKEN_SECRET` não está definido. Recomenda-se definir uma chave própria e estável no Render. Não alteres esse segredo depois de emitir links, pois os tokens antigos deixam de validar.

Nunca coloques o token da Meta, nem o segredo de rastreio, no frontend, no GitHub ou em mensagens públicas.

## 2. Criar o template de notificação

No WhatsApp Manager / WhatsApp Business Platform, cria um template com categoria **Utility** (utilidade), idioma **Português (Portugal) — pt_PT**, e nome igual ao valor de `WHATSAPP_ORDER_TEMPLATE_NAME`.

Texto sugerido para o corpo do template (com cinco variáveis posicionais):

```text
Olá, {{1}}! Recebemos o seu pedido *{{2}}* na MD Recargas.
Estado: {{3}}. Total: {{4}}.
Acompanhe o pedido e consulte os detalhes: {{5}}.
Esta é uma notificação automática. Não responda a este número.
Para suporte, contacte o WhatsApp +244 973 929 712.
```

Os parâmetros são enviados nesta ordem:

1. Primeiro nome do cliente.
2. Código do pedido.
3. Estado inicial (aguardando pagamento ou pagamento confirmado).
4. Total do pedido.
5. Link seguro de acompanhamento.

Inclui exemplos para as cinco variáveis ao submeter o template à Meta. Aguarda a aprovação e confirma que o nome e o idioma correspondem exatamente às variáveis do Render. O template é criado e aprovado no painel da Meta, não pelo código da loja.

## 3. Consentimento do cliente

No checkout existe uma caixa opcional, desmarcada por padrão. Só quando o cliente a seleciona é registada a autorização e enviada a notificação de pedido. A autorização é para mensagens transacionais deste pedido, não para publicidade.

Antes de publicar o código que guarda essa autorização, executa **uma única vez** o ficheiro `SQL_WHATSAPP_ORDER_OPTIN.sql` na base de dados MySQL/TiDB ligada ao MD Recargas. A alteração adiciona a coluna `whatsappOptIn` à tabela `orders`. Faz primeiro um backup da base de dados.

## 4. Links seguros de acompanhamento

Os links emitidos por e-mail, pela confirmação e pelo histórico da conta incluem um token assinado pelo servidor. O token não contém o telefone do cliente. A página valida o token e carrega os dados do pedido, incluindo o telefone guardado.

O telefone continua a ser exigido para validar o envio de comprovativos. O token permite consultar o pedido, não substitui a validação específica para enviar comprovativos.

## 5. Checklist de ativação

1. Fazer backup da base de dados.
2. Executar uma vez `SQL_WHATSAPP_ORDER_OPTIN.sql`.
3. Criar e obter aprovação do template Utility na Meta.
4. Configurar `WHATSAPP_ORDER_TEMPLATE_NAME`, `WHATSAPP_ORDER_TEMPLATE_LANGUAGE` e `ORDER_TRACKING_TOKEN_SECRET` no Render, mantendo as credenciais WABA já existentes.
5. Confirmar que o número de suporte indicado no template é **973 929 712**.
6. Fazer deploy e testar primeiro com um número autorizado, verificando os logs do serviço e a entrega no WhatsApp.

A API oficial utiliza o endpoint Graph configurado em `server/_core/whatsapp.ts`. O envio de texto livre para clientes não é usado neste fluxo de notificação inicial; o sistema utiliza o template aprovado.
