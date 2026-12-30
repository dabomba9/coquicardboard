// Writes the sign-in email templates from the shared design. Paste each file into
// Supabase → Authentication → Emails → Templates.
//   npx tsx admin/build-auth-emails.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { emailLayout, paragraph, small } from "../lib/email-layout";

// Supabase fills this in; it is a template tag, not a real address.
const LINK = "{{ .ConfirmationURL }}";

const template = (title: string, intro: string, label: string) =>
  emailLayout({
    title,
    body: paragraph(intro),
    button: { label, url: LINK },
    footer: "If you didn't ask for this, you can ignore it. Nothing happens unless you click.",
  }).replace("</td></tr>\n<tr><td style=\"padding:16px", `${small(`Button not working? Copy this into your browser:<br><a href="${LINK}" style="color:#8ba596;word-break:break-all">${LINK}</a>`)}\n</td></tr>\n<tr><td style="padding:16px`);

mkdirSync("supabase/templates", { recursive: true });
writeFileSync("supabase/templates/magic-link.html", template("Press start", "Here's your sign-in link. It works once and expires in an hour.", "Sign in"));
writeFileSync("supabase/templates/confirm-signup.html", template("New game", "Welcome, collector. Confirm your email to start tracking your cards.", "Confirm my email"));
console.log("Wrote supabase/templates/magic-link.html and confirm-signup.html");
