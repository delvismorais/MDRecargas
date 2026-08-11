# Guia de Configuração de E-mail (SMTP) - MD Recargas

## Visão Geral

O sistema MD Recargas utiliza **Nodemailer** para enviar e-mails automáticos e manuais. Para que o envio de e-mails funcione corretamente, você precisa configurar as variáveis de ambiente SMTP no arquivo `.env`.

---

## Configuração Rápida

### 1. Copiar o arquivo `.env.example` para `.env`

```bash
cp .env.example .env
```

### 2. Editar o arquivo `.env` com suas credenciais SMTP

```env
EMAIL_HOST=seu_servidor_smtp
EMAIL_PORT=587
EMAIL_USER=seu_email@exemplo.com
EMAIL_PASS=sua_senha_email
ADMIN_EMAIL=admin@exemplo.com
```

### 3. Testar a configuração

```bash
npx tsx test-email-improved.ts
```

---

## Configuração por Provedor

### 🟩 Zoho Mail — MD Recargas

Use Zoho Mail para os e-mails automáticos de pedidos e os envios manuais do administrador. Confira o host exato em **Zoho Mail → Configurações → Contas de e-mail → Detalhes das configurações do servidor**. Para uma organização paga com domínio próprio, use `smtppro.zoho.com`; para contas pessoais ou organizações gratuitas, use `smtp.zoho.com`.

```env
EMAIL_PROVIDER=zoho
EMAIL_HOST=smtppro.zoho.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_REQUIRE_TLS=true
EMAIL_USER=recargas@morasio.shop
EMAIL_PASS=sua_senha_de_aplicativo_zoho
EMAIL_FROM=recargas@morasio.shop
EMAIL_REPLY_TO=recargas@morasio.shop
ADMIN_EMAIL=recargas@morasio.shop
```

A porta `587` usa TLS. Para SSL na porta `465`, defina `EMAIL_SECURE=true` e `EMAIL_REQUIRE_TLS=false`. Gere uma senha de aplicativo em **Zoho Accounts → Segurança → Senhas de aplicativo** quando a autenticação de dois fatores estiver ativa. O endereço em `EMAIL_FROM` precisa ser a mesma caixa autenticada ou um alias validado; caso contrário, o Zoho pode recusar o envio com `Relay Disallowed`.[1]

[1]: https://www.zoho.com/mail/help/zoho-smtp.html "Zoho Mail — SMTP Server Configuration"

---

### 📧 Gmail (Google)

**Pré-requisitos:**
- Conta Google ativa
- Autenticação de dois fatores ativada (recomendado)
- Senha de app gerada

**Passos:**

1. Acesse [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)
2. Selecione "Mail" e "Windows Computer" (ou seu dispositivo)
3. Copie a senha gerada (16 caracteres)
4. Configure no `.env`:

```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=seu_email@gmail.com
EMAIL_PASS=xxxx xxxx xxxx xxxx
ADMIN_EMAIL=seu_email@gmail.com
```

**Nota:** Gmail pode bloquear conexões "menos seguras". Use a senha de app em vez da senha da conta.

---

### 🔵 Outlook / Hotmail

**Configuração:**

```env
EMAIL_HOST=smtp-mail.outlook.com
EMAIL_PORT=587
EMAIL_USER=seu_email@outlook.com
EMAIL_PASS=sua_senha
ADMIN_EMAIL=seu_email@outlook.com
```

---

### 📤 SendGrid

**Pré-requisitos:**
- Conta SendGrid ativa
- API Key gerada

**Configuração:**

```env
EMAIL_HOST=smtp.sendgrid.net
EMAIL_PORT=587
EMAIL_USER=apikey
EMAIL_PASS=SG.sua_api_key_aqui
ADMIN_EMAIL=seu_email@exemplo.com
```

---

### 🚀 AWS SES (Simple Email Service)

**Pré-requisitos:**
- Conta AWS ativa
- SES configurado e verificado
- SMTP credentials geradas

**Configuração:**

```env
EMAIL_HOST=email-smtp.eu-west-1.amazonaws.com
EMAIL_PORT=587
EMAIL_USER=seu_usuario_smtp
EMAIL_PASS=sua_senha_smtp
ADMIN_EMAIL=seu_email_verificado@exemplo.com
```

**Nota:** Substitua `eu-west-1` pela sua região AWS.

---

### 📨 Mailgun

**Pré-requisitos:**
- Conta Mailgun ativa
- Domínio verificado

**Configuração:**

```env
EMAIL_HOST=smtp.mailgun.org
EMAIL_PORT=587
EMAIL_USER=postmaster@seu_dominio.mailgun.org
EMAIL_PASS=sua_senha_mailgun
ADMIN_EMAIL=seu_email@seu_dominio.com
```

---

### 🔐 Servidor SMTP Personalizado

Se você possui um servidor SMTP próprio:

```env
EMAIL_HOST=seu_servidor_smtp.com
EMAIL_PORT=587
EMAIL_USER=seu_usuario
EMAIL_PASS=sua_senha
ADMIN_EMAIL=admin@seu_dominio.com
```

