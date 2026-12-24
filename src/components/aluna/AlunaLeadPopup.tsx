"use client";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import AlunaLeadForm from "@/components/aluna/AlunaLeadForm";
import AlunaModal, { CloseButton } from "@/components/aluna/AlunaModal";
import { POPUP_SEGUNDOS, markPopupClosed, popupAllowed } from "@/lib/aluna-popup";

// Hay algo que no conviene interrumpir: otra ventana abierta, alguien escribiendo, un
// testimonio en reproducción o el formulario de la página ya a la vista.
function ocupado(): boolean {
  if (document.querySelector("[data-al-modal]")) return true;
  if (document.activeElement?.matches("input, textarea, select, iframe")) return true;
  const r = document.getElementById("contacto")?.getBoundingClientRect();
  return !!r && r.top < window.innerHeight * 0.8 && r.bottom > 0;
}

export default function AlunaLeadPopup() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!popupAllowed()) return;
    let segundos = 0;
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      segundos += 1;
      if (segundos < POPUP_SEGUNDOS || ocupado()) return;
      window.clearInterval(id);
      if (popupAllowed()) setOpen(true);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const close = useCallback(() => {
    markPopupClosed();
    setOpen(false);
  }, []);

  if (!open) return null;
  return (
    <AlunaModal label="Déjanos tus datos para conocer ALUNA" onClose={close} className="max-w-4xl">
      <div className="grid max-h-[94dvh] overflow-y-auto rounded-t-3xl bg-crema md:grid-cols-[.85fr_1fr] md:rounded-3xl">
        <div className="relative h-32 md:h-auto">
          <Image src="/images/aluna-popup.jpg" alt="Las vías y los lotes de ALUNA desde el aire" fill sizes="(max-width:768px) 100vw, 400px" className="object-cover" />
        </div>
        <div className="p-6 md:p-10">
          <h2 className="al-display text-4xl leading-[1.02] text-verde md:text-5xl">
            Ven a <em className="al-underline italic text-marron">caminarlo</em>.
          </h2>
          <p className="mb-6 mt-3 text-gris">
            Déjanos tu celular y Hay Experiencia te escribe para cuadrar tu visita a ALUNA. Sin compromiso.
          </p>
          <AlunaLeadForm origen="popup" plain />
        </div>
      </div>
      <CloseButton onClick={close} className="absolute right-4 top-4 bg-verde text-crema hover:bg-verde-600" />
    </AlunaModal>
  );
}
