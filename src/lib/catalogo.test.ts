import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Project } from "./strapi";

const CONTENT = path.join(__dirname, "..", "..", "content");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("catálogo desde archivos", () => {
  it("lista solo propiedades activas o reservadas, ordenadas por lastSyncedAt descendente", async () => {
    vi.stubEnv("CATALOGO_DIR", CONTENT);
    const { getStrapiProperties } = await import("./catalogo-archivos");
    const { items, total } = await getStrapiProperties({ pageSize: 200 });
    expect(total).toBeGreaterThan(0);
    expect(items.length).toBe(Math.min(total, 100));
    expect(items.every((p) => p.status === "activo" || p.status === "reservado")).toBe(true);
    const fechas = items.map((p) => Date.parse(p.lastSyncedAt ?? ""));
    expect(fechas).toEqual([...fechas].sort((a, b) => b - a));
  });

  it("devuelve null para una propiedad o un proyecto que no existe", async () => {
    vi.stubEnv("CATALOGO_DIR", CONTENT);
    const a = await import("./catalogo-archivos");
    expect(await a.getPropertyByWasiId("0")).toBeNull();
    expect(await a.getProject("no-existe")).toBeNull();
    expect(await a.getPage("no-existe")).toBeNull();
  });

  it("no exporta campos privados ni internos", async () => {
    vi.stubEnv("CATALOGO_DIR", CONTENT);
    const { getStrapiProperties } = await import("./catalogo-archivos");
    const { items } = await getStrapiProperties({ pageSize: 100 });
    for (const p of items as Record<string, unknown>[]) {
      expect(p).not.toHaveProperty("assignedAgent");
      expect(p.address ?? {}).not.toHaveProperty("street");
      expect(p.enrichedData ?? {}).not.toHaveProperty("comparablesPrivate");
      expect(p.enrichedData ?? {}).not.toHaveProperty("argumentosVenta");
    }
  });

  it("falla con el nombre del archivo si una ficha pierde un campo obligatorio", async () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), "catalogo-"));
    try {
      cpSync(CONTENT, tmp, { recursive: true });
      const indice = JSON.parse(readFileSync(path.join(tmp, "indice.json"), "utf8"));
      const slug = indice.propiedades[0].slug as string;
      const archivo = path.join(tmp, "propiedades", `${slug}.json`);
      const ficha = JSON.parse(readFileSync(archivo, "utf8"));
      delete ficha.title;
      writeFileSync(archivo, JSON.stringify(ficha));
      vi.stubEnv("CATALOGO_DIR", tmp);
      const { getStrapiProperties } = await import("./catalogo-archivos");
      await expect(getStrapiProperties()).rejects.toThrow(new RegExp(`${slug}\\.json.*title`));
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe("conmutador CATALOGO_FUENTE", () => {
  it("usa strapi por defecto y archivos solo si se pide", async () => {
    const { fuenteCatalogo } = await import("./catalogo");
    vi.stubEnv("CATALOGO_FUENTE", "");
    expect(fuenteCatalogo()).toBe("strapi");
    vi.stubEnv("CATALOGO_FUENTE", "otra-cosa");
    expect(fuenteCatalogo()).toBe("strapi");
    vi.stubEnv("CATALOGO_FUENTE", "archivos");
    expect(fuenteCatalogo()).toBe("archivos");
  });

  it("con archivos y sin base de datos, el proyecto conserva las cifras del archivo", async () => {
    vi.stubEnv("CATALOGO_FUENTE", "archivos");
    vi.stubEnv("CATALOGO_DIR", CONTENT);
    vi.stubEnv("DATABASE_URL", "");
    const { getProject, getProjects } = await import("./catalogo");
    const aluna = await getProject("aluna");
    expect(aluna?.name).toBe("ALUNA Campestre");
    expect(typeof aluna?.availableUnits).toBe("number");
    expect((await getProjects())?.length).toBeGreaterThanOrEqual(4);
  });
});

describe("cifras del cotizador sobre un proyecto", () => {
  const base = { id: 1, documentId: "x", name: "P", slug: "p", totalUnits: 39, availableUnits: 9, priceFrom: "411000000" } as Project;

  it("reemplaza disponibilidad y precio desde", async () => {
    const { aplicarCifrasCotizador } = await import("./catalogo");
    const r = aplicarCifrasCotizador(base, { disponibles: 11, precioDesde: "420000000" });
    expect(r.availableUnits).toBe(11);
    expect(r.priceFrom).toBe("420000000");
    expect(r.totalUnits).toBe(39);
    expect(base.availableUnits).toBe(9);
  });

  it("sin unidades disponibles deja cero y conserva el precio del archivo", async () => {
    const { aplicarCifrasCotizador } = await import("./catalogo");
    const r = aplicarCifrasCotizador(base, { disponibles: 0, precioDesde: null });
    expect(r.availableUnits).toBe(0);
    expect(r.priceFrom).toBe("411000000");
  });

  it("si el proyecto no está en el cotizador no cambia nada", async () => {
    const { aplicarCifrasCotizador } = await import("./catalogo");
    expect(aplicarCifrasCotizador(base, undefined)).toBe(base);
  });
});
