/**
 * One-time: authorize the admin analytics page to read Google Analytics as YOU.
 *
 *   npx tsx admin/ga-authorize.ts [path/to/oauth-client.json]
 *
 * Opens Google's consent screen (read-only Analytics scope), catches the redirect on a
 * loopback port, and writes GA_OAUTH_CLIENT_ID / GA_OAUTH_CLIENT_SECRET /
 * GA_OAUTH_REFRESH_TOKEN into .env.local. Nothing is printed. Copy the same three
 * values into Vercel for production.
 */
import { createServer } from "node:http";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { execFile } from "node:child_process";

const clientFile = process.argv[2] ?? `${homedir()}/.coqui-secrets/ga-oauth-client.json`;
const raw = JSON.parse(readFileSync(clientFile, "utf8")) as { installed: { client_id: string; client_secret: string } };
const { client_id, client_secret } = raw.installed;

const server = createServer();
server.listen(0, "127.0.0.1", () => {
  const port = (server.address() as { port: number }).port;
  const redirect = `http://127.0.0.1:${port}`;
  const url = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id, redirect_uri: redirect, response_type: "code",
    scope: "https://www.googleapis.com/auth/analytics.readonly https://www.googleapis.com/auth/webmasters.readonly",
    access_type: "offline", prompt: "consent",
  });
  // NO_OPEN=1 prints the address instead, to open in a particular browser.
  if (process.env.NO_OPEN) console.log(url);
  else {
    console.log("Opening Google's consent screen in your browser…");
    execFile("open", [url]);
  }

  server.on("request", async (req, res) => {
    const code = new URL(req.url ?? "/", redirect).searchParams.get("code");
    if (!code) { res.end("Waiting for authorization…"); return; }
    const tok = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id, client_secret, redirect_uri: redirect, grant_type: "authorization_code" }),
    }).then((r) => r.json()) as { refresh_token?: string; error?: string };
    if (!tok.refresh_token) { res.end("No refresh token returned: " + (tok.error ?? "unknown")); console.error("Failed:", tok.error); process.exit(1); }

    let env = existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "";
    env = env.replace(/^GA_OAUTH_(CLIENT_ID|CLIENT_SECRET|REFRESH_TOKEN)=.*\n?/gm, "");
    if (env && !env.endsWith("\n")) env += "\n";
    env += `GA_OAUTH_CLIENT_ID=${client_id}\nGA_OAUTH_CLIENT_SECRET=${client_secret}\nGA_OAUTH_REFRESH_TOKEN=${tok.refresh_token}\n`;
    writeFileSync(".env.local", env);
    res.end("Done. You can close this tab and return to the terminal.");
    console.log("Saved GA_OAUTH_* to .env.local");
    server.close(); process.exit(0);
  });
});
