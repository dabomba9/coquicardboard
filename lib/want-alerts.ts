// Which want-list cards deserve an email today, and what the email says. Pure, so the rules
// can be tested without a database or a mail provider.

export type WantRow = { card_id: string; name: string; slug: string; max_price_cents: number };
export type LogRow = { card_id: string; price_cents: number; sent_at: string };
export type AlertItem = { card_id: string; name: string; slug: string; target: number; current: number };

/** After this long a card that is still under target is worth a reminder. */
export const REALERT_DAYS = 30;
const DAY_MS = 86_400_000;

/**
 * Wants whose current raw price is at or under the target, minus ones we've already told this
 * user about at this price (or lower) in the last REALERT_DAYS. A new, lower price alerts again.
 * Cheapest first.
 */
export function dueAlerts(wants: WantRow[], prices: ReadonlyMap<string, number>, log: LogRow[], now: Date): AlertItem[] {
  const sent = new Map(log.map((l) => [l.card_id, l]));
  const out: AlertItem[] = [];
  for (const w of wants) {
    const current = prices.get(w.card_id);
    if (current == null || current <= 0 || current > w.max_price_cents) continue;
    const prev = sent.get(w.card_id);
    if (prev) {
      const ageDays = (now.getTime() - new Date(prev.sent_at).getTime()) / DAY_MS;
      if (current >= prev.price_cents && ageDays < REALERT_DAYS) continue;
    }
    out.push({ card_id: w.card_id, name: w.name, slug: w.slug, target: w.max_price_cents, current });
  }
  return out.sort((a, b) => a.current - b.current);
}

const usd = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type AlertEmail = { subject: string; html: string; text: string };

/** The digest for one user. `siteUrl` has no trailing slash. */
export function buildAlertEmail(items: AlertItem[], siteUrl: string, unsubscribeUrl: string): AlertEmail {
  const n = items.length;
  const subject = n === 1 ? `${items[0].name} is at your price (${usd(items[0].current)})` : `${n} cards on your want list hit your price`;
  const link = (i: AlertItem) => `${siteUrl}/cards/${i.slug}`;
  const text = [
    n === 1 ? "A card on your want list is at or under your target price:" : "Cards on your want list are at or under your target price:",
    "",
    ...items.map((i) => `- ${i.name}: ${usd(i.current)} (your max ${usd(i.target)})\n  ${link(i)}`),
    "",
    "Prices are recent eBay asking-price medians, not a guarantee of any one listing.",
    `Stop these emails: ${unsubscribeUrl}`,
  ].join("\n");
  const rows = items
    .map((i) => `<tr><td style="padding:8px 0"><a href="${esc(link(i))}" style="color:#2f7d32;font-weight:600">${esc(i.name)}</a><br><span style="color:#555">${usd(i.current)} now · your max ${usd(i.target)}</span></td></tr>`)
    .join("");
  const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;color:#1b1b1b;max-width:520px;margin:0 auto;padding:16px">
<h2 style="margin:0 0 12px">${n === 1 ? "A want-list card is at your price" : `${n} want-list cards hit your price`}</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
<p style="color:#666;font-size:13px;margin-top:20px">Prices are recent eBay asking-price medians, not a guarantee of any one listing.</p>
<p style="color:#666;font-size:12px"><a href="${esc(unsubscribeUrl)}" style="color:#666">Stop these emails</a> · Coqui Cardboard</p>
</body></html>`;
  return { subject, html, text };
}
