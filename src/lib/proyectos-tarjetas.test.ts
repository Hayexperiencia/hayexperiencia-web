import { describe, expect, it } from "vitest";
import { conCifrasDelCatalogo } from "./proyectos-tarjetas";
import { ajustarProyecto } from "../../scripts/exportar-catalogo.mjs";

const tarjetas = [
  { href: "/proyectos/aluna", highlights: ["9 lotes", "Desde 2.500 m2", "Desde $411M"] },
  { href: "/proyectos/remanso", highlights: ["60/66 unidades", "Oriente Antioqueño"] },
  { href: "/proyectos/el-faro", highlights: ["Península"] },
];

describe("tarjetas de /proyectos con cifras del catálogo", () => {
  it("pone la disponibilidad y el precio del catálogo en ALUNA y Remanso", () => {
    const r = conCifrasDelCatalogo(tarjetas, [
      { slug: "aluna", availableUnits: 11, totalUnits: 39, priceFrom: "443734432" },
      { slug: "remanso", availableUnits: 12, totalUnits: 66, priceFrom: "459908460" },
      { slug: "el-faro", availableUnits: 14, totalUnits: 18, priceFrom: "950000000" },
    ]);
    expect(r[0].highlights).toEqual(["11 lotes", "Desde 2.500 m2", "Desde $444M"]);
    expect(r[1].highlights).toEqual(["54/66 unidades", "Oriente Antioqueño"]);
    expect(r[2]).toBe(tarjetas[2]);
  });

  it("sin catálogo o sin datos deja los textos fijos", () => {
    expect(conCifrasDelCatalogo(tarjetas, null)).toBe(tarjetas);
    const r = conCifrasDelCatalogo(tarjetas, [
      { slug: "aluna", availableUnits: null, priceFrom: null },
      { slug: "remanso", availableUnits: 70, totalUnits: 66 },
    ]);
    expect(r[0]).toBe(tarjetas[0]);
    expect(r[1]).toBe(tarjetas[1]);
  });

  it("sin precio válido omite el «desde»", () => {
    const r = conCifrasDelCatalogo(tarjetas, [{ slug: "aluna", availableUnits: 3, priceFrom: null }]);
    expect(r[0].highlights).toEqual(["3 lotes", "Desde 2.500 m2"]);
  });
});

describe("exportación: ajuste de un proyecto", () => {
  const deStrapi = { slug: "remanso", availableUnits: 6, priceFrom: null, description: "60 vendidas", seo: { metaDescription: "60 de 66" } };
  const actual = { slug: "remanso", availableUnits: 12, priceFrom: "459908460", description: "54 vendidas", seo: { metaDescription: "54 de 66" } };

  it("con cotizador usa sus cifras y conserva los textos corregidos", () => {
    const r = ajustarProyecto(deStrapi, actual, new Map([["remanso", { disponibles: 10, precioDesde: "470000000" }]]));
    expect(r).toMatchObject({ availableUnits: 10, priceFrom: "470000000", description: "54 vendidas", seo: { metaDescription: "54 de 66" } });
    expect(deStrapi.availableUnits).toBe(6);
  });

  it("sin cotizador conserva las cifras del archivo, no las de Strapi", () => {
    expect(ajustarProyecto(deStrapi, actual, null)).toMatchObject({ availableUnits: 12, priceFrom: "459908460" });
  });

  it("proyecto nuevo o fuera del cotizador queda como viene de Strapi", () => {
    expect(ajustarProyecto(deStrapi, null, new Map())).toEqual(deStrapi);
  });
});
