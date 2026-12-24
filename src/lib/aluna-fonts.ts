import { DM_Serif_Display, Bricolage_Grotesque } from "next/font/google";

// Sistema tipográfico ALUNA 2026 (dirección "alto contraste / moda-lujo", elegida por Gabriel):
// display de alto contraste para titulares y grotesca cálida para cuerpo. Adiós Poppins.
// Vive aparte del layout porque lo que se monta en un portal (hojas, pop-up, galería) queda
// fuera del div del layout y tiene que volver a declarar estas variables.
const display = DM_Serif_Display({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});
const body = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const alunaFontVars = `${display.variable} ${body.variable}`;
export const alunaFontStyle = {
  fontFamily: "var(--font-body), sans-serif",
  color: "var(--color-verde)",
} as const;
