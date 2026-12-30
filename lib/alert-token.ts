// Signed unsubscribe links: /api/alerts/unsubscribe?u=<user id>&t=<token>. The token is an
// HMAC of the user id, so a link can't be forged for someone else, and needs no database row.
import { createHmac, timingSafeEqual } from "node:crypto";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUserId = (s: string | null | undefined): s is string => !!s && UUID.test(s);

export function signUnsubscribe(userId: string, secret: string): string {
  return createHmac("sha256", secret).update(`alerts-unsub:${userId}`).digest("base64url");
}

export function verifyUnsubscribe(userId: string, token: string | null | undefined, secret: string): boolean {
  if (!secret || !isUserId(userId) || !token) return false;
  const a = Buffer.from(signUnsubscribe(userId, secret));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

// The same scheme for the newsletter list, keyed by the signup row. A different prefix, so
// an alerts token can't be used here or the other way round.
export function signNewsletterUnsubscribe(signupId: string, secret: string): string {
  return createHmac("sha256", secret).update(`news-unsub:${signupId}`).digest("base64url");
}

export function verifyNewsletterUnsubscribe(signupId: string, token: string | null | undefined, secret: string): boolean {
  if (!secret || !isUserId(signupId) || !token) return false;
  const a = Buffer.from(signNewsletterUnsubscribe(signupId, secret));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Put this in every newsletter: in the footer and as sendEmail's unsubscribeUrl. */
export function newsletterUnsubscribeUrl(site: string, signupId: string, secret: string): string {
  return `${site}/api/newsletter/unsubscribe?u=${signupId}&t=${signNewsletterUnsubscribe(signupId, secret)}`;
}
