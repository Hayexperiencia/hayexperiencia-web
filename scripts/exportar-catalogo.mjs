#!/usr/bin/env node
/**
 * exportar-catalogo.mjs — copia a archivos lo que el sitio lee hoy de Strapi.
 *
 * Solo lectura contra Strapi (únicamente peticiones GET). Escribe en `content/`:
 *   content/propiedades/<slug>.json   una por propiedad publicada (es-CO)
 *   content/proyectos/<slug>.json     una por proyecto
 *   content/zonas/<slug>.json, content/equipo/<slug>.json, content/paginas/<slug>.json
 *   content/sitio/{homepage,navegacion,ajustes}.json
 *   content/indice.json               conteos y orden original de cada colección
 *
 * Cada archivo conserva la forma exacta que devuelve Strapi con `populate=*`,
 * menos los campos de EXCLUIDOS (privados o internos que el sitio no muestra).
 *
 * Dos excepciones en los proyectos, para que el archivo diga lo mismo que el cotizador:
 *   - `availableUnits` y `priceFrom` se toman del cotizador si hay DATABASE_URL
 *     (ver scripts/cifras-cotizador.mjs); sin ella se conserva lo que ya tenía el archivo.
 *   - los textos de TEXTOS_PROPIOS se corrigieron a mano en `content/` y no se pisan.
 *
 * Uso (el token nunca se escribe en disco):
 *   source /root/assistant/scripts/hei_env.sh strapi
 *   node scripts/exportar-catalogo.mjs            # escribe content/
 *   node scripts/exportar-catalogo.mjs --dry-run  # solo cuenta, no escribe
 *
 * Variables: STRAPI_BASE_URL o STRAPI_URL; STRAPI_API_TOKEN_CLAUDE o STRAPI_API_TOKEN.
 */
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEL_COTIZADOR, aplicarCifras, leerCifrasCotizador } from "./cifras-cotizador.mjs";

const BASE = process.env.STRAPI_BASE_URL ?? process.env.STRAPI_URL ?? "https://studio.hayexperiencia.com";
const TOKEN = process.env.STRAPI_API_TOKEN_CLAUDE ?? process.env.STRAPI_API_TOKEN ?? "";
const LOCALE = "es-CO";
const DRY = process.argv.includes("--dry-run");
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "content");

/**
 * Campos que NO se exportan. El sitio no los muestra y son privados o de uso interno.
 * La comparación (scripts/comparar-catalogo.ts) usa esta misma lista para explicar
 * las únicas diferencias esperadas entre Strapi y los archivos.
 */
export const EXCLUIDOS = {
  propiedad: [
    "address.street", // dirección exacta del inmueble; el sitio solo muestra barrio y ciudad
    "assignedAgent", // relación con una persona del equipo (trae teléfono y correo)
    "enrichedData.argumentosVenta", // notas internas para el asesor
    "enrichedData.pricingAlert", // alerta interna de precio
    "enrichedData.comparablesPrivate", // fuentes privadas de comparables
    "enrichedData.engagement", // métricas internas
    "enrichedData.sourcesUsed", // nombres de tablas internas
    "enrichedData.lastFeedbackApplied", // bitácora interna del análisis de mercado
  ],
};

/**
 * Textos de proyecto que citan cifras del inventario y se corrigieron a mano en `content/`
 * para que digan lo mismo que el cotizador. La exportación conserva el texto del archivo;
 * la comparación los cuenta como diferencias esperadas frente a Strapi.
 */
export const TEXTOS_PROPIOS = {
  proyecto: {
    aluna: ["description"],
    remanso: ["description", "seo.metaDescription"],
  },
};

function leerRuta(obj, ruta) {
  let nodo = obj;
  for (const p of ruta.split(".")) {
    if (nodo === null || typeof nodo !== "object") return undefined;
    nodo = nodo[p];
  }
  return nodo;
}

function ponerRuta(obj, ruta, valor) {
  const partes = ruta.split(".");
  let nodo = obj;
  for (const p of partes.slice(0, -1)) {
    if (nodo === null || typeof nodo !== "object") return;
    nodo = nodo[p];
  }
  if (nodo !== null && typeof nodo === "object") nodo[partes.at(-1)] = valor;
}

async function proyectoActual(slug) {
  try {
    return JSON.parse(await readFile(path.join(RAIZ, "proyectos", `${slug}.json`), "utf8"));
  } catch {
    return null;
  }
}

/** Aplica al proyecto de Strapi los textos propios del archivo y las cifras del cotizador. */
export function ajustarProyecto(deStrapi, actual, cifras) {
  let p = structuredClone(deStrapi);
  if (actual) {
    for (const ruta of TEXTOS_PROPIOS.proyecto[p.slug] ?? []) {
      const valor = leerRuta(actual, ruta);
      if (typeof valor === "string" && valor.trim() !== "") ponerRuta(p, ruta, valor);
    }
    // Sin cotizador a la mano no se retrocede a las cifras de Strapi.
    if (!cifras) for (const k of DEL_COTIZADOR) if (k in actual) p[k] = actual[k];
  }
  if (cifras) p = aplicarCifras(p, cifras.get(p.slug));
  return p;
}

function quitar(obj, ruta) {
  const partes = ruta.split(".");
  let nodo = obj;
  for (const p of partes.slice(0, -1)) {
    if (nodo === null || typeof nodo !== "object") return;
    nodo = nodo[p];
  }
  if (nodo !== null && typeof nodo === "object") delete nodo[partes.at(-1)];
}

export function limpiarPropiedad(p) {
  const copia = structuredClone(p);
  for (const ruta of EXCLUIDOS.propiedad) quitar(copia, ruta);
  return copia;
}

