// Client-safe: tipo, helpers y coordenadas del mapa. SIN acceso a BD (lo usa el
// componente cliente LotSelector). La data en vivo la inyecta la página server
// (src/lib/aluna-inventory.ts -> getAlunaLots()).
export type Element = "LUZ" | "BOSQUE" | "AGUA" | "AIRE" | "—";
export type Lot = {
  code: string;
  element: Element;
  area: number;
  price: number;
  status: "disponible" | "vendido";
  images?: string[]; // galería (sirve desde /media o Drive)
  video?: string;    // recorrido aéreo (YouTube URL/ID o .mp4)
  mapX?: number;
  mapY?: number;
};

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
    const media = LOT_MEDIA[num] || {};
    lots.push({
      code: `Lote ${num}`,
      element: oferta?.element ?? "—",
      area: oferta?.area ?? 0,
      price: oferta?.price ?? 0,
      status: oferta ? "disponible" : "vendido",
      images: media.images?.length ? media.images : images[num] ?? [],
      video: media.video,
      ...(LOT_COORDS[num] || {}),
    });
  }
  return lots;
}

// Galería + recorrido aéreo POR LOTE. Se llena cuando Yesica entrega el material
// (2026-07-23): images = URLs de fotos (varias = carrusel); video = YouTube o .mp4.
// Si un lote NO está aquí, cae a la foto única del cotizador (1 imagen, sin recorrido).
// Ej: "16": { images: ["https://hayexperiencia.com/media/aluna/16/a.jpg", ".../b.jpg"], video: "https://youtu.be/XXXXXXXXXXX" },
export const LOT_MEDIA: Record<string, { images?: string[]; video?: string }> = {
};

export const cop = (n: number) => (n > 0 ? "$" + n.toLocaleString("es-CO") : "—");

export const elementLabel: Record<Element, string> = {
  LUZ: "Luz", BOSQUE: "Bosque", AGUA: "Agua", AIRE: "Aire", "—": "—",
};

// Posición del centro de cada lote sobre el plano ambientado (public/images/aluna-plano.jpg),
// en % del ancho/alto. Leído del plano oficial (LOTE 40/43/44 = protección ambiental, no vendibles).
export const LOT_COORDS: Record<string, { mapX: number; mapY: number }> = {
  "1":  { mapX: 27.0, mapY: 20.2 },
  "2":  { mapX: 19.0, mapY: 15.0 },
  "3":  { mapX: 14.5, mapY: 22.0 },
  "4":  { mapX: 14.5, mapY: 34.5 },
  "5":  { mapX: 14.5, mapY: 45.0 },
  "6":  { mapX: 14.5, mapY: 55.0 },
  "7":  { mapX: 21.0, mapY: 59.0 },
  "8":  { mapX: 28.0, mapY: 60.0 },
  "9":  { mapX: 38.0, mapY: 57.0 },
  "10": { mapX: 26.0, mapY: 47.0 },
  "11": { mapX: 26.0, mapY: 39.0 },
  "12": { mapX: 25.0, mapY: 30.5 },
  "13": { mapX: 35.5, mapY: 32.0 },
  "14": { mapX: 36.0, mapY: 45.0 },
  "15": { mapX: 44.0, mapY: 37.0 },
  "16": { mapX: 44.0, mapY: 48.0 },
  "17": { mapX: 48.0, mapY: 63.0 },
  "18": { mapX: 54.0, mapY: 60.5 },
  "19": { mapX: 60.5, mapY: 62.0 },
  "20": { mapX: 66.5, mapY: 60.0 },
  "21": { mapX: 69.0, mapY: 47.5 },
  "22": { mapX: 57.5, mapY: 47.0 },
  "23": { mapX: 56.5, mapY: 37.5 },
  "24": { mapX: 53.0, mapY: 29.5 },
  "25": { mapX: 69.5, mapY: 38.5 },
  "26": { mapX: 74.5, mapY: 31.0 },
  "27": { mapX: 79.0, mapY: 39.0 },
  "28": { mapX: 75.5, mapY: 48.0 },
  "29": { mapX: 73.5, mapY: 59.5 },
  "30": { mapX: 80.5, mapY: 77.0 },
  "31": { mapX: 84.0, mapY: 67.5 },
  "32": { mapX: 86.0, mapY: 57.0 },
  "33": { mapX: 89.0, mapY: 45.0 },
  "34": { mapX: 86.5, mapY: 29.5 },
  "35": { mapX: 89.0, mapY: 17.0 },
  "36": { mapX: 81.5, mapY: 18.0 },
  "37": { mapX: 66.5, mapY: 18.0 },
  "38": { mapX: 50.0, mapY: 17.0 },
  "39": { mapX: 40.0, mapY: 20.5 },
};
