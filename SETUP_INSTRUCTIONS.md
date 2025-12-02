# Instruções de Configuração - Morasio Digital

Este documento contém instruções passo-a-passo para configurar todos os serviços necessários para que o site funcione normalmente.

---

## 1. Configuração de Autenticação (OAuth)

### Opção A: Manus OAuth (Recomendado)

Se você está usando a plataforma Manus, a autenticação já está configurada automaticamente.

**Variáveis de Ambiente Necessárias:**
```env
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://portal.manus.im
VITE_APP_ID=seu_app_id_manus
JWT_SECRET=sua_chave_jwt_secreta
```

**Como obter:**
1. Acesse https://manus.im
2. Vá para configurações do seu projeto
3. Copie o `VITE_APP_ID`
4. Copie o `OAUTH_SERVER_URL`
5. Gere um `JWT_SECRET` seguro: `openssl rand -base64 32`

**Teste:**
```bash
curl https://api.manus.im/health
```

---

### Opção B: Google OAuth (Alternativa)

Se preferir usar Google OAuth em vez de Manus:

1. **Criar projeto no Google Cloud Console:**
   - Acesse https://console.cloud.google.com
   - Crie um novo projeto
   - Ative a API "Google+ API"
   - Crie credenciais OAuth 2.0

2. **Configurar variáveis de ambiente:**
```env
OAUTH_PROVIDER=google
GOOGLE_CLIENT_ID=seu_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=seu_client_secret
OAUTH_REDIRECT_URI=https://seu_dominio.com/api/oauth/callback
```

3. **Modificar `server/_core/sdk.ts`:**
   - Substituir lógica Manus por Google OAuth
   - Usar biblioteca `google-auth-library`

---

### Opção C: GitHub OAuth (Alternativa)

1. **Criar OAuth App no GitHub:**
   - Acesse https://github.com/settings/developers
   - Clique em "New OAuth App"
   - Preencha os dados

2. **Configurar variáveis de ambiente:**
```env
OAUTH_PROVIDER=github
GITHUB_CLIENT_ID=seu_client_id
GITHUB_CLIENT_SECRET=seu_client_secret
OAUTH_REDIRECT_URI=https://seu_dominio.com/api/oauth/callback
```

---

## 2. Configuração de Banco de Dados

### Opção A: MySQL no Manus (Recomendado)

Se você está usando Manus, o banco de dados já está configurado.

**Variável de Ambiente:**
```env
DATABASE_URL=mysql://usuario:senha@host:3306/database
```

**Como obter:**
1. Acesse seu painel Manus
2. Vá para "Database"
3. Copie a connection string

**Teste:**
```bash
mysql -h host -u usuario -p -e "SELECT 1"
```

---

### Opção B: MySQL Externo (PlanetScale)

1. **Criar conta em PlanetScale:**
   - Acesse https://planetscale.com
   - Crie um novo banco de dados

2. **Configurar variável de ambiente:**
```env
DATABASE_URL=mysql://usuario:senha@host/database?ssl={"rejectUnauthorized":true}
```

---

### Opção C: PostgreSQL (Alternativa)

1. **Criar banco em Supabase ou outro provedor**

2. **Modificar `drizzle/schema.ts`:**
   - Mudar imports de `drizzle-orm/mysql-core` para `drizzle-orm/pg-core`
   - Atualizar tipos de colunas

3. **Configurar variável:**
```env
DATABASE_URL=postgresql://usuario:senha@host:5432/database
```

---

## 3. Configuração de Storage (Armazenamento de Arquivos)

### Opção A: Manus Storage (Recomendado)

Se você está usando Manus, o storage já está configurado.

**Variáveis de Ambiente:**
```env
BUILT_IN_FORGE_API_URL=https://forge.manus.im
BUILT_IN_FORGE_API_KEY=sua_chave_api
VITE_FRONTEND_FORGE_API_URL=https://forge.manus.im
VITE_FRONTEND_FORGE_API_KEY=sua_chave_api_frontend
```

**Como obter:**
1. Acesse seu painel Manus
2. Vá para "API Keys"
3. Copie as chaves

**Teste:**
```bash
curl -H "Authorization: Bearer sua_chave" https://forge.manus.im/health
```

