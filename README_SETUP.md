# Morasio Digital - Guia de Início Rápido

Bem-vindo ao **Morasio Digital** - Uma plataforma completa de e-commerce para recarga de jogos e serviços digitais.

---

## 🚀 Início Rápido (5 minutos)

### Se você está usando **Manus** (Recomendado)

1. **Clonar o projeto:**
```bash
git clone seu_repositorio
cd morasio-digital
```

2. **Instalar dependências:**
```bash
pnpm install
```

3. **Configurar variáveis de ambiente:**

Crie um arquivo `.env.production` na raiz do projeto com as variáveis do seu painel Manus:

```env
DATABASE_URL=seu_banco_de_dados_manus
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://portal.manus.im
VITE_APP_ID=seu_app_id_manus
JWT_SECRET=gere_com_openssl_rand_-base64_32
BUILT_IN_FORGE_API_URL=https://forge.manus.im
BUILT_IN_FORGE_API_KEY=sua_chave_manus
VITE_FRONTEND_FORGE_API_URL=https://forge.manus.im
VITE_FRONTEND_FORGE_API_KEY=sua_chave_manus
VITE_APP_TITLE=Morásio Digital | Recarga Jogo Angola
VITE_APP_LOGO=/logo.png

# Cloudinary (Upload de imagens)
CLOUDINARY_CLOUD_NAME=seu_cloud_name
CLOUDINARY_API_KEY=sua_api_key
CLOUDINARY_API_SECRET=sua_api_secret

# E-mail — Zoho Mail (SMTP)
EMAIL_PROVIDER=zoho
EMAIL_HOST=smtp.zoho.com
EMAIL_PORT=587
EMAIL_USER=mdrecargas@morasio.shop
# Use uma senha de aplicativo Zoho; nunca a senha normal da conta.
EMAIL_PASS=sua_senha_de_aplicativo_zoho
# Deve coincidir com a caixa autenticada ou com um alias validado no Zoho.
EMAIL_FROM=mdrecargas@morasio.shop
EMAIL_REPLY_TO=recargas@morasio.shop
# 587: false + TLS; 465: true + TLS implícito
EMAIL_SECURE=false
EMAIL_REQUIRE_TLS=true
ADMIN_EMAIL=mdrecargas@morasio.shop

# WhatsApp (API Oficial da Meta)
WHATSAPP_PHONE_NUMBER_ID=seu_phone_number_id
WHATSAPP_ACCESS_TOKEN=seu_access_token
ADMIN_WHATSAPP_NUMBER=244XXXXXXXXX
```

4. **Build do projeto:**
```bash
pnpm build
```

5. **Iniciar servidor:**
```bash
NODE_ENV=production node dist/index.js
```

6. **Acessar:**
```
http://localhost:3000
```

---

## 📋 Estrutura do Projeto

```
morasio-digital/
├── client/                 # Frontend React
│   ├── src/
│   │   ├── pages/         # Páginas principais
│   │   ├── components/    # Componentes reutilizáveis
│   │   ├── lib/           # Utilitários (tRPC, SEO, etc)
│   │   └── const.ts       # Constantes da aplicação
│   └── public/            # Arquivos estáticos
├── server/                # Backend Express + tRPC
│   ├── _core/             # Serviços principais
│   │   ├── sdk.ts         # OAuth
│   │   ├── storage.ts     # Upload de arquivos
│   │   ├── llm.ts         # Chat/IA
│   │   ├── imageGeneration.ts  # Geração de imagens
│   │   └── env.ts         # Variáveis de ambiente
│   ├── routers.ts         # Endpoints tRPC
│   └── db.ts              # Funções de banco de dados
├── drizzle/               # Schema do banco de dados
├── SETUP_INSTRUCTIONS.md  # Instruções detalhadas de configuração
└── README_SETUP.md        # Este arquivo
```

---

## 🔧 Configuração Detalhada

Para instruções completas de configuração com diferentes provedores, consulte:

**[SETUP_INSTRUCTIONS.md](./SETUP_INSTRUCTIONS.md)**

Este documento contém:
- ✅ Configuração com Manus (padrão)
- ✅ Alternativas: Google OAuth, GitHub OAuth
- ✅ Alternativas de banco: MySQL, PostgreSQL
- ✅ Alternativas de storage: AWS S3, Cloudinary
- ✅ Alternativas de notificações: SendGrid, Mailgun
- ✅ Alternativas de IA: OpenAI, Anthropic
- ✅ Troubleshooting completo

---

## 🎯 Funcionalidades Principais

### 1. **E-commerce**
- Catálogo de produtos (recarga de jogos)
- Carrinho de compras
- Checkout com múltiplos métodos de pagamento
- Pedidos com código único
- Acompanhamento de pedidos

