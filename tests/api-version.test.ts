import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/version/route";

describe("GET /api/version", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("devuelve el commit de APP_VERSION", async () => {
    vi.stubEnv("APP_VERSION", "abc123def456");
    const res = GET();
    expect(await res.json()).toEqual({ version: "abc123def456" });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("devuelve 'desconocida' si falta APP_VERSION", async () => {
    vi.stubEnv("APP_VERSION", "");
    expect(await GET().json()).toEqual({ version: "desconocida" });
  });
});
