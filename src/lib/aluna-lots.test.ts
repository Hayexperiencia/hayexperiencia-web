import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { ALUNA_SIN_PUBLICAR, alunaWa, buildAlunaLots } from "./aluna-lots";
import { PLANO_LOTES } from "./aluna-plano";

describe("lotes de la página de ALUNA", () => {
  const lots = buildAlunaLots({ "4": ["https://x/4.jpg"] });
  const nums = (s: string) => lots.filter((l) => l.status === s).map((l) => l.code.replace("Lote ", ""));

  it("ofrece los diez lotes aprobados, con precio y área", () => {
    expect(nums("disponible")).toEqual(["4", "14", "15", "16", "19", "20", "21", "29", "30", "39"]);
    for (const l of lots.filter((x) => x.status === "disponible")) {
      expect(l.price).toBeGreaterThan(400_000_000);
      expect(l.area).toBeGreaterThanOrEqual(2500);
      expect(PLANO_LOTES[l.num]).toBeDefined();
    }
  });

  it("no muestra los lotes sin confirmar, ni como vendidos", () => {
    const todos = lots.map((l) => l.code);
    for (const n of ALUNA_SIN_PUBLICAR) expect(todos).not.toContain(`Lote ${n}`);
    expect(nums("vendido")).toHaveLength(26);
  });

  it("usa las fotos del cotizador cuando existen", () => {
    expect(lots.find((l) => l.code === "Lote 4")?.images).toEqual(["https://x/4.jpg"]);
    expect(lots.find((l) => l.code === "Lote 14")?.images).toEqual([]);
  });

  it("cada lote en oferta tiene su video y su foto publicados", () => {
    for (const l of lots.filter((x) => x.status === "disponible")) {
      for (const f of Object.values(l.video!)) expect(existsSync(`public${f}`), f).toBe(true);
    }
  });

  it("escribe al WhatsApp de Hay Experiencia", () => {
    expect(alunaWa("Hola, ¿qué tal?")).toBe("https://wa.me/573104414632?text=Hola%2C%20%C2%BFqu%C3%A9%20tal%3F");
  });
});
