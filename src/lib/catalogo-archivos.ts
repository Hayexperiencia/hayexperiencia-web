import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import type {
  Homepage,
  Navigation,
  Page,
  Project,
  SiteSettings,
  StrapiProperty,
  StrapiPropertyFilters,
  TeamMember,
  Zone,
} from "./strapi";

/**
 * Catálogo leído de archivos (`content/`), con las mismas firmas que `strapi.ts`.
 *
 * Los archivos los genera `scripts/exportar-catalogo.mjs` y luego los edita un agente.
 * Se cargan una sola vez por proceso: un cambio se ve al publicar el sitio de nuevo.
 * Si un archivo está mal formado la carga falla con el nombre del archivo, y con ella
 * el build: una ficha rota no llega a publicarse.
 */

const MAX_PAGE_SIZE = 100; // mismo tope que aplica Strapi
const ESTADOS_VIVOS = ["activo", "reservado"];

type Indice = {
  propiedades: { slug: string; wasiId: string; status: string | null }[];
  proyectos: string[];
  zonas: string[];
  equipo: string[];
  paginas: string[];
};

type Catalogo = {
  propiedades: StrapiProperty[];
  proyectos: Project[];
  zonas: Zone[];
  equipo: TeamMember[];
  paginas: Page[];
  homepage: Homepage | null;
  navegacion: Navigation | null;
  ajustes: SiteSettings | null;
};

function raiz(): string {
  return process.env.CATALOGO_DIR ?? path.join(process.cwd(), "content");
}

function leer<T>(rel: string): T {
  const archivo = path.join(raiz(), rel);
  try {
    return JSON.parse(readFileSync(archivo, "utf8")) as T;
  } catch (err) {
    throw new Error(`[catalogo] no se pudo leer ${archivo}: ${(err as Error).message}`);
  }
}

function exigir(rel: string, dato: unknown, campos: string[]): void {
  const obj = dato as Record<string, unknown> | null;
  for (const c of campos) {
    const v = obj?.[c];
    if (typeof v !== "string" || v.trim() === "") {
      throw new Error(`[catalogo] ${rel}: falta el campo obligatorio «${c}»`);
    }
  }
}

function leerCarpeta<T extends { slug: string }>(carpeta: string, slugs: string[], campos: string[]): T[] {
  return slugs.map((slug) => {
    const rel = `${carpeta}/${slug}.json`;
    const dato = leer<T>(rel);
    exigir(rel, dato, ["slug", ...campos]);
    if (dato.slug !== slug) throw new Error(`[catalogo] ${rel}: el slug interno «${dato.slug}» no coincide con el nombre del archivo`);
    return dato;
  });
}

let cache: Catalogo | null = null;
let cacheRaiz: string | null = null;

function cargar(): Catalogo {
  if (cache && cacheRaiz === raiz()) return cache;
  const indice = leer<Indice>("indice.json");
  const propiedades = leerCarpeta<StrapiProperty>(
    "propiedades",
    indice.propiedades.map((p) => p.slug),
    ["wasiId", "title", "type", "transaction", "status"]
  );
  const wasiIds = new Set<string>();
  for (const p of propiedades) {
    if (wasiIds.has(p.wasiId)) throw new Error(`[catalogo] wasiId repetido: ${p.wasiId}`);
    wasiIds.add(p.wasiId);
  }
  cache = {
    propiedades,
    proyectos: leerCarpeta<Project>("proyectos", indice.proyectos, ["name"]),
    zonas: leerCarpeta<Zone>("zonas", indice.zonas, ["name"]),
    equipo: leerCarpeta<TeamMember & { slug: string }>("equipo", indice.equipo, ["name"]),
    paginas: leerCarpeta<Page>("paginas", indice.paginas, ["title"]),
    homepage: leer<Homepage | null>("sitio/homepage.json"),
    navegacion: leer<Navigation | null>("sitio/navegacion.json"),
    ajustes: leer<SiteSettings | null>("sitio/ajustes.json"),
  };
  cacheRaiz = raiz();
  return cache;
}

function precio(p: StrapiProperty): number | null {
  const v = p.financial?.price;
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export async function getPropertyByWasiId(wasiId: string | number): Promise<StrapiProperty | null> {
  const id = String(wasiId);
  return cargar().propiedades.find((p) => p.wasiId === id) ?? null;
}

/** Mismos filtros, orden y paginación que la consulta a Strapi, resueltos en memoria. */
export async function getStrapiProperties(
  filters: StrapiPropertyFilters = {}
): Promise<{ items: StrapiProperty[]; total: number }> {
  const ciudad = filters.city?.toLowerCase();
  const filtradas = cargar().propiedades.filter((p) => {
    if (!ESTADOS_VIVOS.includes(p.status ?? "")) return false;
    if (ciudad && (p.address?.city ?? "").toLowerCase() !== ciudad) return false;
    if (filters.type && p.type !== filters.type) return false;
    if (filters.transaction && p.transaction !== filters.transaction) return false;
    if (filters.minPrice || filters.maxPrice) {
      const n = precio(p);
      if (n === null) return false;
      if (filters.minPrice && n < filters.minPrice) return false;
      if (filters.maxPrice && n > filters.maxPrice) return false;
    }
    if (filters.bedrooms) {
      const r = p.specs?.rooms;
      if (r === null || r === undefined || r < filters.bedrooms) return false;
    }
    return true;
  });

  // lastSyncedAt descendente; sin fecha al final; los empates conservan el orden del índice.
  const ordenadas = filtradas
    .map((p, i) => ({ p, i, t: p.lastSyncedAt ? Date.parse(p.lastSyncedAt) : NaN }))
    .sort((a, b) => {
      const an = Number.isNaN(a.t);
      const bn = Number.isNaN(b.t);
      if (an !== bn) return an ? 1 : -1;
      if (!an && a.t !== b.t) return b.t - a.t;
      return a.i - b.i;
    })
    .map((x) => x.p);

  const pageSize = Math.min(Math.max(1, Math.floor(filters.pageSize ?? 24)), MAX_PAGE_SIZE);
  const page = Math.max(1, Math.floor(filters.page ?? 1));
  const inicio = (page - 1) * pageSize;
  return { items: ordenadas.slice(inicio, inicio + pageSize), total: ordenadas.length };
}

export async function getHomepage(): Promise<Homepage | null> {
  return cargar().homepage;
}

export async function getNavigation(): Promise<Navigation | null> {
  return cargar().navegacion;
}

export async function getSiteSettings(): Promise<SiteSettings | null> {
  return cargar().ajustes;
}

export async function getProjects(): Promise<Project[] | null> {
  return cargar().proyectos;
}

export async function getProject(slug: string): Promise<Project | null> {
  return cargar().proyectos.find((p) => p.slug === slug) ?? null;
}

export async function getPage(slug: string): Promise<Page | null> {
  return cargar().paginas.find((p) => p.slug === slug) ?? null;
}

export async function getTeamMembers(): Promise<TeamMember[] | null> {
  return cargar().equipo;
}

export async function getZones(): Promise<Zone[] | null> {
  return cargar().zonas;
}
