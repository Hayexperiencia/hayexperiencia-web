#!/usr/bin/env node
/**
 * cifras-cotizador.mjs — deja en `content/proyectos/` la disponibilidad y el «precio desde»
 * que tiene el cotizador en este momento.
 *
 * Por qué: la imagen del sitio se construye sin acceso a la base. Las páginas de proyecto
 * nacen con las cifras del archivo y solo al refrescarse (cada hora) toman las del cotizador.
 * Si el archivo ya trae las cifras del cotizador, esa primera hora no muestra números viejos.
 *
 * Solo lectura contra la base (una consulta dentro de BEGIN READ ONLY). No necesita Strapi.
 *
 * Uso (la cadena de conexión nunca se escribe en disco):
 *   source /root/assistant/scripts/hei_env.sh postgres
 *   npm run catalogo:cifras               # actualiza content/proyectos/*.json
 *   npm run catalogo:cifras -- --dry-run  # solo muestra lo que cambiaría
 *
 * `npm run catalogo:exportar` aplica lo mismo al final si encuentra DATABASE_URL.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "content");

/** Campos del proyecto que salen del cotizador y no de Strapi. */
export const DEL_COTIZADOR = ["availableUnits", "priceFrom"];

/** Misma consulta que `cifrasCotizador()` en src/lib/catalogo.ts: si cambia una, cambia la otra. */
const SQL = `
  SELECT p.slug,
         COUNT(u.id) FILTER (WHERE u.unit_status = 'disponible')::int AS disponibles,
         MIN(u.list_price) FILTER (WHERE u.unit_status = 'disponible' AND u.list_price > 0)::text AS precio_desde
  FROM hei_projects p
  LEFT JOIN hei_inventory_units u ON u.project_id = p.id AND u.is_active = true
  WHERE p.is_active = true
  GROUP BY p.slug
`;

/** Devuelve un Map slug → { disponibles, precioDesde }, o null si no hay DATABASE_URL. */
export async function leerCifrasCotizador() {
  if (!process.env.DATABASE_URL) return null;
  const { default: pg } = await import("pg");
  const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 });
  await cliente.connect();
  try {
    await cliente.query("BEGIN READ ONLY");
    const { rows } = await cliente.query(SQL);
    await cliente.query("ROLLBACK");
    const mapa = new Map();
    for (const r of rows) {
      mapa.set(r.slug, {
        disponibles: r.disponibles,
        precioDesde: r.precio_desde ? String(Math.round(Number(r.precio_desde))) : null,
      });
    }
    return mapa;
  } finally {
    await cliente.end();
  }
}

/** Igual que `aplicarCifrasCotizador()` del sitio: sin cifras o sin precio, queda lo que había. */
export function aplicarCifras(proyecto, cifras) {
  if (!cifras) return proyecto;
  return {
    ...proyecto,
    availableUnits: cifras.disponibles,
    priceFrom: cifras.precioDesde ?? proyecto.priceFrom ?? null,
  };
}

async function main() {
  const dry = process.argv.includes("--dry-run");
  const cifras = await leerCifrasCotizador();
  if (!cifras) throw new Error("falta DATABASE_URL (source /root/assistant/scripts/hei_env.sh postgres)");
  if (cifras.size === 0) throw new Error("el cotizador no devolvió proyectos activos; no se toca nada");

  const indice = JSON.parse(await readFile(path.join(RAIZ, "indice.json"), "utf8"));
  let cambiados = 0;
  for (const slug of indice.proyectos) {
    const archivo = path.join(RAIZ, "proyectos", `${slug}.json`);
    const antes = JSON.parse(await readFile(archivo, "utf8"));
    const c = cifras.get(slug);
    if (!c) {
      console.log(`[cifras] ${slug}: no está en el cotizador; queda ${antes.availableUnits} / ${antes.priceFrom}`);
      continue;
    }
    const despues = aplicarCifras(antes, c);
    const igual = DEL_COTIZADOR.every((k) => antes[k] === despues[k]);
    console.log(
      `[cifras] ${slug}: disponibles ${antes.availableUnits} → ${despues.availableUnits}; ` +
        `precio desde ${antes.priceFrom} → ${despues.priceFrom}${igual ? " (sin cambio)" : ""}`
    );
    if (igual) continue;
    cambiados++;
    if (!dry) await writeFile(archivo, JSON.stringify(despues, null, 2) + "\n", "utf8");
  }
  console.log(`[cifras] ${dry ? "(simulación) " : ""}proyectos con cambio: ${cambiados}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error("[cifras] falló:", err.message);
    process.exit(1);
  });
}
