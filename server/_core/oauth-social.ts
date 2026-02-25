/**
 * OAuth 2.0 Social Login Integration (2026)
 * Google Identity Services
 * 
 * Fluxo:
 * 1. Frontend envia ID Token (Google)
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

// ============= CLASSE PRINCIPAL =============

export class SocialOAuthService {
  private googleClientId: string;

  constructor() {
    this.googleClientId = process.env.VITE_GOOGLE_CLIENT_ID || "";

    if (!this.googleClientId) {
      console.warn(
        "[OAuth] Google Client ID not configured. Set VITE_GOOGLE_CLIENT_ID"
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
}

export const socialOAuthService = new SocialOAuthService();
