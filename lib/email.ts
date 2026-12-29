// Sends one email through Resend's HTTP API. Needs RESEND_API_KEY and ALERTS_FROM (an address on
// a domain verified in Resend). With either missing, emailConfigured() is false and callers do a
// dry run instead of sending.

export const emailConfigured = () => !!process.env.RESEND_API_KEY && !!process.env.ALERTS_FROM;

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** One-click unsubscribe URL, sent as a List-Unsubscribe header. */
  unsubscribeUrl?: string;
};

export async function sendEmail(m: OutgoingEmail): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!emailConfigured()) return { ok: false, error: "email not configured" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.ALERTS_FROM,
        to: [m.to],
        subject: m.subject,
        html: m.html,
        text: m.text,
        ...(m.unsubscribeUrl ? { headers: { "List-Unsubscribe": `<${m.unsubscribeUrl}>` } } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return { ok: false, error: `resend ${res.status}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "send failed" };
  }
}
