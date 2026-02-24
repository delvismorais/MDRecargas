/**
 * OAuth 2.0 Social Login Integration
 * Suporta Google e Facebook
 * Integrado com o sistema de autenticação existente
 */

import axios from "axios";
import { ENV } from "./env";

// Tipos para resposta do Google
export interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope: string;
  token_type: string;
  id_token: string;
}

export interface GoogleUserInfo {
  id: string;
  email: string;
  name: string;
  picture: string;
  given_name: string;
  family_name: string;
}

// Tipos para resposta do Facebook
export interface FacebookTokenResponse {
  access_token: string;
  token_type: string;
  expires_in?: number;
}

export interface FacebookUserInfo {
  id: string;
  email: string;
  name: string;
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

/**
 * Classe para gerenciar autenticação OAuth com Google e Facebook
 */
export class SocialOAuthService {
  private googleClientId: string;
  private googleClientSecret: string;
  private facebookAppId: string;
  private facebookAppSecret: string;
  private redirectUri: string;

  constructor() {
    this.googleClientId = process.env.GOOGLE_CLIENT_ID || "";
    this.googleClientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
    this.facebookAppId = process.env.FACEBOOK_APP_ID || "";
    this.facebookAppSecret = process.env.FACEBOOK_APP_SECRET || "";
    this.redirectUri = process.env.OAUTH_REDIRECT_URI || "http://localhost:5173/auth/callback";

    if (!this.googleClientId || !this.googleClientSecret) {
      console.warn(
        "[OAuth] Google credentials not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET"
      );
    }

    if (!this.facebookAppId || !this.facebookAppSecret) {
      console.warn(
        "[OAuth] Facebook credentials not configured. Set FACEBOOK_APP_ID and FACEBOOK_APP_SECRET"
      );
    }
  }

  /**
   * Gera URL de autorização do Google
   */
  getGoogleAuthUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.googleClientId,
      redirect_uri: this.redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      access_type: "offline",
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  /**
   * Gera URL de autorização do Facebook
   */
  getFacebookAuthUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.facebookAppId,
      redirect_uri: this.redirectUri,
      scope: "email,public_profile",
      state,
      response_type: "code",
    });

    return `https://www.facebook.com/v18.0/dialog/oauth?${params.toString()}`;
  }

  /**
   * Troca código de autorização por token do Google
   */
  async exchangeGoogleCode(code: string): Promise<GoogleTokenResponse> {
    try {
      const response = await axios.post<GoogleTokenResponse>(
        "https://oauth2.googleapis.com/token",
        {
          client_id: this.googleClientId,
          client_secret: this.googleClientSecret,
          code,
          grant_type: "authorization_code",
          redirect_uri: this.redirectUri,
        }
      );

      return response.data;
    } catch (error) {
      console.error("[OAuth] Google token exchange failed:", error);
      throw new Error("Falha ao trocar código do Google por token");
    }
  }

  /**
   * Troca código de autorização por token do Facebook
   */
  async exchangeFacebookCode(code: string): Promise<FacebookTokenResponse> {
    try {
      const response = await axios.get<FacebookTokenResponse>(
        "https://graph.facebook.com/v18.0/oauth/access_token",
        {
          params: {
            client_id: this.facebookAppId,
            client_secret: this.facebookAppSecret,
            code,
            redirect_uri: this.redirectUri,
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error("[OAuth] Facebook token exchange failed:", error);
      throw new Error("Falha ao trocar código do Facebook por token");
    }
  }

  /**
   * Obtém informações do usuário do Google usando access token
   */
  async getGoogleUserInfo(accessToken: string): Promise<GoogleUserInfo> {
    try {
      const response = await axios.get<GoogleUserInfo>(
        "https://www.googleapis.com/oauth2/v2/userinfo",
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error("[OAuth] Failed to get Google user info:", error);
      throw new Error("Falha ao obter informações do usuário do Google");
    }
  }

  /**
   * Obtém informações do usuário do Facebook usando access token
   */
  async getFacebookUserInfo(accessToken: string): Promise<FacebookUserInfo> {
    try {
      const response = await axios.get<FacebookUserInfo>(
        "https://graph.facebook.com/me",
        {
          params: {
            fields: "id,email,name,picture,first_name,last_name",
            access_token: accessToken,
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error("[OAuth] Failed to get Facebook user info:", error);
      throw new Error("Falha ao obter informações do usuário do Facebook");
    }
  }

  /**
   * Valida token do Google (opcional, para validação extra)
   */
  async validateGoogleToken(idToken: string): Promise<GoogleUserInfo> {
    try {
      const response = await axios.get<any>(
        `https://www.googleapis.com/oauth2/v1/tokeninfo?id_token=${idToken}`
      );

      return {
        id: response.data.user_id,
        email: response.data.email,
        name: response.data.name || "",
        picture: response.data.picture || "",
        given_name: response.data.given_name || "",
        family_name: response.data.family_name || "",
      };
    } catch (error) {
      console.error("[OAuth] Google token validation failed:", error);
      throw new Error("Token do Google inválido");
    }
  }
}

export const socialOAuthService = new SocialOAuthService();
