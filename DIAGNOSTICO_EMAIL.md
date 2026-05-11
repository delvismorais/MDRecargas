# Diagnóstico de Problemas com Envio de E-mails - MD Recargas

## Problemas Identificados

### 1. **Variáveis de Ambiente Não Configuradas**
**Severidade:** CRÍTICA

As variáveis de ambiente necessárias para o envio de e-mails não estão configuradas:
- `EMAIL_HOST` - Servidor SMTP (vazio)
- `EMAIL_USER` - Usuário do e-mail (vazio)
- `EMAIL_PASS` - Senha do e-mail (vazio)
- `EMAIL_PORT` - Porta SMTP (padrão: 587)
- `ADMIN_EMAIL` - E-mail do administrador (padrão: delvismorais7@gmail.com)

**Localização:** `server/_core/env.ts` (linhas 17-21)

**Solução:** Criar arquivo `.env` com as configurações corretas baseado em `.env.example`

---

### 2. **Transporter Nodemailer Criado com Valores Vazios**
**Severidade:** CRÍTICA

O transporter do Nodemailer é criado no momento da importação do módulo `email.ts` com valores vazios:

```typescript
// server/_core/email.ts (linhas 5-13)
const transporter = nodemailer.createTransport({
  host: ENV.emailHost,      // "" (vazio)
  port: ENV.emailPort,      // 587 (padrão)
  secure: ENV.emailPort === 465,
  auth: {
    user: ENV.emailUser,    // "" (vazio)
    pass: ENV.emailPass,    // "" (vazio)
  },
});
```

**Problema:** Mesmo que as variáveis de ambiente sejam configuradas depois, o transporter já foi criado com valores vazios e não será atualizado.

**Solução:** Mover a criação do transporter para dentro da função `sendEmail()` ou criar uma função de inicialização.

---

### 3. **Falta de Tratamento de Erros de Conexão SMTP**
**Severidade:** MÉDIA

A função `sendEmail()` não verifica se a conexão SMTP está funcionando antes de tentar enviar. Apenas trata erros genéricos.

**Localização:** `server/_core/email.ts` (linhas 38-52)

**Solução:** Adicionar verificação de conexão com `transporter.verify()` e logs mais detalhados.

---

### 4. **Falta de Testes de E-mail**
**Severidade:** MÉDIA

Não há testes automatizados para verificar se o envio de e-mails está funcionando.

**Solução:** Criar testes unitários e um script de teste manual.

---

## Arquivos Afetados

1. `server/_core/email.ts` - Configuração do Nodemailer
2. `server/_core/env.ts` - Variáveis de ambiente
3. `server/routers.ts` - Rotas que chamam `sendEmail()`
4. `client/src/pages/admin/AdminEmailGenerator.tsx` - Interface de envio manual de e-mails
5. `.env` - Arquivo de configuração (não existe)

---

## Fluxo de Envio de E-mails

### E-mails Automáticos:
1. Pedido é criado → `orders.create` (linha 492)
2. Sistema gera e-mail com template → `generateEmailHTML()`
3. E-mail é enviado → `sendEmail()`

### E-mails Manuais:
1. Admin acessa `AdminEmailGenerator.tsx`
2. Admin busca pedido → `admin.notifications.getOrderData`
3. Admin gera e-mail → `generateEmailContent()`
4. Admin envia e-mail → `admin.notifications.sendEmail`

---

## Próximos Passos

1. ✅ Criar arquivo `.env` com credenciais SMTP corretas
2. ✅ Refatorar `server/_core/email.ts` para criar transporter dinamicamente
3. ✅ Adicionar verificação de conexão SMTP
4. ✅ Adicionar logs mais detalhados
5. ✅ Testar envio de e-mails (manual e automático)
6. ✅ Fazer commit das alterações
