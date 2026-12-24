import "server-only";
import { getPool } from "@/lib/pg";
import { buildAlunaLots, type Lot } from "@/lib/aluna-lots";

const M = "https://hayexperiencia.com";

function toAbs(url: string): string {
  if (url.startsWith("http")) return url;
  return M + (url.startsWith("/") ? "" : "/") + url;
}

// Qué lotes se ofrecen, su área y su precio salen de ALUNA_OFERTA (aluna-lots.ts).
// Del cotizador (hei_inventory_units) solo se toman las fotos.
export async function getAlunaLots(): Promise<Lot[]> {
  try {
    const p = await getPool();
    const client = await p.connect();
    try {
      const { rows } = await client.query(`
        SELECT u.unit_code, COALESCE(u.image_url, ti.image_url, p.cover_image_url) AS image_url
        FROM hei_inventory_units u
        JOIN hei_projects p ON p.id = u.project_id
        LEFT JOIN hei_unit_type_images ti
               ON ti.project_id = u.project_id
              AND ti.unit_type = u.unit_type
              AND ti.sort_order = 0
        WHERE p.slug = 'aluna' AND u.is_active = true
      `);
      const images: Record<string, string[]> = {};
      for (const r of rows) {
        const num = String(r.unit_code).replace(/\D/g, "");
        if (r.image_url) images[num] = [toAbs(r.image_url)];
      }
      return buildAlunaLots(images);
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("getAlunaLots error:", e);
    return buildAlunaLots();
  }
}
