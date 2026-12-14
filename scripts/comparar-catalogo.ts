/**
 * comparar-catalogo.ts — compara la capa `strapi` contra la capa `archivos`.
 *
 * Para TODAS las propiedades y proyectos (y el resto de lo que el sitio lee) pide lo
 * mismo a las dos capas y compara campo por campo. Solo lectura. Las únicas diferencias
 * aceptadas son los campos de EXCLUIDOS de scripts/exportar-catalogo.mjs y, en los
 * proyectos, las cifras que salen del cotizador (DEL_COTIZADOR) y los textos corregidos
 * a mano (TEXTOS_PROPIOS); cualquier otra hace fallar la comparación.
 *
 * Uso:
 *   source /root/assistant/scripts/hei_env.sh strapi
 *   npm run catalogo:comparar
 */
import { expect, test } from "vitest";
import { EXCLUIDOS, TEXTOS_PROPIOS } from "./exportar-catalogo.mjs";
import { DEL_COTIZADOR } from "./cifras-cotizador.mjs";

// strapi.ts lee estas variables al cargarse; se toman del entorno sin escribirlas en disco.
process.env.STRAPI_URL ??= process.env.STRAPI_BASE_URL;
process.env.STRAPI_API_TOKEN ??= process.env.STRAPI_API_TOKEN_CLAUDE;

type Dif = { donde: string; ruta: string; strapi: unknown; archivos: unknown };

function diferencias(a: unknown, b: unknown, ruta: string, salida: { ruta: string; a: unknown; b: unknown }[]) {
  if (Object.is(a, b)) return;
  const esObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) salida.push({ ruta: `${ruta}.length`, a: a.length, b: b.length });
    for (let i = 0; i < Math.max(a.length, b.length); i++) diferencias(a[i], b[i], `${ruta}[${i}]`, salida);
    return;
  }
  if (esObj(a) && esObj(b) && !Array.isArray(a) && !Array.isArray(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (!(k in a) || !(k in b)) salida.push({ ruta: ruta ? `${ruta}.${k}` : k, a: k in a ? a[k] : "(ausente)", b: k in b ? b[k] : "(ausente)" });
      else diferencias(a[k], b[k], ruta ? `${ruta}.${k}` : k, salida);
    }
    return;
  }
  salida.push({ ruta, a, b });
}

const excluidas = new Set<string>(EXCLUIDOS.propiedad);
/** Quita índices de lista y prefijos para reconocer un campo excluido de una propiedad. */
const esExcluida = (ruta: string) => excluidas.has(ruta.replace(/^(items)?\[\d+\]\.?/, ""));

