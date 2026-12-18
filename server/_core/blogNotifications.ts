import { sendAdminEmail, sendEmail } from "./email";

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function safeUrl(value: unknown, fallback: string) {
  const raw = String(value ?? "");
  return /^https?:\/\//i.test(raw) ? raw : fallback;
}

function blogEmailHtml(input: { eyebrow: string; title: string; intro: string; details: string; ctaLabel: string; ctaUrl?: string }) {
  const url = safeUrl(input.ctaUrl, "https://recargas.morasio.online/blog");
  return `<!doctype html><html lang="pt-AO"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>@media only screen and (max-width:620px){.blog-shell{width:100%!important}.blog-pad{padding-left:20px!important;padding-right:20px!important}.blog-title{font-size:25px!important;line-height:30px!important}}</style></head><body style="margin:0;background:#efede6;font-family:Arial,sans-serif;color:#171717"><span style="display:none!important;font-size:1px;line-height:1px;color:#efede6;max-height:0;max-width:0;opacity:0;overflow:hidden;">${escapeHtml(input.intro)}</span><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#efede6;padding:28px 12px"><tr><td align="center"><table role="presentation" class="blog-shell" width="100%" style="max-width:640px;background:#fbfaf6;border:1px solid #171717"><tr><td style="background:#171717;padding:24px 28px;border-bottom:5px solid #f5b721"><p style="margin:0;color:#f5b721;font-size:11px;font-weight:800;letter-spacing:2px;text-transform:uppercase">MD RECARGAS · ${escapeHtml(input.eyebrow)}</p><h1 class="blog-title" style="margin:12px 0 0;color:#fff;font-size:30px;line-height:1.05;text-transform:uppercase">${escapeHtml(input.title)}</h1></td></tr><tr><td class="blog-pad" style="padding:28px"><p style="font-size:16px;line-height:1.7;margin:0 0 18px">${escapeHtml(input.intro)}</p><div style="background:#f2efe7;border-left:4px solid #ee3c2d;padding:16px;font-size:14px;line-height:1.7">${input.details}</div><p style="margin:26px 0 0"><a href="${escapeHtml(url)}" style="display:inline-block;background:#ee3c2d;color:#fff;text-decoration:none;padding:14px 20px;font-size:12px;font-weight:800;letter-spacing:1px;text-transform:uppercase">${escapeHtml(input.ctaLabel)}</a></p></td></tr><tr><td class="blog-pad" style="padding:18px 28px;background:#171717;color:#aaa;font-size:12px;line-height:1.6">Este e-mail foi enviado automaticamente pela MD Recargas. Para responder, utilize recargas@morasio.online.</td></tr></table></td></tr></table></body></html>`;
}

function postUrl(slug: string) {
  return `https://recargas.morasio.online/blog/post/${encodeURIComponent(slug)}`;
}

export async function notifyBlogSubmission(input: { title: string; author: string; authorEmail?: string | null; slug: string }) {
  const details = `<strong>Autor:</strong> ${escapeHtml(input.author)}<br><strong>Título:</strong> ${escapeHtml(input.title)}<br><strong>Estado:</strong> Aguardando aprovação`;
  await sendAdminEmail({
    subject: `Novo post para revisão: ${input.title}`,
    text: `Novo post enviado por ${input.author}: ${input.title}. Aguardando aprovação.`,
    html: blogEmailHtml({ eyebrow: "Revisão editorial", title: "Novo post recebido", intro: "Um criador enviou um novo conteúdo para revisão no blog.", details, ctaLabel: "Abrir painel de aprovação", ctaUrl: "https://recargas.morasio.online/admin/aprovar-posts" }),
    fromType: "support",
  });
}

export async function notifyBlogApproval(input: { title: string; author: string; authorEmail?: string | null; slug: string; approved: boolean; reason?: string }) {
  if (!input.authorEmail) return false;
  const approved = input.approved;
  const details = `<strong>Post:</strong> ${escapeHtml(input.title)}<br><strong>Autor:</strong> ${escapeHtml(input.author)}<br><strong>Estado:</strong> ${approved ? "Publicado" : "Devolvido para revisão"}${input.reason ? `<br><strong>Nota:</strong> ${escapeHtml(input.reason)}` : ""}`;
  return sendEmail({
    to: input.authorEmail,
    subject: approved ? `Seu post foi aprovado: ${input.title}` : `Seu post precisa de revisão: ${input.title}`,
    text: `${approved ? "Seu post foi aprovado e publicado" : "Seu post foi devolvido para revisão"}: ${input.title}.`,
    html: blogEmailHtml({ eyebrow: approved ? "Post aprovado" : "Revisão necessária", title: approved ? "Conteúdo publicado" : "Ajustes solicitados", intro: approved ? "Boas notícias: o seu conteúdo já está publicado no blog da MD Recargas." : "O seu conteúdo foi analisado e precisa de ajustes antes da publicação.", details, ctaLabel: approved ? "Ver publicação" : "Abrir o meu perfil", ctaUrl: approved ? postUrl(input.slug) : "https://recargas.morasio.online/perfil" }),
    fromType: "noreply",
  });
}

export async function notifyBlogUpdate(input: { title: string; author: string; authorEmail?: string | null; slug: string }) {
  if (!input.authorEmail) return false;
  return sendEmail({
    to: input.authorEmail,
    subject: `Seu post foi atualizado: ${input.title}`,
    text: `O post ${input.title} foi atualizado pela equipa editorial.`,
    html: blogEmailHtml({ eyebrow: "Atualização editorial", title: "Post atualizado", intro: "A equipa editorial atualizou um conteúdo associado ao seu perfil de criador.", details: `<strong>Post:</strong> ${escapeHtml(input.title)}<br><strong>Autor:</strong> ${escapeHtml(input.author)}`, ctaLabel: "Ver publicação", ctaUrl: postUrl(input.slug) }),
    fromType: "noreply",
  });
}

export async function notifyBlogComment(input: { title: string; author: string; authorEmail?: string | null; commenterName: string; comment: string; postId: number; slug: string; }) {
  const details = `<strong>Post:</strong> ${escapeHtml(input.title)}<br><strong>Comentador:</strong> ${escapeHtml(input.commenterName)}<br><strong>Comentário:</strong><br>${escapeHtml(input.comment).replace(/\n/g, "<br>")}`;
  const tasks: Promise<boolean>[] = [sendAdminEmail({ subject: `Novo comentário no post: ${input.title}`, text: `Novo comentário de ${input.commenterName} no post ${input.title}: ${input.comment}`, html: blogEmailHtml({ eyebrow: "Comentário", title: "Novo comentário recebido", intro: "Um leitor comentou num conteúdo do blog.", details, ctaLabel: "Moderar comentários", ctaUrl: "https://recargas.morasio.online/admin/aprovar-comentarios" }), fromType: "support" })];
  if (input.authorEmail) tasks.push(sendEmail({ to: input.authorEmail, subject: `Novo comentário no seu post: ${input.title}`, text: `${input.commenterName} comentou no seu post ${input.title}: ${input.comment}`, html: blogEmailHtml({ eyebrow: "Comunidade", title: "Comentaram no seu post", intro: "Um leitor deixou um novo comentário no seu conteúdo.", details, ctaLabel: "Ver o post", ctaUrl: postUrl(input.slug) }), fromType: "noreply" }));
  const results = await Promise.all(tasks);
  return results.every(Boolean);
}
