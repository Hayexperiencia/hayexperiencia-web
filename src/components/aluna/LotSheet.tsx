"use client";
import { useState } from "react";
import AlunaLeadForm from "@/components/aluna/AlunaLeadForm";
import AlunaModal, { CloseButton } from "@/components/aluna/AlunaModal";
import LotPlan from "@/components/aluna/LotPlan";
import LotVideo from "@/components/aluna/LotVideo";
import { LOTE_SIN_FOTO, alunaWa, areaM2, cop, elementLabel, elementLine, type Lot } from "@/lib/aluna-lots";

// Hoja de un lote: la toma grande con su lindero, los datos y las dos formas de contacto.
export default function LotSheet({
  lot,
  lots,
  onSelect,
  onClose,
}: {
  lot: Lot;
  lots: Lot[];
  onSelect: (lot: Lot) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState(false);
  const disponibles = lots.filter((l) => l.status === "disponible");
  const i = disponibles.findIndex((l) => l.num === lot.num);
  const go = (d: number) => onSelect(disponibles[(i + d + disponibles.length) % disponibles.length]);
  const wa = alunaWa(`Hola, me interesa el ${lot.code} de ALUNA. ¿Me compartes el plano y agendamos una visita?`);
  const arrow = "grid h-11 w-11 place-items-center rounded-full bg-verde/70 text-crema backdrop-blur transition hover:bg-verde";

  return (
    <AlunaModal label={`${lot.code} de ALUNA`} onClose={onClose} className="max-w-5xl">
      <div className="grid max-h-[100dvh] overflow-y-auto bg-crema md:max-h-[88dvh] md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:overflow-hidden md:rounded-3xl">
        <div className={`relative aspect-[4/5] max-h-[62dvh] w-full md:block ${form ? "hidden" : ""} md:aspect-auto md:h-full md:max-h-none md:min-h-[600px]`}>
          <LotVideo
            key={lot.num}
            src={lot.video?.grande}
            poster={lot.video?.poster ?? lot.images?.[0] ?? LOTE_SIN_FOTO}
            alt={`${lot.code} de ALUNA desde el aire, con su lindero dibujado`}
            sizes="(max-width:768px) 100vw, 500px"
          />
          <div className="absolute inset-x-4 bottom-4 flex items-center justify-between">
            <button type="button" onClick={() => go(-1)} aria-label="Lote anterior" className={arrow}>
              <Chevron flip />
            </button>
            <span className="rounded-full bg-verde/70 px-3 py-1.5 text-xs font-medium tabular-nums text-crema backdrop-blur">
              {i + 1} de {disponibles.length}
            </span>
            <button type="button" onClick={() => go(1)} aria-label="Lote siguiente" className={arrow}>
              <Chevron />
            </button>
          </div>
        </div>

        <div className="flex flex-col p-6 pb-8 md:overflow-y-auto md:p-9">
          {form ? (
            <>
              <button
                type="button"
                onClick={() => setForm(false)}
                className="-ml-1 inline-flex min-h-11 items-center gap-2 self-start pr-14 text-sm font-semibold text-verde-500 hover:text-verde"
              >
                <Chevron flip /> Volver al {lot.code}
              </button>
              <h3 className="al-display mt-4 text-4xl leading-[1.05] text-verde">
                Te contamos todo del <em className="al-underline whitespace-nowrap italic text-marron">{lot.code}</em>
              </h3>
              <p className="mb-6 mt-3 text-gris">Déjanos tu celular y Hay Experiencia te escribe para cuadrar la visita.</p>
              <AlunaLeadForm origen="ficha" lote={lot.num} plain />
            </>
          ) : (
            <>
              <p className="pr-14 text-sm font-semibold text-verde-500">
                {elementLabel[lot.element]} · {elementLine[lot.element]}
              </p>
              <div className="mt-2 flex items-end justify-between gap-4">
                <h3 className="al-display leading-none text-verde">
                  <span className="block text-2xl">Lote</span>
                  <span className="block text-8xl leading-[.85] md:text-9xl md:leading-[.85]">{lot.num}</span>
                </h3>
                <div className="w-28 shrink-0 rounded-2xl bg-verde p-2 md:w-36">
                  <LotPlan lots={[lot]} active={lot.num} />
                </div>
              </div>
              <p className="al-display mt-6 text-3xl text-marron md:text-4xl">{cop(lot.price)}</p>
              <dl className="mt-5 divide-y divide-verde-200/70 border-y border-verde-200/70">
                {[
                  ["Área", areaM2(lot.area)],
                  ["Entrega", "Inmediata, con escrituración"],
                  ["Respaldo", "Fiduciaria Credicorp Capital"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-6 py-3">
                    <dt className="text-gris">{k}</dt>
                    <dd className="text-right font-semibold text-verde">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-6 grid gap-3">
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-verde px-7 py-4 text-center font-semibold text-crema transition hover:bg-verde-600"
                >
                  Preguntar por WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setForm(true)}
                  className="rounded-full bg-tierra px-7 py-4 font-semibold text-verde transition hover:bg-tierra-400"
                >
                  Quiero que me contacten
                </button>
              </div>
              <p className="mt-5 text-xs leading-relaxed text-gris">
                La línea sobre la toma es una referencia visual del lindero; no reemplaza el replanteo en sitio.
                Precio sujeto a disponibilidad.
              </p>
            </>
          )}
        </div>
      </div>
      <CloseButton onClick={onClose} className="absolute right-4 top-4 bg-verde text-crema hover:bg-verde-600" />
    </AlunaModal>
  );
}

function Chevron({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-5 w-5 ${flip ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}
