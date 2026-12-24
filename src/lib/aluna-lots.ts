// Client-safe: tipo y helpers. SIN acceso a BD (lo usa el
// componente cliente LotSelector). La data en vivo la inyecta la página server
// (src/lib/aluna-inventory.ts -> getAlunaLots()).
export type Element = "LUZ" | "BOSQUE" | "AGUA" | "AIRE" | "—";
export type Lot = {
  code: string;
  element: Element;
  area: number;
  price: number;
  status: "disponible" | "vendido";
  num: string;
  images?: string[]; // foto del cotizador; solo se usa si el lote no tiene video
  video?: LotVideo;
};
// Toma de dron del lote con su lindero dibujado: `ficha` para la tarjeta, `grande` para la hoja.
export type LotVideo = { ficha: string; grande: string; poster: string };

// WhatsApp que atiende Hay Experiencia para ALUNA (Gabriel, 2026-12-24).
export const ALUNA_WHATSAPP = "573104414632";
export const ALUNA_WHATSAPP_LABEL = "310 441 4632";
export const alunaWa = (text: string) =>
  `https://wa.me/${ALUNA_WHATSAPP}?text=${encodeURIComponent(text)}`;

// Lotes que ofrece Hay Experiencia (Gabriel, 2026-12-24), con área y precio de
// alunacampestre.com/lotes ese día. Manda sobre el inventario del cotizador, que tiene
// estados y precios distintos. Al vender un lote o cambiar un precio, se edita AQUÍ.
export const ALUNA_OFERTA: Record<string, { element: Element; area: number; price: number }> = {
  "4":  { element: "LUZ", area: 2500, price: 524851921 },
  "14": { element: "LUZ", area: 2504.97, price: 525851591 },
  "15": { element: "AIRE", area: 2502.02, price: 525276001 },
  "16": { element: "LUZ", area: 2542.74, price: 534492598 },
  "19": { element: "BOSQUE", area: 2620.35, price: 443734432 },
  "20": { element: "BOSQUE", area: 2627.3, price: 506419046 },
  "21": { element: "BOSQUE", area: 2507.99, price: 526459036 },
  "29": { element: "BOSQUE", area: 2500.33, price: 524918298 },
  "30": { element: "AGUA", area: 2511.44, price: 485056890 },
  "39": { element: "AIRE", area: 2500, price: 670755168 },
};
// Sin confirmar: no se muestran ni como disponibles ni como vendidos.
export const ALUNA_SIN_PUBLICAR = ["7", "34", "36"];
const TOTAL_LOTES = 39;

// Arma los lotes de la página a partir de la oferta. `images` trae las fotos por número
// de lote (del cotizador); si no hay base de datos, la página sigue mostrando la oferta.
export function buildAlunaLots(images: Record<string, string[]> = {}): Lot[] {
  const lots: Lot[] = [];
  for (let n = 1; n <= TOTAL_LOTES; n++) {
    const num = String(n);
    if (ALUNA_SIN_PUBLICAR.includes(num)) continue;
    const oferta = ALUNA_OFERTA[num];
    lots.push({
      code: `Lote ${num}`,
      num,
      element: oferta?.element ?? "—",
      area: oferta?.area ?? 0,
      price: oferta?.price ?? 0,
      status: oferta ? "disponible" : "vendido",
      images: images[num] ?? [],
      video: LOTES_CON_VIDEO.includes(num) ? lotVideo(num) : undefined,
    });
  }
  return lots;
}

// Lotes con toma de dron propia (public/videos/aluna-lotes y public/images/aluna-lotes).
// Si se ofrece un lote que no está aquí, su ficha usa la foto del cotizador.
const LOTES_CON_VIDEO = ["4", "14", "15", "16", "19", "20", "21", "29", "30", "39"];
const lotVideo = (num: string): LotVideo => ({
  ficha: `/videos/aluna-lotes/lote-${num}-ficha.mp4`,
  grande: `/videos/aluna-lotes/lote-${num}.mp4`,
  poster: `/images/aluna-lotes/lote-${num}.jpg`,
});

export const cop = (n: number) => (n > 0 ? "$" + n.toLocaleString("es-CO") : "—");

export const elementLabel: Record<Element, string> = {
  LUZ: "Luz", BOSQUE: "Bosque", AGUA: "Agua", AIRE: "Aire", "—": "—",
};

// Imagen de respaldo si un lote no tiene ni toma propia ni foto.
export const LOTE_SIN_FOTO = "/images/aluna-hero-poster.jpg";

export const elementLine: Record<Element, string> = {
  LUZ: "Energía y sol", BOSQUE: "Árboles nativos", AGUA: "Cerca de la quebrada", AIRE: "Brisa y vistas", "—": "",
};

export const areaM2 = (n: number) => `${n.toLocaleString("es-CO")} m²`;
