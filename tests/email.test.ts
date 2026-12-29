import { afterEach, describe, expect, it, vi } from "vitest";
import { emailConfigured, sendEmail } from "@/lib/email";

const msg = { to: "a@example.test", subject: "s", html: "<p>h</p>", text: "t", unsubscribeUrl: "https://x.test/u" };

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("email", () => {
  it("is unconfigured without both settings, and refuses to send", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("ALERTS_FROM", "");
    expect(emailConfigured()).toBe(false);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await sendEmail(msg)).toEqual({ ok: false, error: "email not configured" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("posts to Resend with the key, sender, and List-Unsubscribe header", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("ALERTS_FROM", "Coqui <alerts@x.test>");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal("fetch", fetchMock);
    expect(await sendEmail(msg)).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers.Authorization).toBe("Bearer re_test");
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({ from: "Coqui <alerts@x.test>", to: ["a@example.test"], subject: "s", headers: { "List-Unsubscribe": "<https://x.test/u>" } });
  });
  it("reports provider and network failures instead of throwing", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("ALERTS_FROM", "a@x.test");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 422 }));
    expect(await sendEmail(msg)).toEqual({ ok: false, error: "resend 422" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("boom")));
    expect(await sendEmail(msg)).toEqual({ ok: false, error: "boom" });
  });
});
