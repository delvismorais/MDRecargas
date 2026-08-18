import { desc, eq } from "drizzle-orm";

export type LeadSource = "user" | "order" | "comment" | "newsletter" | "manual";
export type MarketingPermission = "subscribed" | "permission_required";

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  source: LeadSource[];
  sourceIds: string[];
  createdAt: Date;
  emailMarketingPermission: MarketingPermission;
  whatsappMarketingPermission: MarketingPermission;
}

type RawLead = Omit<Lead, "source" | "sourceIds" | "emailMarketingPermission" | "whatsappMarketingPermission"> & {
  source: LeadSource;
  sourceId: string;
  emailMarketingPermission?: MarketingPermission;
  whatsappMarketingPermission?: MarketingPermission;
};

function cleanText(value: unknown): string {
  return String(value || "").trim();
}

function normalizeEmail(value: unknown): string {
  return cleanText(value).toLowerCase();
}

function normalizePhone(value: unknown): string {
  return cleanText(value).replace(/[^\d+]/g, "");
}

function displayName(value: unknown): string {
  const result = cleanText(value);
  return result && result !== "N/A" ? result : "Contacto sem nome";
}

function mergeLead(groups: Lead[], raw: RawLead) {
  const email = normalizeEmail(raw.email);
  const phone = normalizePhone(raw.phone);
  if (!email && !phone) return;

  const existing = groups.find((item) =>
    (email && normalizeEmail(item.email) === email) ||
    (phone && normalizePhone(item.phone) === phone),
  );

  if (!existing) {
    groups.push({
      id: `${raw.source}_${raw.sourceId}`,
      name: displayName(raw.name),
      email,
      phone: phone || null,
      source: [raw.source],
      sourceIds: [`${raw.source}_${raw.sourceId}`],
      createdAt: raw.createdAt,
      // Só inscrições explícitas da newsletter entram como autorizadas para campanhas.
      // Pedidos, logins e comentários continuam visíveis como contactos operacionais.
      emailMarketingPermission: raw.emailMarketingPermission || (raw.source === "newsletter" ? "subscribed" : "permission_required"),
      whatsappMarketingPermission: raw.whatsappMarketingPermission || "permission_required",
    });
    return;
  }

  if (!existing.source.includes(raw.source)) existing.source.push(raw.source);
  if (!existing.sourceIds.includes(`${raw.source}_${raw.sourceId}`)) existing.sourceIds.push(`${raw.source}_${raw.sourceId}`);
  if (!existing.email && email) existing.email = email;
  if (!existing.phone && phone) existing.phone = phone;
  if (existing.name === "Contacto sem nome" && displayName(raw.name) !== "Contacto sem nome") existing.name = displayName(raw.name);
  if (new Date(raw.createdAt).getTime() > new Date(existing.createdAt).getTime()) existing.createdAt = raw.createdAt;
  if (raw.source === "newsletter" || raw.emailMarketingPermission === "subscribed") existing.emailMarketingPermission = "subscribed";
  if (raw.whatsappMarketingPermission === "subscribed") existing.whatsappMarketingPermission = "subscribed";
}

async function safelyAdd(
  leads: Lead[],
  source: LeadSource,
  loader: () => Promise<Array<{ id: number; name?: unknown; email?: unknown; phone?: unknown; createdAt: Date; emailMarketingPermission?: MarketingPermission; whatsappMarketingPermission?: MarketingPermission }>>,
) {
  try {
    const records = await loader();
    records.forEach((record) => mergeLead(leads, {
      id: `${source}_${record.id}`,
      name: displayName(record.name),
      email: cleanText(record.email),
      phone: cleanText(record.phone) || null,
      source,
      sourceId: String(record.id),
      createdAt: record.createdAt,
      emailMarketingPermission: record.emailMarketingPermission,
      whatsappMarketingPermission: record.whatsappMarketingPermission,
    }));
  } catch (error) {
    // Cada origem é opcional durante transições de schema. Um problema isolado não pode ocultar os restantes contactos.
    console.warn(`[Marketing] Não foi possível ler a fonte ${source}:`, error);
  }
}

