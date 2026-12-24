"use client";
import { useState } from "react";
import LotPlan from "@/components/aluna/LotPlan";
import LotSheet from "@/components/aluna/LotSheet";
import LotVideo from "@/components/aluna/LotVideo";
import Reveal from "@/components/aluna/Reveal";
import {
  LOTE_SIN_FOTO,
  alunaWa,
  areaM2,
  cop,
  elementLabel,
  elementLine,
  type Element,
  type Lot,
} from "@/lib/aluna-lots";

const ELEMENTOS: Element[] = ["LUZ", "BOSQUE", "AGUA", "AIRE"];

export default function LotSelector({ lots }: { lots: Lot[] }) {
  const [sel, setSel] = useState<Lot | null>(null);
  const [filtro, setFiltro] = useState<Element | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  const disponibles = lots.filter((l) => l.status === "disponible");
  const visibles = disponibles.filter((l) => !filtro || l.element === filtro);
  const enPlano = disponibles.find((l) => l.num === hover);

  return (
    <section id="lotes" className="scroll-mt-4 bg-crema-50 py-20 md:py-28">
      <div className="mx-auto max-w-[1400px]">
        <div className="px-6 md:px-12">
          <Reveal>
            <h2 className="al-display max-w-4xl text-5xl leading-[1] text-verde md:text-7xl">
              {disponibles.length} lotes disponibles. Elige el tuyo{" "}
              <em className="al-underline italic text-marron">desde el aire</em>.
            </h2>
            <p className="mt-6 max-w-2xl text-lg text-gris">
              Son tomas de dron reales. La línea marca el lindero de cada lote sobre el terreno, para que
              veas su forma, sus árboles y su acceso antes de venir a caminarlo.
            </p>
          </Reveal>

          <div role="group" aria-label="Filtrar por elemento" className="mt-8 flex flex-wrap gap-2">
            <Filtro on={!filtro} onClick={() => setFiltro(null)} label="Todos" n={disponibles.length} />
            {ELEMENTOS.map((e) => {
              const n = disponibles.filter((l) => l.element === e).length;
              if (!n) return null;
              return (
                <Filtro
                  key={e}
                  on={filtro === e}
                  onClick={() => setFiltro(filtro === e ? null : e)}
                  label={elementLabel[e]}
                  n={n}
                />
              );
            })}
          </div>
          <p className="mt-3 min-h-6 text-sm text-gris" aria-live="polite">
            {filtro ? elementLine[filtro] : ""}
          </p>
        </div>

        {/* Celular: carrusel que se desliza con el dedo. Desde tablet: cuadrícula. */}
        <ul
          key={filtro ?? "todos"}
          className="al-noscroll mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-6 px-6 pb-4 md:grid md:grid-cols-3 md:overflow-visible md:px-12 md:pb-0 lg:grid-cols-4 lg:gap-5"
        >
          {visibles.map((l) => (
            <li key={l.num} className="w-[80vw] max-w-[340px] shrink-0 snap-start md:w-auto md:max-w-none">
              <LotCard lot={l} onOpen={() => setSel(l)} onHover={(on) => setHover(on ? l.num : null)} />
            </li>
          ))}
          <li className="flex w-[80vw] max-w-[340px] shrink-0 snap-start md:col-span-2 md:w-auto md:max-w-none">
            <div className="flex w-full flex-col justify-between gap-10 rounded-3xl bg-tierra p-7 md:p-10">
              <p className="al-display text-4xl leading-[1.05] text-verde md:text-5xl">
                ¿No sabes cuál va <em className="italic">contigo</em>?
              </p>
              <div>
                <p className="max-w-md text-verde">
                  Cuéntanos cómo te imaginas viviendo aquí y Hay Experiencia te muestra los lotes que más se parecen a eso.
                </p>
                <a
                  href={alunaWa("Hola, quiero que me ayuden a escoger mi lote en ALUNA.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-block rounded-full bg-verde px-7 py-4 font-semibold text-crema transition hover:bg-verde-600"
                >
                  Ayúdame a escoger
                </a>
              </div>
            </div>
          </li>
        </ul>

        {/* PLANO */}
        <div className="mt-12 px-4 md:mt-16 md:px-12">
          <Reveal className="grid overflow-hidden rounded-3xl bg-verde text-crema lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
            <div className="flex flex-col p-7 md:p-12">
              <h3 className="al-display text-4xl leading-[1.05] md:text-5xl">
                Mira dónde queda <em className="italic text-tierra-400">cada uno</em>.
              </h3>
              <p className="mt-4 max-w-md text-crema-200">
                Este es el loteo oficial. Toca un lote de color para abrir su toma aérea y sus datos.
              </p>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm">
                <span className="flex items-center gap-2"><i className="h-3.5 w-3.5 rounded bg-tierra" /> Disponible</span>
                <span className="flex items-center gap-2"><i className="h-3.5 w-3.5 rounded border border-crema/40 bg-crema/5" /> Vendido</span>
                <span className="flex items-center gap-2"><i className="h-3.5 w-3.5 rounded bg-verde-500" /> Zona verde</span>
              </div>
              <div className="mt-auto hidden pt-10 lg:block" aria-hidden>
                <div className="border-t border-crema/20 pt-6">
                  <p className="al-display text-5xl">{enPlano ? enPlano.code : `${disponibles.length} lotes`}</p>
                  <p className="mt-2 text-crema-200">
                    {enPlano ? `${elementLabel[enPlano.element]} · ${areaM2(enPlano.area)}` : "Disponibles hoy, desde"}
                  </p>
                  <p className="al-display mt-1 text-3xl text-tierra-400">
                    {cop(enPlano ? enPlano.price : Math.min(...disponibles.map((l) => l.price)))}
                  </p>
                </div>
              </div>
            </div>
            <div className="px-2 pb-6 md:px-10 md:py-8">
              <LotPlan
                lots={lots}
                active={hover}
                onHover={setHover}
                onSelect={setSel}
                dimmed={(l) => !!filtro && l.element !== filtro}
                className="mx-auto max-w-[720px]"
              />
            </div>
          </Reveal>
          <p className="mt-4 px-2 text-xs text-gris">
            Los linderos dibujados sobre las tomas son una referencia visual; no reemplazan el replanteo en sitio.
          </p>
        </div>
      </div>

      {sel && <LotSheet lot={sel} lots={lots} onSelect={setSel} onClose={() => setSel(null)} />}
    </section>
  );
}

function Filtro({ on, onClick, label, n }: { on: boolean; onClick: () => void; label: string; n: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`min-h-11 rounded-full px-5 text-sm font-semibold transition ${
        on ? "bg-verde text-crema" : "bg-crema text-verde ring-1 ring-inset ring-verde-200 hover:bg-crema-200"
      }`}
    >
      {label} <span className="ml-1 font-normal tabular-nums opacity-70">{n}</span>
    </button>
  );
}

function LotCard({ lot, onOpen, onHover }: { lot: Lot; onOpen: () => void; onHover: (on: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      aria-label={`${lot.code}, elemento ${elementLabel[lot.element]}, ${areaM2(lot.area)}, ${cop(lot.price)}. Ver detalles`}
      className="group relative block aspect-[4/5] w-full overflow-hidden rounded-3xl bg-verde text-left text-crema outline-offset-4 transition-transform duration-500 hover:-translate-y-1"
    >
      <LotVideo
        src={lot.video?.ficha}
        poster={lot.video?.poster ?? lot.images?.[0] ?? LOTE_SIN_FOTO}
        alt=""
        sizes="(max-width:768px) 80vw, (max-width:1024px) 33vw, 330px"
      />
      <span className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-verde via-verde/70 to-transparent" />
      <span className="absolute left-4 top-4 rounded-full bg-verde/75 px-3 py-1.5 text-xs font-semibold backdrop-blur">
        {elementLabel[lot.element]}
      </span>
      <span className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-crema text-verde transition group-hover:bg-tierra" aria-hidden>
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 17L17 7M9 7h8v8" />
        </svg>
      </span>
      <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3">
        <span className="al-display leading-none">
          <span className="block text-base leading-none">Lote</span>
          <span className="block text-6xl leading-[.85]">{lot.num}</span>
        </span>
        <span className="text-right">
          <span className="block text-lg font-semibold tabular-nums leading-tight">{cop(lot.price)}</span>
          <span className="block text-sm text-crema-200">{areaM2(lot.area)}</span>
        </span>
      </span>
    </button>
  );
}
