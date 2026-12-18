import { createHash, randomInt } from "node:crypto";
import { sendEmailDetailed } from "./email";
import { sendSms } from "./sms";

export const PASSWORD_RESET_TTL_MS = 10 * 60 * 1000;
export const PASSWORD_RESET_MAX_ATTEMPTS = 5;
export const PASSWORD_RESET_RESEND_COOLDOWN_MS = 60 * 1000;

export function generatePasswordResetCode() {
  return randomInt(100000, 1000000).toString();
}

export function hashPasswordResetCode(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function deliverPasswordResetCode({
  email,
  phone,
  firstName,
  code,
}: {
  email: string;
  phone?: string | null;
  firstName?: string | null;
  code: string;
}) {
  const recipientName = escapeHtml(firstName?.trim() || "cliente");
  const safeCode = escapeHtml(code);
  const emailResult = await sendEmailDetailed({
    to: email,
    subject: "Seu código para redefinir a senha — MD Recargas",
    fromType: "noreply",
    text: `Olá ${firstName?.trim() || "cliente"}. O seu código de recuperação da MD Recargas é ${code}. Ele expira em 10 minutos e só pode ser usado uma vez. Se não solicitou esta alteração, ignore esta mensagem.`,
    html: `<!doctype html><html lang="pt"><body style="margin:0;background:#f6f3ec;padding:28px;font-family:Arial,sans-serif;color:#171717"><div style="max-width:560px;margin:auto;background:#fff;border:1px solid #e7dfd0;padding:32px"><div style="font-size:12px;font-weight:800;letter-spacing:2px;color:#ee3c2d">MD RECARGAS</div><h1 style="font-size:28px;line-height:1.05;margin:24px 0 12px">Redefinição de senha</h1><p style="font-size:15px;line-height:1.6">Olá ${recipientName}. Recebemos um pedido para alterar a senha da sua conta.</p><div style="margin:24px 0;padding:20px;text-align:center;background:#171717;color:#f5b721;font-size:36px;font-weight:900;letter-spacing:8px">${safeCode}</div><p style="font-size:13px;line-height:1.6;color:#5b574f">O código expira em 10 minutos, só pode ser utilizado uma vez e foi enviado também para o telefone cadastrado, quando disponível. Se não solicitou esta alteração, ignore este e-mail.</p><p style="font-size:12px;color:#8b857b;margin-top:28px">Suporte: recargas@morasio.online</p></div></body></html>`,
  });

  const smsResult = phone?.trim()
    ? await sendSms(phone.trim(), `MD Recargas: seu código de recuperação é ${code}. Expira em 10 min. Não partilhe.`)
    : false;

  return {
    emailSent: emailResult.success,
    smsSent: smsResult,
  };
}
