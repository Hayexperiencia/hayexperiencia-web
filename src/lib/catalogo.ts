import "server-only";
import * as strapi from "./strapi";
import * as archivos from "./catalogo-archivos";
import { getPool } from "./pg";
import type { Project, StrapiPropertyFilters } from "./strapi";

/**
 * Capa de datos del catálogo. Las páginas importan de aquí, no de `strapi.ts`.
 *
 *   CATALOGO_FUENTE=strapi    (por defecto) lee de Strapi, igual que antes.
 *   CATALOGO_FUENTE=archivos  lee de `content/`; Strapi no se consulta.
 *
 * Con `archivos`, la disponibilidad y el «precio desde» de los proyectos salen de la
 * base del cotizador (`hei_projects`, `hei_inventory_units`), en solo lectura. Si la
 * base no responde o el proyecto no está en el cotizador, queda el valor del archivo.
 * `CATALOGO_PROYECTOS_COTIZADOR=0` desactiva esa lectura.
 */

export type * from "./strapi";
export { strapiMediaUrl } from "./strapi";

export type FuenteCatalogo = "strapi" | "archivos";

export function fuenteCatalogo(): FuenteCatalogo {
  return process.env.CATALOGO_FUENTE === "archivos" ? "archivos" : "strapi";
}

const usaArchivos = () => fuenteCatalogo() === "archivos";

// ---------- Proyectos: disponibilidad y precio desde el cotizador ----------

export type CifrasCotizador = { disponibles: number; precioDesde: string | null };

/** Sustituye en el proyecto las cifras del archivo por las del cotizador. Sin cifras, lo deja igual. */
export function aplicarCifrasCotizador(project: Project, cifras: CifrasCotizador | undefined): Project {
  if (!cifras) return project;
  return {
    ...project,
    availableUnits: cifras.disponibles,
    priceFrom: cifras.precioDesde ?? project.priceFrom ?? null,
  };
}

async function cifrasCotizador(): Promise<Map<string, CifrasCotizador>> {
  const mapa = new Map<string, CifrasCotizador>();
  if (process.env.CATALOGO_PROYECTOS_COTIZADOR === "0" || !process.env.DATABASE_URL) return mapa;
  try {
    const pool = await getPool();
    const { rows } = await pool.query(`
      SELECT p.slug,
             COUNT(u.id) FILTER (WHERE u.unit_status = 'disponible')::int AS disponibles,
             MIN(u.list_price) FILTER (WHERE u.unit_status = 'disponible' AND u.list_price > 0)::text AS precio_desde
      FROM hei_projects p
      LEFT JOIN hei_inventory_units u ON u.project_id = p.id AND u.is_active = true
      WHERE p.is_active = true
      GROUP BY p.slug
    `);
    for (const r of rows as { slug: string; disponibles: number; precio_desde: string | null }[]) {
      mapa.set(r.slug, {
        disponibles: r.disponibles,
        // list_price es numeric: se entrega como entero en texto, igual que el campo de Strapi.
        precioDesde: r.precio_desde ? String(Math.round(Number(r.precio_desde))) : null,
      });
    }
  } catch (err) {
    console.error("[catalogo] no se pudo leer el cotizador; quedan las cifras del archivo:", (err as Error).message);
  }
  return mapa;
}

// ---------- Interfaz pública (misma que strapi.ts) ----------

export async function getProjects() {
  if (!usaArchivos()) return strapi.getProjects();
  const [proyectos, cifras] = await Promise.all([archivos.getProjects(), cifrasCotizador()]);
  return proyectos?.map((p) => aplicarCifrasCotizador(p, cifras.get(p.slug))) ?? null;
}

export async function getProject(slug: string) {
  if (!usaArchivos()) return strapi.getProject(slug);
  const proyecto = await archivos.getProject(slug);
  if (!proyecto) return null;
  return aplicarCifrasCotizador(proyecto, (await cifrasCotizador()).get(slug));
}

export async function getPropertyByWasiId(wasiId: string | number) {
  return usaArchivos() ? archivos.getPropertyByWasiId(wasiId) : strapi.getPropertyByWasiId(wasiId);
}

export async function getStrapiProperties(filters: StrapiPropertyFilters = {}) {
  return usaArchivos() ? archivos.getStrapiProperties(filters) : strapi.getStrapiProperties(filters);
}

export async function getHomepage() {
  return usaArchivos() ? archivos.getHomepage() : strapi.getHomepage();
}

export async function getNavigation() {
  return usaArchivos() ? archivos.getNavigation() : strapi.getNavigation();
}

export async function getSiteSettings() {
  return usaArchivos() ? archivos.getSiteSettings() : strapi.getSiteSettings();
}

export async function getPage(slug: string) {
  return usaArchivos() ? archivos.getPage(slug) : strapi.getPage(slug);
}

export async function getTeamMembers() {
  return usaArchivos() ? archivos.getTeamMembers() : strapi.getTeamMembers();
}

export async function getZones() {
  return usaArchivos() ? archivos.getZones() : strapi.getZones();
}
