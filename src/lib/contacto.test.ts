import { describe, expect, it } from "vitest";
import { conNumeroVigente, HE_WHATSAPP } from "./contacto";

describe("número vigente de Hay Experiencia", () => {
  it("cambia el número retirado en textos, enlaces y objetos", () => {
    expect(conNumeroVigente("573022343659")).toBe(HE_WHATSAPP);
    expect(
      conNumeroVigente({ a: [{ url: "tel:+573022343659", label: "WhatsApp: 302 234 3659" }], n: 7, z: null }),
    ).toEqual({ a: [{ url: "tel:+573104414632", label: "WhatsApp: 310 441 4632" }], n: 7, z: null });
  });

  it("no toca otros números ni valores vacíos", () => {
    const o = { tel: "313 793 9382" };
    expect(conNumeroVigente(o)).toBe(o);
    expect(conNumeroVigente(null)).toBeNull();
    expect(conNumeroVigente(undefined)).toBeUndefined();
  });
});
