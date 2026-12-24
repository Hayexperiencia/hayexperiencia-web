// Número de WhatsApp y teléfono de Hay Experiencia (Gabriel, 2026-12-24).
export const HE_WHATSAPP = "573104414632";

// El 302 234 3659 dejó de usarse el 2026-12-24, pero puede seguir guardado en Strapi, en la
// base del cotizador o en NEXT_PUBLIC_WHATSAPP. Esto lo cambia por el vigente al leer esos
// datos, con o sin indicativo y respetando los espacios.
const RETIRADO = /302([\s.-]?)234([\s.-]?)3659/g;

export function conNumeroVigente<T>(valor: T): T {
  if (valor === null || valor === undefined) return valor;
  const texto = JSON.stringify(valor);
  if (texto === undefined) return valor;
  const nuevo = texto.replace(RETIRADO, (_m, a: string, b: string) => `310${a}441${b}4632`);
  return nuevo === texto ? valor : (JSON.parse(nuevo) as T);
}