---

### Opção B: AWS S3

1. **Criar conta AWS e bucket S3:**
   - Acesse https://aws.amazon.com
   - Crie um bucket S3
   - Crie credenciais IAM

2. **Modificar `server/storage.ts`:**
   - Usar `@aws-sdk/client-s3` (já instalado)
   - Implementar upload/download com S3

3. **Configurar variáveis:**
```env
AWS_ACCESS_KEY_ID=sua_chave
AWS_SECRET_ACCESS_KEY=seu_secret
AWS_S3_BUCKET=seu_bucket
AWS_REGION=us-east-1
```

---

### Opção C: Cloudinary

1. **Criar conta em Cloudinary:**
   - Acesse https://cloudinary.com
   - Crie uma conta gratuita

2. **Modificar `server/storage.ts`:**
   - Usar biblioteca `cloudinary`

3. **Configurar variáveis:**
```env
CLOUDINARY_CLOUD_NAME=seu_cloud_name
CLOUDINARY_API_KEY=sua_chave
CLOUDINARY_API_SECRET=seu_secret
```

---

## 4. Configuração de Notificações

### Opção A: Manus Notifications (Recomendado)

Se você está usando Manus, as notificações já estão configuradas.

**Variáveis de Ambiente:**
```env
BUILT_IN_FORGE_API_URL=https://forge.manus.im
BUILT_IN_FORGE_API_KEY=sua_chave_api
```

**Uso no código:**
```typescript
import { notifyOwner } from "./server/_core/notification";

await notifyOwner({
  title: "Novo Pedido",
  content: "Você recebeu um novo pedido #123"
});
```

---

### Opção B: Email (SendGrid/Mailgun)

1. **Criar conta em SendGrid:**
   - Acesse https://sendgrid.com
   - Crie uma API key

2. **Modificar `server/_core/notification.ts`:**
   - Usar biblioteca `@sendgrid/mail`

3. **Configurar variáveis:**
```env
SENDGRID_API_KEY=sua_chave
NOTIFICATION_EMAIL=seu_email@exemplo.com
```

---

## 5. Configuração de Geração de Imagens (IA)

### Opção A: Manus Image Generation (Recomendado)

Se você está usando Manus, a geração de imagens já está configurada.

**Variáveis de Ambiente:**
```env
BUILT_IN_FORGE_API_URL=https://forge.manus.im
BUILT_IN_FORGE_API_KEY=sua_chave_api
```

**Uso no código:**
```typescript
import { generateImage } from "./server/_core/imageGeneration";

const { url } = await generateImage({
  prompt: "Uma imagem de um jogo"
});
```

---

### Opção B: OpenAI DALL-E

1. **Criar conta em OpenAI:**
   - Acesse https://openai.com
   - Gere uma API key

2. **Modificar `server/_core/imageGeneration.ts`:**
   - Usar biblioteca `openai`

3. **Configurar variáveis:**
```env
OPENAI_API_KEY=sua_chave
```

---

## 6. Configuração de Chat/LLM

### Opção A: Manus LLM (Recomendado)

Se você está usando Manus, o LLM já está configurado.

**Variáveis de Ambiente:**
```env
BUILT_IN_FORGE_API_URL=https://forge.manus.im
BUILT_IN_FORGE_API_KEY=sua_chave_api
```

**Uso no código:**
```typescript
import { invokeLLM } from "./server/_core/llm";

const response = await invokeLLM({
  messages: [
    { role: "user", content: "Olá!" }
  ]
});
```

---

### Opção B: OpenAI GPT

1. **Criar conta em OpenAI**

2. **Modificar `server/_core/llm.ts`:**
   - Usar biblioteca `openai`

3. **Configurar variáveis:**
```env
OPENAI_API_KEY=sua_chave
OPENAI_MODEL=gpt-4
```

---

## 7. Configuração de Google Maps

### Opção A: Manus Maps Proxy (Recomendado)

Se você está usando Manus, o proxy de maps já está configurado.

**Variáveis de Ambiente:**
```env
VITE_FRONTEND_FORGE_API_URL=https://forge.manus.im
VITE_FRONTEND_FORGE_API_KEY=sua_chave_api_frontend
```

