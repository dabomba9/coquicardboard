// The one look for every email Coqui Cardboard sends: the site's night theme with the coquí.
// Tables and inline styles only, because mail apps ignore most CSS. Pure, so the sign-in
// templates for Supabase are built from it too (admin/build-auth-emails.ts).

export const EMAIL_SITE = "https://coquicardboard.com";

export const COLORS = { bg: "#0b1712", card: "#122418", border: "#2e5740", text: "#e9f1ea", muted: "#8ba596", accent: "#5fd35f", ink: "#04100a" };

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const SANS = "system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif";
const PIXEL = "'Courier New',Courier,monospace";

export const paragraph = (html: string) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:${COLORS.text}">${html}</p>`;
export const small = (html: string) => `<p style="margin:14px 0 0;font-size:13px;line-height:1.5;color:${COLORS.muted}">${html}</p>`;
export const subheading = (text: string) =>
  `<h2 style="margin:22px 0 8px;font-family:${PIXEL};font-size:13px;letter-spacing:2px;text-transform:uppercase;color:${COLORS.accent}">${escapeHtml(text)}</h2>`;

/** Label on the left, value on the right. Both are escaped. */
export const rowsTable = (rows: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows
    .map(([k, v]) => `<tr><td style="padding:7px 0;border-bottom:1px solid ${COLORS.border};font-size:14px;color:${COLORS.text};word-break:break-word">${escapeHtml(k)}</td><td style="padding:7px 0 7px 12px;border-bottom:1px solid ${COLORS.border};font-size:14px;color:${COLORS.accent};text-align:right;white-space:nowrap">${escapeHtml(v)}</td></tr>`)
    .join("")}</table>`;

export type EmailParts = {
  title: string;
  /** Already-safe HTML: escape anything a person typed before passing it in. */
  body: string;
  button?: { label: string; url: string };
  /** Already-safe HTML under the card, such as an unsubscribe link. */
  footer?: string;
};

export function emailLayout({ title, body, button, footer }: EmailParts): string {
  const action = button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 4px"><tr><td bgcolor="${COLORS.accent}" style="border-radius:6px;border-bottom:4px solid #2e8b2e"><a href="${escapeHtml(button.url)}" style="display:inline-block;padding:12px 22px;font-family:${PIXEL};font-size:15px;font-weight:bold;color:${COLORS.ink};text-decoration:none">&#9654; ${escapeHtml(button.label)}</a></td></tr></table>`
    : "";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:${COLORS.bg};font-family:${SANS}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${COLORS.bg}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="padding:0 4px 16px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:10px"><img src="${EMAIL_SITE}/apple-icon.png" width="40" height="40" alt="" style="display:block;border-radius:8px"></td>
<td style="font-family:${PIXEL};font-size:20px;font-weight:bold;color:${COLORS.text}"><span style="color:${COLORS.accent}">Coqui</span> Cardboard</td>
</tr></table>
</td></tr>
<tr><td bgcolor="${COLORS.card}" style="border:2px solid ${COLORS.border};border-radius:10px;padding:24px">
<h1 style="margin:0 0 14px;font-family:${PIXEL};font-size:21px;line-height:1.3;color:${COLORS.text}">${escapeHtml(title)}</h1>
${body}${action}
</td></tr>
<tr><td style="padding:16px 4px 0;font-size:12px;line-height:1.6;color:${COLORS.muted}">
${footer ? `${footer}<br>` : ""}Made in Puerto Rico &#127477;&#127479; &middot; <a href="${EMAIL_SITE}" style="color:${COLORS.muted}">coquicardboard.com</a>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}
