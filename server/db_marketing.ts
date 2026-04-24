/**
 * Marketing & Leads Aggregation Module
 * Consolidates contact data from multiple sources: users, orders, blog comments, and newsletter subscribers
 */

export interface Lead {
  id: string; // Unique identifier combining source and source ID
  name: string;
  email: string;
  phone: string | null;
  source: 'user' | 'order' | 'comment' | 'newsletter'; // Data source
  sourceId: number; // ID in the source table
  createdAt: Date;
}

export async function getAllLeads(): Promise<Lead[]> {
  const db = await (await import("./db")).getDb();
  if (!db) return [];

  const { users, orders, blogComments, blogCommentReplies, newsletterSubscribers, manualLeads } = await import("../drizzle/schema");
  const { union, select } = await import("drizzle-orm");

  const leads: Lead[] = [];

  try {
    // 1. Extract leads from users table
    const userLeads = await db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      createdAt: users.createdAt,
    }).from(users).where((col: any) => col.email !== null);

    leads.push(...userLeads.map((u: any) => ({
      id: `user_${u.id}`,
      name: u.name || 'N/A',
      email: u.email || '',
      phone: u.phone || null,
      source: 'user' as const,
      sourceId: u.id,
      createdAt: u.createdAt,
    })));

    // 2. Extract leads from orders table (customers who didn't create accounts)
    const orderLeads = await db.select({
      id: orders.id,
      customerName: orders.customerName,
      customerEmail: orders.customerEmail,
      customerPhone: orders.customerPhone,
      createdAt: orders.createdAt,
    }).from(orders).where((col: any) => col.customerEmail !== null);

    leads.push(...orderLeads.map((o: any) => ({
      id: `order_${o.id}`,
      name: o.customerName || 'N/A',
      email: o.customerEmail || '',
      phone: o.customerPhone || null,
      source: 'order' as const,
      sourceId: o.id,
      createdAt: o.createdAt,
    })));

    // 3. Extract leads from blog comments
    const commentLeads = await db.select({
      id: blogComments.id,
      authorName: blogComments.authorName,
      authorEmail: blogComments.authorEmail,
      createdAt: blogComments.createdAt,
    }).from(blogComments).where((col: any) => col.authorEmail !== null);

    leads.push(...commentLeads.map((c: any) => ({
      id: `comment_${c.id}`,
      name: c.authorName || 'N/A',
      email: c.authorEmail || '',
      phone: null,
      source: 'comment' as const,
      sourceId: c.id,
      createdAt: c.createdAt,
    })));

    // 4. Extract leads from blog comment replies
    const replyLeads = await db.select({
      id: blogCommentReplies.id,
      authorName: blogCommentReplies.authorName,
      authorEmail: blogCommentReplies.authorEmail,
      createdAt: blogCommentReplies.createdAt,
    }).from(blogCommentReplies).where((col: any) => col.authorEmail !== null);

    leads.push(...replyLeads.map((r: any) => ({
      id: `reply_${r.id}`,
      name: r.authorName || 'N/A',
      email: r.authorEmail || '',
      phone: null,
      source: 'comment' as const,
      sourceId: r.id,
      createdAt: r.createdAt,
    })));

    // 5. Extract leads from newsletter subscribers
    const newsletterLeads = await db.select({
      id: newsletterSubscribers.id,
      name: newsletterSubscribers.name,
      email: newsletterSubscribers.email,
      createdAt: newsletterSubscribers.createdAt,
    }).from(newsletterSubscribers).where((col: any) => col.isActive === 1);

    leads.push(...newsletterLeads.map((n: any) => ({
      id: `newsletter_${n.id}`,
      name: n.name || 'N/A',
      email: n.email || '',
      phone: null,
      source: 'newsletter' as const,
      sourceId: n.id,
      createdAt: n.createdAt,
    })));

    // 6. Extract leads from manualLeads table
    const manualLeadsData = await db.select({
      id: manualLeads.id,
      name: manualLeads.name,
      email: manualLeads.email,
      phone: manualLeads.phone,
      createdAt: manualLeads.createdAt,
    }).from(manualLeads).where((col: any) => col.email !== null);

    leads.push(...manualLeadsData.map((m: any) => ({
      id: `manual_${m.id}`,
      name: m.name || 'N/A',
      email: m.email || '',
      phone: m.phone || null,
      source: 'manual' as any,
      sourceId: m.id,
      createdAt: m.createdAt,
    })));

    // Remove duplicates by email (keep the most recent entry)
    const uniqueLeads = new Map<string, Lead>();
    leads.forEach(lead => {
      const existing = uniqueLeads.get(lead.email.toLowerCase());
      if (!existing || lead.createdAt > existing.createdAt) {
        uniqueLeads.set(lead.email.toLowerCase(), lead);
      }
    });

    // Sort by creation date (most recent first)
    return Array.from(uniqueLeads.values()).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch (error) {
    console.error("Error fetching leads:", error);
    return [];
  }
}

/**
 * Export leads to CSV format
 */
export function leadsToCSV(leads: Lead[]): string {
  const headers = ['Nome', 'Email', 'Telefone', 'Fonte', 'Data'];
  const rows = leads.map(lead => [
    `"${lead.name.replace(/"/g, '""')}"`,
    `"${lead.email.replace(/"/g, '""')}"`,
    lead.phone ? `"${lead.phone.replace(/"/g, '""')}"` : '""',
    lead.source,
    new Date(lead.createdAt).toLocaleDateString('pt-BR'),
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

/**
 * Export leads to plain text format
 */
export function leadsToText(leads: Lead[]): string {
  const lines = [
    '=== LISTA DE LEADS - MARKETING ===',
    `Total de leads: ${leads.length}`,
    `Gerado em: ${new Date().toLocaleString('pt-BR')}`,
    '',
    ...leads.map(lead => 
      `Nome: ${lead.name}\nEmail: ${lead.email}\nTelefone: ${lead.phone || 'N/A'}\nFonte: ${lead.source}\nData: ${new Date(lead.createdAt).toLocaleDateString('pt-BR')}\n`
    ),
  ];

  return lines.join('\n');
}

/**
 * Export leads to JSON format
 */
export function leadsToJSON(leads: Lead[]): string {
  return JSON.stringify(leads, null, 2);
}
