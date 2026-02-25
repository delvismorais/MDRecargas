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
import { OAuth2Client } from "google-auth-library";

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
  private googleClient: OAuth2Client;
  private facebookAppId: string;
  private facebookAppSecret: string;

  constructor() {
    this.googleClientId = process.env.VITE_GOOGLE_CLIENT_ID || "";
    this.googleClient = new OAuth2Client(this.googleClientId);
    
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
   * Usa a biblioteca oficial google-auth-library para validação segura.
   */
  async validateGoogleIdToken(idToken: string): Promise<GoogleIdTokenPayload> {
    try {
      // Tenta validar usando a biblioteca oficial (mais seguro)
      const ticket = await this.googleClient.verifyIdToken({
        idToken: idToken,
        audience: this.googleClientId,
      });
      
      const payload = ticket.getPayload();
      if (!payload) {
        throw new Error("Empty payload from Google token");
      }

      return {
        iss: payload.iss,
        azp: payload.azp || "",
        aud: payload.aud,
        sub: payload.sub,
        email: payload.email || "",
        email_verified: !!payload.email_verified,
        name: payload.name || "",
        picture: payload.picture || "",
        given_name: payload.given_name || "",
        family_name: payload.family_name || "",
        iat: payload.iat,
        exp: payload.exp,
      };
    } catch (error: any) {
      console.error("[OAuth] Google token validation via library failed:", error.message);
      
      // Fallback para validação via endpoint do Google caso a biblioteca falhe (ex: problemas de rede local)
      try {
        console.log("[OAuth] Attempting fallback validation via Google API endpoint...");
        const response = await axios.get(
          `https://www.googleapis.com/oauth2/v3/tokeninfo?id_token=${idToken}`
        );

        const data = response.data;
        
        // Verificações básicas de segurança no fallback
        if (data.aud !== this.googleClientId) {
          throw new Error("Token audience mismatch (fallback)");
        }
        
        const now = Math.floor(Date.now() / 1000);
        if (parseInt(data.exp) < now) {
          throw new Error("Token expired (fallback)");
        }

        return {
          iss: data.iss,
          azp: data.azp || "",
          aud: data.aud,
          sub: data.sub,
          email: data.email || "",
          email_verified: data.email_verified === "true",
          name: data.name || "",
          picture: data.picture || "",
          given_name: data.given_name || "",
          family_name: data.family_name || "",
          iat: parseInt(data.iat),
          exp: parseInt(data.exp),
        };
      } catch (fallbackError: any) {
        console.error("[OAuth] Fallback validation also failed:", fallbackError.message);
        throw new Error("Token do Google inválido ou expirado. Verifique se as credenciais do projeto estão corretas.");
      }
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
