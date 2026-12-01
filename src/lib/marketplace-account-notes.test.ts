import { describe, expect, it } from "vitest";
import { conNota, parseNotasCuentas } from "./marketplace-account-notes";

describe("notas de cuentas de Marketplace", () => {
  it("lee el JSON y descarta lo que no es texto", () => {
    expect(parseNotasCuentas('{"40":"MDF 3","41":5,"42":""}')).toEqual({ "40": "MDF 3" });
    expect(parseNotasCuentas("no json")).toEqual({});
    expect(parseNotasCuentas(null)).toEqual({});
  });
  it("pone, cambia y borra (vacía)", () => {
    expect(conNota({}, "40", "  MDF   3 ")).toEqual({ "40": "MDF 3" });
    expect(conNota({ "40": "MDF 3" }, "40", "")).toEqual({});
    expect(conNota({}, "40", "x".repeat(31))).toBeNull();
    expect(conNota({}, " ", "MDF")).toBeNull();
  });
});
