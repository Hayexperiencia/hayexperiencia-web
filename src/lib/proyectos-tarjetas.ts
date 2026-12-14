/**
 * Cifras de las tarjetas de /proyectos tomadas del catálogo.
 *
 * Con `CATALOGO_FUENTE=archivos`, la disponibilidad y el «precio desde» de ALUNA y Remanso
 * salen del catálogo (que los toma del cotizador), para que /proyectos diga lo mismo que la
 * ficha de cada proyecto. Si falta un dato, la tarjeta queda con su texto fijo.
 */
export type TarjetaProyecto = { href: string; highlights: string[] };

type CifrasProyecto = {
  slug: string;
  availableUnits?: number | null;
  totalUnits?: number | null;
  priceFrom?: string | null;
};

export function conCifrasDelCatalogo<T extends TarjetaProyecto>(tarjetas: T[], proyectos: CifrasProyecto[] | null): T[] {
  if (!proyectos) return tarjetas;
  const porSlug = new Map(proyectos.map((p) => [p.slug, p]));
  return tarjetas.map((t) => {
    const p = porSlug.get(t.href.split("/").pop() ?? "");
    if (!p || typeof p.availableUnits !== "number") return t;
    if (p.slug === "aluna") {
      const millones = Math.round(Number(p.priceFrom) / 1_000_000);
      return {
        ...t,
        highlights: [
          `${p.availableUnits} lotes`,
          "Desde 2.500 m2",
          ...(Number.isFinite(millones) && millones > 0 ? [`Desde $${millones}M`] : []),
        ],
      };
    }
    if (p.slug === "remanso" && typeof p.totalUnits === "number" && p.totalUnits >= p.availableUnits) {
      return { ...t, highlights: [`${p.totalUnits - p.availableUnits}/${p.totalUnits} unidades`, "Oriente Antioqueño"] };
    }
    return t;
  });
}