test("capa strapi y capa archivos devuelven lo mismo", async () => {
  expect(process.env.STRAPI_API_TOKEN, "falta el token de Strapi en el entorno").toBeTruthy();
  const strapi = await import("../src/lib/strapi");
  const archivos = await import("../src/lib/catalogo-archivos");

  const inesperadas: Dif[] = [];
  const porExclusion: Record<string, number> = {};
  let comparaciones = 0;

  const propiasDeProyecto: string[] = [];
  const textosPropios = TEXTOS_PROPIOS.proyecto as Record<string, string[]>;

  /** En proyectos: cifras del cotizador y textos corregidos a mano son diferencias esperadas. */
  function compararProyecto(donde: string, s: unknown, a: unknown) {
    comparaciones++;
    const slug = (a as { slug?: string } | null)?.slug ?? "";
    const lista: { ruta: string; a: unknown; b: unknown }[] = [];
    diferencias(s, a, "", lista);
    for (const d of lista) {
      if (DEL_COTIZADOR.includes(d.ruta) || (textosPropios[slug] ?? []).includes(d.ruta)) {
        propiasDeProyecto.push(`${donde} · ${d.ruta}: strapi=${JSON.stringify(d.a)?.slice(0, 70)} archivos=${JSON.stringify(d.b)?.slice(0, 70)}`);
      } else {
        inesperadas.push({ donde, ruta: d.ruta, strapi: d.a, archivos: d.b });
      }
    }
  }

  function comparar(donde: string, s: unknown, a: unknown, propiedad = false) {
    comparaciones++;
    const lista: { ruta: string; a: unknown; b: unknown }[] = [];
    diferencias(s, a, "", lista);
    for (const d of lista) {
      if (propiedad && esExcluida(d.ruta) && d.b === "(ausente)") {
        const campo = d.ruta.replace(/^(items)?\[\d+\]\.?/, "");
        porExclusion[campo] = (porExclusion[campo] ?? 0) + 1;
      } else {
        inesperadas.push({ donde, ruta: d.ruta, strapi: d.a, archivos: d.b });
      }
    }
  }

  // --- Propiedades: una por una, todas las publicadas ---
  const todas: { wasiId: string; status?: string; type: string; address?: { city?: string | null } | null }[] = [];
  for (let page = 1; ; page++) {
    // El listado del sitio solo trae activo/reservado; para cubrir también las retiradas se recorre el índice.
    const { items } = await strapi.getStrapiProperties({ pageSize: 100, page });
    todas.push(...items);
    if (items.length < 100) break;
  }
  const indice = (await import("../content/indice.json")).default as {
    propiedades: { wasiId: string; status: string | null }[];
    proyectos: string[];
  };
  const wasiIds = indice.propiedades.map((p) => p.wasiId);
  expect(todas.every((p) => wasiIds.includes(p.wasiId)), "Strapi lista propiedades que no están en el índice").toBe(true);

  let fichas = 0;
  for (const id of wasiIds) {
    const [s, a] = await Promise.all([strapi.getPropertyByWasiId(id), archivos.getPropertyByWasiId(id)]);
    expect(s, `Strapi no devolvió la propiedad ${id}`).not.toBeNull();
    comparar(`propiedad ${id}`, s, a, true);
    fichas++;
  }
  comparar("propiedad inexistente", await strapi.getPropertyByWasiId("0"), await archivos.getPropertyByWasiId("0"));

  // --- Listados: combinaciones de filtros, orden y paginación ---
  const ciudades = [...new Set(todas.map((p) => p.address?.city).filter(Boolean))] as string[];
  const tipos = [...new Set(todas.map((p) => p.type))];
  const filtros: Parameters<typeof strapi.getStrapiProperties>[0][] = [
    {},
    { pageSize: 200 },
    { pageSize: 100 },
    { pageSize: 24, page: 2 },
    { pageSize: 24, page: 3 },
    { pageSize: 24, page: 9 },
    { pageSize: 6, transaction: "venta" },
    { transaction: "arriendo" },
    { transaction: "venta_o_arriendo" },
    { minPrice: 300_000_000, pageSize: 100 },
    { maxPrice: 300_000_000, pageSize: 100 },
    { minPrice: 200_000_000, maxPrice: 800_000_000, pageSize: 100 },
    { bedrooms: 3, pageSize: 100 },
    { city: "marinilla", type: "lote", transaction: "venta", pageSize: 100 },
    { city: "El peñol", pageSize: 100 },
    { city: "Ciudad Que No Existe" },
    ...ciudades.map((city) => ({ city, pageSize: 100 })),
    ...ciudades.map((city) => ({ city, transaction: "venta", pageSize: 8 })),
    ...tipos.map((type) => ({ type, pageSize: 100 })),
    ...tipos.map((type) => ({ type, city: "Marinilla", transaction: "venta", pageSize: 5 })),
  ];
  for (const f of filtros) {
    const [s, a] = await Promise.all([strapi.getStrapiProperties(f), archivos.getStrapiProperties(f)]);
    comparar(`listado ${JSON.stringify(f)}`, s, a, true);
  }

  // --- Proyectos ---
  const [ps, pa] = await Promise.all([strapi.getProjects(), archivos.getProjects()]);
  expect(pa?.map((p) => p.slug), "la lista de proyectos no coincide en orden o contenido").toEqual(ps?.map((p) => p.slug));
  for (const slug of indice.proyectos) {
    compararProyecto(`proyecto ${slug}`, await strapi.getProject(slug), await archivos.getProject(slug));
  }
  // La lista entrega los mismos objetos que la consulta por slug.
  for (const p of pa ?? []) expect(await archivos.getProject(p.slug)).toBe(p);
  comparar("proyecto inexistente", await strapi.getProject("no-existe"), await archivos.getProject("no-existe"));

  // --- Resto de lo que el sitio lee ---
  comparar("homepage", await strapi.getHomepage(), await archivos.getHomepage());
  comparar("navegación", await strapi.getNavigation(), await archivos.getNavigation());
  comparar("ajustes del sitio", await strapi.getSiteSettings(), await archivos.getSiteSettings());
  comparar("equipo", await strapi.getTeamMembers(), await archivos.getTeamMembers());
  comparar("zonas", await strapi.getZones(), await archivos.getZones());
  for (const slug of ["contacto", "nosotros", "no-existe"]) {
    comparar(`página ${slug}`, await strapi.getPage(slug), await archivos.getPage(slug));
  }

  console.log(
    [
      "",
      "=== Comparación strapi vs archivos ===",
      `propiedades comparadas una por una: ${fichas} (en listados vivos: ${todas.length})`,
      `proyectos comparados: ${indice.proyectos.length} (Strapi devolvió ${ps?.length ?? 0})`,
      `listados con filtros comparados: ${filtros.length}`,
      `comparaciones en total: ${comparaciones}`,
      `campos excluidos a propósito (ausentes en archivos): ${JSON.stringify(porExclusion)}`,
      `diferencias esperadas en proyectos (cotizador y textos corregidos): ${propiasDeProyecto.length}`,
      ...propiasDeProyecto.map((l) => `  · ${l}`),
      `DIFERENCIAS INESPERADAS: ${inesperadas.length}`,
      ...inesperadas.slice(0, 60).map((d) => `  - ${d.donde} · ${d.ruta}: strapi=${JSON.stringify(d.strapi)?.slice(0, 120)} archivos=${JSON.stringify(d.archivos)?.slice(0, 120)}`),
      "",
    ].join("\n")
  );

  expect(fichas).toBe(indice.propiedades.length);
  expect(inesperadas.length, "hay diferencias sin explicar").toBe(0);
});
