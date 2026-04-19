import * as nodemailer from 'nodemailer';
import { ENV } from './env';

// Configuração do Nodemailer
const transporter = nodemailer.createTransport({
  host: ENV.emailHost,
  port: ENV.emailPort,
  secure: ENV.emailPort === 465, // true for 465, false for other ports
  auth: {
    user: ENV.emailUser,
    pass: ENV.emailPass,
  },
});

/**
 * Envia um e-mail.
 * @param to Destinatário(s).
 * @param subject Assunto do e-mail.
 * @param text Conteúdo do e-mail em texto puro.
 * @param html Conteúdo do e-mail em HTML.
 */
export async function sendEmail({
  to,
  subject,
  text,
  html,
}: {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
}) {
  if (!ENV.emailUser || !ENV.emailPass || !ENV.emailHost) {
    console.warn("[Email] Serviço de e-mail não configurado. Verifique as variáveis de ambiente EMAIL_USER, EMAIL_PASS e EMAIL_HOST.");
    return false;
  }

  try {
    const info = await transporter.sendMail({
      from: `MD Recargas <${ENV.emailUser}>`,
      to: Array.isArray(to) ? to.join(', ') : to,
      subject,
      text: text || (html ? html.replace(/<[^>]*>?/gm, '') : ''),
      html,
    });

    console.log("[Email] Mensagem enviada: %s", info.messageId);
    return true;
  } catch (error) {
    console.error("[Email] Erro ao enviar e-mail:", error);
    return false;
  }
}

/**
 * Envia um e-mail para o administrador.
 * @param subject Assunto do e-mail.
 * @param text Conteúdo do e-mail em texto puro.
 * @param html Conteúdo do e-mail em HTML.
 */
export async function sendAdminEmail({
    subject,
    text,
    html,
}: {
    subject: string;
    text?: string;
    html?: string;
}) {
    if (!ENV.adminEmail) {
        console.warn("[Email] E-mail do administrador não configurado. Verifique a variável de ambiente ADMIN_EMAIL.");
        return false;
    }
    return sendEmail({
        to: ENV.adminEmail,
        subject: `[ADMIN] ${subject}`,
        text,
        html,
    });
}