**Nota:** A porta padrão é 587 (TLS). Use 465 para SSL.

---

## Testando a Configuração

### Teste Automático

```bash
npx tsx test-email-improved.ts
```

Este script irá:
1. ✓ Verificar se as variáveis de ambiente estão configuradas
2. ✓ Tentar conectar ao servidor SMTP
3. ✓ Enviar um e-mail de teste para o endereço configurado
4. ✓ Exibir o resultado e dicas de resolução de problemas

### Teste Manual via Interface

1. Acesse a interface de administração
2. Vá para "Gerador de Emails"
3. Busque um pedido existente
4. Clique em "Enviar Email"
5. Verifique se o e-mail foi recebido

---

## Resolução de Problemas

### ❌ "Erro: Variáveis de ambiente de e-mail não configuradas"

**Solução:**
- Verifique se o arquivo `.env` existe
- Confirme que as variáveis `EMAIL_HOST`, `EMAIL_USER` e `EMAIL_PASS` estão preenchidas
- Reinicie o servidor após editar o `.env`

### ❌ "Erro: ENOTFOUND"

**Significa:** O servidor SMTP não foi encontrado

**Soluções:**
- Verifique a ortografia de `EMAIL_HOST`
- Confirme que o servidor está online
- Teste a conectividade: `ping seu_servidor_smtp.com`

### ❌ "Erro: ECONNREFUSED"

**Significa:** Conexão recusada pelo servidor

**Soluções:**
- Verifique se a porta `EMAIL_PORT` está correta
- Confirme que o servidor SMTP aceita conexões nessa porta
- Verifique se há firewall bloqueando a conexão

### ❌ "Erro: Invalid login"

**Significa:** Credenciais incorretas

**Soluções:**
- Verifique `EMAIL_USER` e `EMAIL_PASS`
- Confirme que a senha não contém caracteres especiais que precisam de escape
- Para Gmail, use a senha de app em vez da senha da conta
- Verifique se a conta está ativa e não foi bloqueada

### ❌ "Erro: ECONNTIMEDOUT"

**Significa:** Timeout na conexão

**Soluções:**
- Verifique a conectividade de rede
- Confirme que o servidor SMTP está respondendo
- Tente usar uma porta diferente (587 em vez de 465, ou vice-versa)
- Aumente o timeout se necessário

### ❌ E-mail enviado mas não recebido

**Possíveis causas:**
- E-mail na pasta de SPAM/LIXO
- Domínio do remetente não verificado
- Limite de envio diário atingido
- Bloqueio de IP pelo provedor de e-mail

**Soluções:**
- Verifique a pasta de SPAM
- Configure registros SPF, DKIM e DMARC se usar domínio personalizado
- Verifique os limites de envio do seu provedor
- Entre em contato com o suporte do provedor SMTP

---

## Variáveis de Ambiente

| Variável | Obrigatória | Descrição | Exemplo |
|----------|-----------|-----------|---------|
| `EMAIL_HOST` | Sim | Servidor SMTP | `smtp.gmail.com` |
| `EMAIL_PORT` | Não | Porta SMTP (padrão: 587) | `587` ou `465` |
| `EMAIL_USER` | Sim | Usuário/email SMTP | `seu_email@gmail.com` |
| `EMAIL_PASS` | Sim | Senha SMTP | `sua_senha_app` |
| `ADMIN_EMAIL` | Não | E-mail do admin (padrão: delvismorais7@gmail.com) | `admin@exemplo.com` |

---

## Segurança

⚠️ **IMPORTANTE:**

- **Nunca** commit o arquivo `.env` no repositório Git
- **Nunca** compartilhe suas credenciais SMTP
- Use variáveis de ambiente em produção
- Considere usar um serviço de gerenciamento de secrets (AWS Secrets Manager, HashiCorp Vault, etc.)
- Para Gmail, sempre use senha de app em vez de senha da conta
- Revise regularmente os acessos e regenere senhas quando necessário

---

## Fluxo de E-mails no Sistema

### E-mails Automáticos

1. Cliente faz pedido
2. Sistema gera e-mail com template automático
3. E-mail é enviado via Nodemailer
4. Cliente recebe confirmação do pedido

### E-mails Manuais

1. Admin acessa "Gerador de Emails"
2. Admin busca um pedido
3. Admin personaliza o e-mail (opcional)
4. Admin clica "Enviar Email"
5. E-mail é enviado via Nodemailer
6. Cliente recebe o e-mail

---

## Logs e Debugging

Para ver logs detalhados de e-mail:

```bash
# Em desenvolvimento
npm run dev

# Procure por linhas como:
# [Email] Tentando enviar e-mail para: cliente@exemplo.com
# [Email] Mensagem enviada com sucesso! Message ID: <...>
# [Email] Erro ao enviar e-mail: ...
```

---

## Suporte

Se encontrar problemas:

1. Execute o teste automático: `npx tsx test-email-improved.ts`
2. Verifique os logs do servidor
3. Consulte a documentação do seu provedor SMTP
4. Entre em contato com o suporte técnico

---

**Última atualização:** 2026-05-11
**Versão:** 1.0
