# 🔑 Guia Definitivo: Credenciais Google e Facebook (Atualizado 2026)

Este guia fornece o passo a passo exato para obter as credenciais necessárias para o login social, seguindo as interfaces e requisitos mais recentes de 2026.

---

## 🔵 1. Google Identity Services (Google Cloud)

O Google agora utiliza o **Google Identity Services**. Para o fluxo moderno, você precisará apenas do **Client ID** no frontend, mas o **Client Secret** ainda é necessário no backend para validar a autenticidade do login.

### Passo a Passo:
1.  **Acesse o Console:** Vá para [Google Cloud Console](https://console.cloud.google.com/).
2.  **Crie um Projeto:**
    *   Clique no seletor de projetos (topo esquerdo) > **Novo Projeto**.
    *   Nomeie como `Morasio Digital` e clique em **Criar**.
3.  **Configure a Tela de Consentimento OAuth:**
    *   No menu lateral, vá em **APIs e Serviços** > **Tela de consentimento OAuth**.
    *   Escolha **External** (Externo) e clique em **Criar**.
    *   Preencha os campos obrigatórios: Nome do app, e-mail de suporte e e-mail do desenvolvedor.
    *   Em **Escopos**, adicione: `.../auth/userinfo.email`, `.../auth/userinfo.profile` e `openid`.
    *   Siga até o fim e clique em **Voltar ao painel**.
4.  **Crie as Credenciais:**
    *   Vá em **Credenciais** > **Criar Credenciais** > **ID do cliente OAuth**.
    *   **Tipo de aplicativo:** Aplicativo da Web.
    *   **Origens JavaScript autorizadas:**
        *   `http://localhost:5173` (para testes)
        *   `https://seu-dominio.com` (produção)
    *   **URIs de redirecionamento autorizados:**
        *   `http://localhost:5173` (O Google Identity Services moderno muitas vezes não exige um URI de callback separado se usar o modo 'popup', mas adicione seu domínio base por segurança).
5.  **Obtenha os Dados:**
    *   Copie o **ID do cliente** (Client ID) e a **Chave secreta do cliente** (Client Secret).

---

## 🔵 2. Facebook Login (Meta for Developers)

O Facebook exige o **App ID** e o **App Secret**. Em 2026, o uso de HTTPS é obrigatório até para o `localhost` em muitos fluxos, mas o SDK de JavaScript ainda facilita o processo.

### Passo a Passo:
1.  **Acesse o Painel:** Vá para [Meta for Developers](https://developers.facebook.com/).
2.  **Crie um Aplicativo:**
    *   Clique em **Meus Aplicativos** > **Criar Aplicativo**.
    *   Selecione **Permitir que as pessoas entrem com a conta do Facebook** (ou similar para autenticação).
    *   Dê um nome ao app e clique em **Criar aplicativo**.
3.  **Configure o Facebook Login:**
    *   No painel do app, procure por **Facebook Login** e clique em **Configurar**.
    *   Selecione **Web (WWW)**.
    *   **URL do Site:** Insira `https://seu-dominio.com` (ou `http://localhost:5173` para testes).
4.  **Configurações Avançadas:**
    *   No menu lateral, vá em **Facebook Login** > **Configurações**.
    *   Certifique-se de que **Login do OAuth da Web** está ativado.
    *   **URIs de redirecionamento do OAuth válidos:** Adicione `https://seu-dominio.com/` e `http://localhost:5173/`.
5.  **Obtenha as Credenciais:**
    *   Vá em **Configurações do app** > **Básico**.
    *   Copie o **ID do Aplicativo** (App ID) e a **Chave Secreta do Aplicativo** (App Secret - você precisará clicar em 'Mostrar').

---

## 📝 Onde colocar essas chaves?

No seu arquivo `.env` (ou variáveis de ambiente do servidor):

```env
# Google
VITE_GOOGLE_CLIENT_ID=seu_client_id_aqui
GOOGLE_CLIENT_SECRET=sua_chave_secreta_aqui

# Facebook
VITE_FACEBOOK_APP_ID=seu_app_id_aqui
FACEBOOK_APP_SECRET=sua_chave_secreta_aqui
```

> **Nota:** O prefixo `VITE_` é necessário para que o frontend (Vite) consiga ler essas variáveis. As chaves secretas **NÃO** devem ter o prefixo `VITE_` para não serem expostas no navegador.