/**
 * Consolida os contactos existentes no site. Esta função é de leitura e não altera
 * utilizadores, pedidos nem subscrições. A lista separa contactos autorizados da
 * newsletter de contactos operacionais, evitando tratar automaticamente pedidos ou
 * logins como consentimento para campanhas.
 */
export async function getAllLeads(): Promise<Lead[]> {
  const db = await (await import("./db")).getDb();
  if (!db) return [];

  const { users, orders, blogComments, blogCommentReplies, newsletterSubscribers, manualLeads } = await import("../drizzle/schema");
  const leads: Lead[] = [];

  await safelyAdd(leads, "user", async () => db.select({
    id: users.id,
    name: users.name,
    email: users.email,
    phone: users.phone,
    createdAt: users.createdAt,
  }).from(users));

  await safelyAdd(leads, "order", async () => db.select({
    id: orders.id,
    name: orders.customerName,
    email: orders.customerEmail,
    phone: orders.customerPhone,
    createdAt: orders.createdAt,
  }).from(orders));

  await safelyAdd(leads, "comment", async () => db.select({
    id: blogComments.id,
    name: blogComments.authorName,
    email: blogComments.authorEmail,
    createdAt: blogComments.createdAt,
  }).from(blogComments));

  await safelyAdd(leads, "comment", async () => db.select({
    id: blogCommentReplies.id,
    name: blogCommentReplies.authorName,
    email: blogCommentReplies.authorEmail,
    createdAt: blogCommentReplies.createdAt,
  }).from(blogCommentReplies));

  await safelyAdd(leads, "newsletter", async () => db.select({
    id: newsletterSubscribers.id,
    name: newsletterSubscribers.name,
    email: newsletterSubscribers.email,
    createdAt: newsletterSubscribers.createdAt,
  }).from(newsletterSubscribers).where(eq(newsletterSubscribers.isActive, 1)));

  await safelyAdd(leads, "manual", async () => db.select({
    id: manualLeads.id,
    name: manualLeads.name,
    email: manualLeads.email,
    phone: manualLeads.phone,
    createdAt: manualLeads.createdAt,
    emailMarketingPermission: manualLeads.emailMarketingPermission,
    whatsappMarketingPermission: manualLeads.whatsappMarketingPermission,
  }).from(manualLeads));

  return leads.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export interface MarketingContactInput {
  name?: string;
  email?: string;
  phone?: string;
  emailMarketingPermission?: MarketingPermission;
  whatsappMarketingPermission?: MarketingPermission;
}

/** Insere apenas contactos novos no repositório manual, normalizando dados e ignorando duplicados existentes. */
export async function importManualLeads(inputs: MarketingContactInput[]) {
  const db = await (await import("./db")).getDb();
  if (!db) throw new Error("Banco de dados indisponível");
  const { manualLeads } = await import("../drizzle/schema");

  const existing = await db.select({
    id: manualLeads.id,
    email: manualLeads.email,
    phone: manualLeads.phone,
    emailMarketingPermission: manualLeads.emailMarketingPermission,
    whatsappMarketingPermission: manualLeads.whatsappMarketingPermission,
  }).from(manualLeads);
  const identity = new Map<string, (typeof existing)[number]>();
  existing.forEach((item) => {
    const email = normalizeEmail(item.email);
    const phone = normalizePhone(item.phone);
    if (email) identity.set(email, item);
    if (phone) identity.set(phone, item);
  });
  const batchIdentity = new Set<string>();
  const rows: Array<{ name: string; email: string | null; phone: string | null; emailMarketingPermission: MarketingPermission; whatsappMarketingPermission: MarketingPermission }> = [];
  let updatedPermissions = 0;

  for (const input of inputs) {
    const email = normalizeEmail(input.email);
    const phone = normalizePhone(input.phone);
    const keys = [email, phone].filter(Boolean);
    if (!keys.length) continue;
    const alreadySaved = keys.map((key) => identity.get(key)).find(Boolean);
    if (alreadySaved) {
      const permissionUpdate: Partial<{ emailMarketingPermission: MarketingPermission; whatsappMarketingPermission: MarketingPermission }> = {};
      if (input.emailMarketingPermission === "subscribed" && alreadySaved.emailMarketingPermission !== "subscribed") permissionUpdate.emailMarketingPermission = "subscribed";
      if (input.whatsappMarketingPermission === "subscribed" && alreadySaved.whatsappMarketingPermission !== "subscribed") permissionUpdate.whatsappMarketingPermission = "subscribed";
      if (Object.keys(permissionUpdate).length) {
        await db.update(manualLeads).set(permissionUpdate).where(eq(manualLeads.id, alreadySaved.id));
        updatedPermissions += 1;
      }
      continue;
    }
    if (keys.some((key) => batchIdentity.has(key))) continue;
    keys.forEach((key) => batchIdentity.add(key));
    rows.push({
      name: displayName(input.name),
      email: email || null,
      phone: phone || null,
      emailMarketingPermission: input.emailMarketingPermission || "permission_required",
      whatsappMarketingPermission: input.whatsappMarketingPermission || "permission_required",
    });
  }

  if (rows.length) await db.insert(manualLeads).values(rows);
  return { inserted: rows.length, updatedPermissions, skipped: Math.max(0, inputs.length - rows.length - updatedPermissions) };
}

/** Atualiza somente o consentimento de e-mail de contactos manuais. */
export async function setManualLeadEmailPermission(email: string, permission: MarketingPermission, name?: string | null) {
  const db = await (await import("./db")).getDb();
  if (!db) throw new Error("Banco de dados indisponível");
  const { manualLeads } = await import("../drizzle/schema");
  const normalized = normalizeEmail(email);
  if (!normalized) return { updated: 0, created: 0 };
  const existing = await db.select({ id: manualLeads.id }).from(manualLeads).where(eq(manualLeads.email, normalized)).limit(1);
  if (existing.length) {
    const result = await db.update(manualLeads)
      .set({ emailMarketingPermission: permission })
      .where(eq(manualLeads.email, normalized));
    return { updated: Number((result as any)?.affectedRows || 0), created: 0 };
  }
  if (permission !== "subscribed") return { updated: 0, created: 0 };
  await db.insert(manualLeads).values({
    name: displayName(name),
    email: normalized,
    emailMarketingPermission: "subscribed",
    whatsappMarketingPermission: "permission_required",
  });
  return { updated: 0, created: 1 };
}

/** Remove exclusivamente contactos adicionados ou importados pelo painel administrativo. */
export async function deleteManualLead(id: number) {
  const db = await (await import("./db")).getDb();
  if (!db) throw new Error("Banco de dados indisponível");
  const { manualLeads } = await import("../drizzle/schema");
  await db.delete(manualLeads).where(eq(manualLeads.id, id));
}

function quoteCSV(value: unknown) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export function leadsToCSV(leads: Lead[]): string {
  const headers = ["Nome", "Email", "Telefone / WhatsApp", "Fontes", "Email marketing", "WhatsApp marketing", "Data"];
  const rows = leads.map((lead) => [
    quoteCSV(lead.name),
    quoteCSV(lead.email),
    quoteCSV(lead.phone || ""),
    quoteCSV(lead.source.join(" | ")),
    quoteCSV(lead.emailMarketingPermission === "subscribed" ? "Subscrito" : "Confirmar autorização"),
    quoteCSV(lead.whatsappMarketingPermission === "subscribed" ? "Autorizado" : "Confirmar autorização"),
    quoteCSV(new Date(lead.createdAt).toLocaleDateString("pt-AO")),
  ].join(","));
  return `\uFEFF${[headers.join(","), ...rows].join("\n")}`;
}
