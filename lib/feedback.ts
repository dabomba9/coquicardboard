// Pure helpers for the feedback form, so the rules can be tested.

export const FEEDBACK_COOKIE = "cc_fb";
export const MAX_MESSAGE = 2000;
/** Per account, per day. */
export const DAILY_LIMIT = 10;
/** Comments waiting on a sign-in, per hour, across the site. Stops a flood of sign-in emails. */
export const PENDING_HOURLY_LIMIT = 30;

export function cleanMessage(raw: unknown): { ok: true; message: string } | { ok: false; error: string } {
  const message = typeof raw === "string" ? raw.trim() : "";
  if (!message) return { ok: false, error: "Write your comment first." };
  if (message.length > MAX_MESSAGE) return { ok: false, error: `Keep it under ${MAX_MESSAGE} characters.` };
  return { ok: true, message };
}

/** The page someone was on. Only a path on this site is kept. */
export function cleanPage(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw.split(/[?#]/)[0].slice(0, 200) || null;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function buildFeedbackEmail(f: { message: string; page: string | null; from: string }, site: string) {
  const where = f.page ? `${site}${f.page}` : "(not given)";
  return {
    subject: `Feedback from ${f.from}`.replace(/[\r\n]+/g, " "),
    text: `From: ${f.from}\nPage: ${where}\n\n${f.message}\n\nAll feedback: ${site}/admin/feedback`,
    html: `<p><b>From:</b> ${esc(f.from)}<br><b>Page:</b> ${esc(where)}</p><p style="white-space:pre-wrap">${esc(f.message)}</p><p><a href="${esc(site)}/admin/feedback">All feedback</a></p>`,
  };
}