**Uso no código:**
```typescript
import { Map } from "@/components/Map";

<Map onMapReady={(map) => {
  // Usar Google Maps normalmente
}} />
```

---

### Opção B: Google Maps API Direto

1. **Criar projeto no Google Cloud Console**

2. **Ativar Google Maps API**

3. **Gerar API key**

4. **Modificar `client/src/components/Map.tsx`:**
   - Usar API key direto

5. **Configurar variáveis:**
```env
VITE_GOOGLE_MAPS_API_KEY=sua_chave
```

---

## 8. Variáveis de Ambiente Completas (Manus)

Crie um arquivo `.env.production` com todas as variáveis:

```env
# Banco de Dados
DATABASE_URL=mysql://usuario:senha@host:3306/database

# Autenticação (Manus)
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://portal.manus.im
VITE_APP_ID=seu_app_id
JWT_SECRET=sua_chave_jwt_secreta

# Storage (Manus)
BUILT_IN_FORGE_API_URL=https://forge.manus.im
BUILT_IN_FORGE_API_KEY=sua_chave_api
VITE_FRONTEND_FORGE_API_URL=https://forge.manus.im
VITE_FRONTEND_FORGE_API_KEY=sua_chave_api_frontend

# Aplicação
VITE_APP_TITLE=Morásio Digital | Recarga Jogo Angola
VITE_APP_LOGO=/logo.png
NODE_ENV=production

# Analytics (opcional)
VITE_ANALYTICS_ENDPOINT=seu_endpoint
VITE_ANALYTICS_WEBSITE_ID=seu_id

# Proprietário
OWNER_NAME=Seu Nome
OWNER_OPEN_ID=seu_open_id
```

---

## 9. Checklist de Configuração

### Antes de Fazer Deploy
- [ ] Configurar banco de dados
- [ ] Gerar `JWT_SECRET` seguro
- [ ] Configurar OAuth (Manus ou alternativa)
- [ ] Configurar Storage (Manus ou alternativa)
- [ ] Testar build local: `pnpm build`
- [ ] Testar servidor local: `NODE_ENV=production node dist/index.js`

### Variáveis Críticas
- [ ] `DATABASE_URL` - Banco de dados
- [ ] `OAUTH_SERVER_URL` - Autenticação
- [ ] `JWT_SECRET` - Segurança de sessão
- [ ] `BUILT_IN_FORGE_API_URL` - Storage
- [ ] `BUILT_IN_FORGE_API_KEY` - Storage

### Testes Após Configuração
- [ ] Login funciona
- [ ] Upload de comprovantes funciona
- [ ] Pedidos são criados
- [ ] Blog funciona
- [ ] Comentários funcionam
- [ ] Notificações funcionam

---

## 10. Troubleshooting

### Erro: "OAUTH_SERVER_URL is not configured"
```bash
# Verificar variável
echo $OAUTH_SERVER_URL

# Configurar
export OAUTH_SERVER_URL=https://api.manus.im
```

### Erro: "Database connection failed"
```bash
# Testar conexão
mysql -h host -u usuario -p -e "SELECT 1"

# Verificar DATABASE_URL
echo $DATABASE_URL
```

### Erro: "Storage credentials missing"
```bash
# Verificar variáveis
echo $BUILT_IN_FORGE_API_URL
echo $BUILT_IN_FORGE_API_KEY
```

### Erro: "Port already in use"
```bash
# Matar processo na porta 3000
lsof -i :3000
kill -9 PID
```

---

## 11. Recursos Úteis

- [Manus Documentation](https://manus.im/docs)
- [Google Cloud Console](https://console.cloud.google.com)
- [GitHub OAuth](https://github.com/settings/developers)
- [AWS S3](https://aws.amazon.com/s3)
- [Cloudinary](https://cloudinary.com)
- [SendGrid](https://sendgrid.com)
- [OpenAI](https://openai.com)

---

## Suporte

Se você tiver dúvidas sobre a configuração, consulte:
1. Este arquivo (SETUP_INSTRUCTIONS.md)
2. Documentação oficial de cada serviço
3. Logs da aplicação: `pm2 logs morasio-digital`
