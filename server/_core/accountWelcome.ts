import { runInBackground } from "./background";
import { sendEmailDetailed } from "./email";
import { generateAccountWelcomeHTML, generateAccountWelcomeText } from "./emailTemplates";

type WelcomeRecipient = {
  email?: string | null;
  firstName?: string | null;
  name?: string | null;
};

/**
 * Agenda em segundo plano um email transacional para uma conta recém-criada.
 * O envio não bloqueia o fluxo de cadastro e nunca é iniciado em logins repetidos.
 */
export function queueAccountWelcomeEmail(user: WelcomeRecipient, isNewAccount: boolean): void {
  if (!isNewAccount) return;

  const email = user.email?.trim().toLowerCase();
  if (!email) return;

  const recipientName = user.firstName?.trim() || user.name?.trim() || "jogador";

  runInBackground(async () => {
    const result = await sendEmailDetailed({
      to: email,
      subject: "Bem-vindo à MD Recargas — a sua conta está pronta",
      text: generateAccountWelcomeText(recipientName),
      html: generateAccountWelcomeHTML(recipientName),
      fromType: "noreply",
    });

    if (!result.success) {
      console.error(`[AccountWelcome] Falha ao enviar email de boas-vindas (${result.code || "UNKNOWN"}).`);
    }
  }, "account-welcome");
}
