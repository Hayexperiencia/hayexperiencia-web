// Cuándo sale la ventana emergente del formulario en /aluna.
export const POPUP_SEGUNDOS = 40; // con la página a la vista
export const POPUP_PAUSA_DIAS = 3; // si la cerraron sin enviar

const CERRADO = "aluna_popup_cerrado";
const ENVIADO = "aluna_lead_enviado";
const DIA = 86_400_000;

function read(key: string): number {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
}
function stamp(key: string) {
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {}
}

export const markLeadSent = () => stamp(ENVIADO);
export const markPopupClosed = () => stamp(CERRADO);

// No se le vuelve a mostrar a quien ya dejó sus datos, ni a quien la cerró hace poco.
export function popupAllowed(now = Date.now()): boolean {
  return !read(ENVIADO) && now - read(CERRADO) > POPUP_PAUSA_DIAS * DIA;
}