### 2. **Sistema de Pedidos**
- Criação de pedidos com múltiplos itens
- Suporte para WhatsApp como método de pagamento
- Dashboard admin com estatísticas
- Histórico de pedidos do usuário

### 3. **Blog**
- Publicação de artigos
- Sistema de comentários
- Reações em comentários (emojis)
- Busca avançada com filtros
- Página de trending posts
- SEO otimizado

### 4. **Autenticação**
- Login/logout seguro
- Perfil de usuário
- Histórico de pedidos
- Dados de entrega

### 5. **Admin Dashboard**
- Gerenciamento de pedidos
- Estatísticas de vendas
- Gerenciamento de redes sociais
- Análise de dados

---

## 📦 Dependências Principais

```json
{
  "react": "19.1.1",
  "express": "4.21.2",
  "@trpc/server": "11.6.0",
  "drizzle-orm": "0.44.5",
  "tailwindcss": "4.1.14",
  "mysql2": "3.15.0"
}
```

---

## 🔐 Segurança

### Variáveis Críticas
- `JWT_SECRET` - Deve ser uma string aleatória segura
- `BUILT_IN_FORGE_API_KEY` - Nunca compartilhe
- `DATABASE_URL` - Nunca commit no Git

### Boas Práticas
1. Usar `.env.production` para variáveis sensíveis
2. Nunca fazer commit de arquivos `.env`
3. Usar HTTPS em produção
4. Manter dependências atualizadas
5. Fazer backups regulares do banco de dados

---

## 🚀 Deployment

### Opção 1: Manus (Recomendado)
Se você está usando Manus, o deployment é automático:
1. Faça push para seu repositório
2. Manus detecta as mudanças
3. Build e deploy automático

### Opção 2: Vercel
```bash
# Conectar repositório GitHub
# Adicionar variáveis de ambiente
# Deploy automático
```

### Opção 3: Render.com
```bash
# Conectar repositório
# Configurar build command: pnpm install && pnpm build
# Configurar start command: node dist/index.js
```

### Opção 4: DigitalOcean / AWS EC2
Consulte [SETUP_INSTRUCTIONS.md](./SETUP_INSTRUCTIONS.md) para instruções detalhadas.

---

## 📊 Monitoramento

### Logs
```bash
# Desenvolvimento
pnpm dev

# Produção
pm2 logs morasio-digital
```

### Verificar Status
```bash
# Banco de dados
mysql -h host -u usuario -p -e "SELECT 1"

# OAuth
curl https://api.manus.im/health

# Storage
curl -H "Authorization: Bearer sua_chave" https://forge.manus.im/health
```

---

## 🐛 Troubleshooting

### Problema: "Cannot find module"
```bash
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

### Problema: "Database connection failed"
```bash
# Verificar DATABASE_URL
echo $DATABASE_URL

# Testar conexão
mysql -h host -u usuario -p -e "SELECT 1"
```

### Problema: "OAuth not working"
```bash
# Verificar variáveis
echo $OAUTH_SERVER_URL
echo $VITE_APP_ID

# Testar endpoint
curl https://api.manus.im/health
```

### Problema: "Port already in use"
```bash
lsof -i :3000
kill -9 PID
```

---

## 📚 Recursos

- [Documentação Manus](https://manus.im/docs)
- [tRPC Documentation](https://trpc.io)
- [Drizzle ORM](https://orm.drizzle.team)
- [React Documentation](https://react.dev)
- [Tailwind CSS](https://tailwindcss.com)
- [Express.js](https://expressjs.com)

---

## 📞 Suporte

Para dúvidas sobre configuração:
1. Consulte [SETUP_INSTRUCTIONS.md](./SETUP_INSTRUCTIONS.md)
2. Verifique os logs: `pm2 logs morasio-digital`
3. Teste as conexões manualmente (veja Troubleshooting)
4. Consulte a documentação do provedor de serviços

---

## 📝 Licença

MIT

---

## ✨ Próximos Passos

Após configurar o projeto:

1. **Personalizar conteúdo:**
   - Editar `VITE_APP_TITLE` em `.env`
   - Atualizar logo em `client/public/`
   - Modificar textos em `client/src/const.ts`

2. **Adicionar produtos:**
   - Acesse `/admin/produtos`
   - Crie novos produtos
   - Configure preços e descrições

3. **Configurar redes sociais:**
   - Acesse `/admin/redes-sociais`
   - Adicione links de redes sociais
   - Aparecem automaticamente no rodapé

4. **Publicar blog posts:**
   - Acesse `/admin/blog`
   - Crie novos artigos
   - Gerencie comentários

5. **Monitorar pedidos:**
   - Acesse `/admin/pedidos`
   - Veja estatísticas de vendas
   - Acompanhe status de pedidos

---

**Desenvolvido com ❤️ para Morasio Digital**
