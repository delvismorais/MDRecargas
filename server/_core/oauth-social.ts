/**
 * OAuth 2.0 Social Login Integration (2026)
 * Google Identity Services + Facebook SDK v25.0+
 * 
 * Fluxo:
 * 1. Frontend envia ID Token (Google) ou Access Token (Facebook)
 * 2. Backend valida o token
 * 3. Backend extrai informações do usuário
 * 4. Backend cria/atualiza usuário no BD
 * 5. Backend cria sessão JWT
 */

import axios from "axios";

// ============= TIPOS =============

export interface GoogleIdTokenPayload {
  iss: string;
  azp: string;
  aud: string;
  sub: string;
  email: string;
  email_verified: boolean;
  at_hash?: string;
  name: string;
  picture: string;
  given_name: string;
  family_name: string;
  iat: number;
  exp: number;
}

export interface FacebookUserInfo {
  id: string;
  name: string;
  email: string;
  picture: {
    data: {
      height: number;
      is_silhouette: boolean;
      url: string;
      width: number;
    };
  };
  first_name: string;
  last_name: string;
}

// ============= CLASSE PRINCIPAL =============

export class SocialOAuthService {
  private googleClientId: string;
  private googleClientSecret: string;
  private facebookAppId: string;
  private facebookAppSecret: string;

  constructor() {
    this.googleClientId = process.env.VITE_GOOGLE_CLIENT_ID || "";
    this.googleClientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
    this.facebookAppId = process.env.VITE_FACEBOOK_APP_ID || "";
    this.facebookAppSecret = process.env.FACEBOOK_APP_SECRET || "";

    if (!this.googleClientId) {
      console.warn(
        "[OAuth] Google Client ID not configured. Set VITE_GOOGLE_CLIENT_ID"
      );
    }

    if (!this.facebookAppId || !this.facebookAppSecret) {
      console.warn(
        "[OAuth] Facebook credentials not configured. Set VITE_FACEBOOK_APP_ID and FACEBOOK_APP_SECRET"
      );
    }
  }

  /**
   * Valida e decodifica um ID Token do Google
   * 
   * Usa validação via endpoint do Google para máxima compatibilidade.
   * Também decodifica manualmente o JWT para extrair informações.
   */
  async validateGoogleIdToken(idToken: string): Promise<GoogleIdTokenPayload> {
    try {
      // Validar via endpoint do Google (recomendado para produção)
      const response = await axios.get(
        `https://www.googleapis.com/oauth2/v3/tokeninfo?id_token=${idToken}`
      );

      const data = response.data;
      
      // Verificações básicas de segurança
      if (data.aud !== this.googleClientId) {
        throw new Error("Token audience mismatch");
      }
      
      const now = Math.floor(Date.now() / 1000);
      if (parseInt(data.exp) < now) {
        throw new Error("Token expired");
      }

      // Decodificar o JWT manualmente para obter todas as informações
      const parts = idToken.split(".");
      if (parts.length !== 3) {
        throw new Error("Invalid token format");
      }

      let payload: GoogleIdTokenPayload;
      try {
        payload = JSON.parse(
          Buffer.from(parts[1], "base64").toString("utf-8")
        ) as GoogleIdTokenPayload;
      } catch (e) {
        throw new Error("Failed to decode token payload");
      }

      // Validações adicionais do payload decodificado
      if (!payload.email) {
        throw new Error("Token missing email claim");
      }

      if (!payload.sub) {
        throw new Error("Token missing sub claim");
      }

      // Validar issuer
      if (!payload.iss.includes("accounts.google.com")) {
        throw new Error("Invalid token issuer");
      }

      return payload;
    } catch (error: any) {
      console.error("[OAuth] Google token validation failed:", error.message);
      throw new Error("Token do Google inválido ou expirado. Verifique se as credenciais estão corretas no servidor.");
    }
  }

  /**
   * Valida um Access Token do Facebook e obtém informações do usuário
   */
  async validateFacebookAccessToken(accessToken: string): Promise<FacebookUserInfo> {
    try {
      // Validar o token primeiro
      const debugResponse = await axios.get(
        "https://graph.facebook.com/debug_token",
        {
          params: {
            input_token: accessToken,
            access_token: `${this.facebookAppId}|${this.facebookAppSecret}`,
          },
        }
      );

      const tokenData = debugResponse.data.data;

      // Verificar se o token é válido
      if (!tokenData.is_valid) {
        throw new Error("Token inválido ou expirado");
      }

      // Verificar se o App ID corresponde
      if (tokenData.app_id !== this.facebookAppId) {
        throw new Error("Token app_id mismatch");
      }

      // Verificar se o token ainda não expirou
      if (tokenData.expires_at && tokenData.expires_at < Math.floor(Date.now() / 1000)) {
        throw new Error("Token expirado");
      }

      // Obter informações do usuário
      const userResponse = await axios.get<FacebookUserInfo>(
        "https://graph.facebook.com/me",
        {
          params: {
            fields: "id,name,email,picture,first_name,last_name",
            access_token: accessToken,
          },
        }
      );

      return userResponse.data;
    } catch (error) {
      console.error("[OAuth] Facebook token validation failed:", error);
      throw new Error("Token do Facebook inválido ou expirado");
    }
  }

  /**
   * Extrai informações do usuário de um ID Token do Google
   */
  extractGoogleUserInfo(payload: GoogleIdTokenPayload) {
    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      firstName: payload.given_name,
      lastName: payload.family_name,
      picture: payload.picture,
      emailVerified: payload.email_verified,
    };
  }

  /**
   * Extrai informações do usuário de uma resposta do Facebook
   */
  extractFacebookUserInfo(userInfo: FacebookUserInfo) {
    return {
      id: userInfo.id,
      email: userInfo.email,
      name: userInfo.name,
      firstName: userInfo.first_name,
      lastName: userInfo.last_name,
      picture: userInfo.picture?.data?.url || "",
    };
  }
}

export const socialOAuthService = new SocialOAuthService();