async function get(ruta, params = {}) {
  const url = new URL(`/api/${ruta}`, BASE);
  url.searchParams.set("locale", LOCALE);
  url.searchParams.set("populate", "*");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url, { headers: TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {} });
  if (!res.ok) throw new Error(`Strapi respondió ${res.status} en ${url.pathname}`);
  return res.json();
}

/** Trae una colección completa, página por página, en el orden por defecto de Strapi. */
async function coleccion(ruta) {
  const todo = [];
  for (let page = 1; ; page++) {
    const json = await get(ruta, { "pagination[page]": page, "pagination[pageSize]": 100 });
    todo.push(...(json.data ?? []));
    const pag = json.meta?.pagination;
    if (!pag || page >= pag.pageCount) {
      if (pag && todo.length !== pag.total) {
        throw new Error(`${ruta}: llegaron ${todo.length} de ${pag.total}`);
      }
      return todo;
    }
  }
}

async function unico(ruta) {
  return (await get(ruta)).data ?? null;
}

const SLUG_VALIDO = /^[a-z0-9][a-z0-9-]*$/;

async function escribirCarpeta(carpeta, items) {
  const dir = path.join(RAIZ, carpeta);
  const vistos = new Set();
  for (const it of items) {
    if (!SLUG_VALIDO.test(it.slug ?? "")) throw new Error(`${carpeta}: slug inválido «${it.slug}»`);
    if (vistos.has(it.slug)) throw new Error(`${carpeta}: slug repetido «${it.slug}»`);
    vistos.add(it.slug);
  }
  if (DRY) return;
  await mkdir(dir, { recursive: true });
  // Lo que ya no existe en Strapi se retira de la carpeta para que el índice y los archivos coincidan.
  for (const f of await readdir(dir)) {
    if (f.endsWith(".json") && !vistos.has(f.slice(0, -5))) await rm(path.join(dir, f));
  }
  for (const it of items) await escribir(path.join(carpeta, `${it.slug}.json`), it);
}

async function escribir(rel, dato) {
  if (DRY) return;
  const destino = path.join(RAIZ, rel);
  await mkdir(path.dirname(destino), { recursive: true });
  await writeFile(destino, JSON.stringify(dato, null, 2) + "\n", "utf8");
}

async function main() {
  if (!TOKEN) console.warn("[exportar] sin token: solo se verán los tipos públicos");

  const [propiedades, proyectos, zonas, equipo, paginas, homepage, navegacion, ajustes] = await Promise.all([
    coleccion("properties"),
    coleccion("projects"),
    coleccion("zones"),
    coleccion("team-members"),
    coleccion("pages"),
    unico("homepage"),
    unico("navigation"),
    unico("site-setting"),
  ]);

  const propiedadesLimpias = propiedades.map(limpiarPropiedad);

  const cifras = await leerCifrasCotizador();
  if (!cifras) console.warn("[exportar] sin DATABASE_URL: la disponibilidad y el precio de los proyectos quedan como estaban en content/");
  const proyectosAjustados = [];
  for (const p of proyectos) proyectosAjustados.push(ajustarProyecto(p, await proyectoActual(p.slug), cifras));

  await escribirCarpeta("propiedades", propiedadesLimpias);
  await escribirCarpeta("proyectos", proyectosAjustados);
  await escribirCarpeta("zonas", zonas);
  await escribirCarpeta("equipo", equipo);
  await escribirCarpeta("paginas", paginas);
  await escribir("sitio/homepage.json", homepage);
  await escribir("sitio/navegacion.json", navegacion);
  await escribir("sitio/ajustes.json", ajustes);

  const porEstado = {};
  for (const p of propiedades) porEstado[p.status ?? "sin-estado"] = (porEstado[p.status ?? "sin-estado"] ?? 0) + 1;

  const indice = {
    nota: "Generado por scripts/exportar-catalogo.mjs. El orden de cada lista es el orden por defecto de Strapi.",
    locale: LOCALE,
    conteos: {
      propiedades: propiedades.length,
      propiedadesPorEstado: porEstado,
      proyectos: proyectos.length,
      zonas: zonas.length,
      equipo: equipo.length,
      paginas: paginas.length,
    },
    excluidos: EXCLUIDOS,
    proyectosDelCotizador: DEL_COTIZADOR,
    proyectosTextosPropios: TEXTOS_PROPIOS.proyecto,
    propiedades: propiedades.map((p) => ({ slug: p.slug, wasiId: p.wasiId, status: p.status ?? null })),
    proyectos: proyectos.map((p) => p.slug),
    zonas: zonas.map((z) => z.slug),
    equipo: equipo.map((m) => m.slug),
    paginas: paginas.map((p) => p.slug),
  };
  await escribir("indice.json", indice);

  console.log(`[exportar] ${DRY ? "(simulación) " : ""}propiedades=${propiedades.length} ${JSON.stringify(porEstado)}`);
  console.log(`[exportar] proyectos=${proyectos.length} zonas=${zonas.length} equipo=${equipo.length} paginas=${paginas.length}`);
  console.log(`[exportar] sitio: homepage=${homepage ? "sí" : "no"} navegacion=${navegacion ? "sí" : "no"} ajustes=${ajustes ? "sí" : "no"}`);
  for (const p of proyectosAjustados) {
    console.log(`[exportar] proyecto ${p.slug}: disponibles=${p.availableUnits} precioDesde=${p.priceFrom}${cifras?.has(p.slug) ? " (cotizador)" : ""}`);
  }
  if (!DRY) console.log(`[exportar] escrito en ${RAIZ}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error("[exportar] falló:", err.message);
    process.exit(1);
  });
}
