import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readVaultSnapshot, vaultSnapshotPath } from "@/lib/vault-snapshot";

describe("vault snapshot", () => {
  beforeEach(() => {
    process.env.R2_PUBLIC_URL = "https://images.example.com/";
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.R2_PUBLIC_URL;
  });

  it("uses a stable object key", () => {
    expect(vaultSnapshotPath("mj-vault")).toBe("catalog/mj-vault.json");
  });

  it("reads rows from an hour-versioned, uncached URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => [{ id: "a" }] });
    vi.stubGlobal("fetch", fetchMock);
    expect(await readVaultSnapshot("mj-vault")).toEqual([{ id: "a" }]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/^https:\/\/images\.example\.com\/catalog\/mj-vault\.json\?v=\d+$/);
    expect(init).toEqual({ cache: "no-store" });
  });

  it("rejects missing, empty and malformed snapshots so callers fall back", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
    expect(await readVaultSnapshot("mj-vault")).toBeNull();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => [] }));
    expect(await readVaultSnapshot("mj-vault")).toBeNull();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) }));
    expect(await readVaultSnapshot("mj-vault")).toBeNull();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    expect(await readVaultSnapshot("mj-vault")).toBeNull();
  });

  it("does nothing without an R2 base url", async () => {
    delete process.env.R2_PUBLIC_URL;
    expect(await readVaultSnapshot("mj-vault")).toBeNull();
  });
});
