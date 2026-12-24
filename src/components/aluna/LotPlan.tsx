"use client";
import type { Lot } from "@/lib/aluna-lots";
import {
  PLANO_ALTO,
  PLANO_ANCHO,
  PLANO_CURVAS,
  PLANO_LOTES,
  PLANO_RESERVAS,
  PLANO_VIAS,
} from "@/lib/aluna-plano";

// Loteo oficial dibujado con los linderos reales. Los lotes que no vienen en `lots`
// (sin confirmar) quedan solo en contorno: ni número, ni estado.
export default function LotPlan({
  lots,
  active,
  onHover,
  onSelect,
  dimmed,
  className = "",
}: {
  lots: Lot[];
  active?: string | null;
  onHover?: (num: string | null) => void;
  onSelect?: (lot: Lot) => void;
  dimmed?: (lot: Lot) => boolean;
  className?: string;
}) {
  const byNum = new Map(lots.map((l) => [l.num, l]));

  return (
    <svg
      viewBox={`0 0 ${PLANO_ANCHO} ${PLANO_ALTO}`}
      className={`block h-auto w-full select-none ${className}`}
      role={onSelect ? "group" : "img"}
      aria-label="Plano del loteo de ALUNA Campestre"
    >
      <path d={PLANO_CURVAS} fill="none" stroke="var(--color-crema)" strokeOpacity={0.1} strokeWidth={0.7} />
      {PLANO_RESERVAS.map((d) => (
        <path key={d.slice(0, 24)} d={d} fill="var(--color-verde-500)" fillOpacity={0.55} />
      ))}
      <path d={PLANO_VIAS} fill="var(--color-crema-200)" fillOpacity={0.28} />
      {Object.entries(PLANO_LOTES).map(([num, p]) => {
        const lot = byNum.get(num);
        if (lot?.status !== "disponible") {
          return (
            <g key={num}>
              <path d={p.d} fill="var(--color-crema)" fillOpacity={lot ? 0.06 : 0} stroke="var(--color-crema)" strokeOpacity={0.28} strokeWidth={0.8} />
              {lot && (
                <text x={p.x} y={p.y} fontSize={9} fill="var(--color-crema)" fillOpacity={0.38} textAnchor="middle" dominantBaseline="central">
                  {num}
                </text>
              )}
            </g>
          );
        }
        const on = num === active;
        const off = dimmed?.(lot) ?? false;
        const content = (
          <>
            <path
              d={p.d}
              fill={on ? "var(--color-crema)" : "var(--color-tierra)"}
              fillOpacity={off ? 0.25 : 1}
              stroke="var(--color-verde)"
              strokeWidth={1.6}
              strokeLinejoin="round"
              className="transition-[fill,fill-opacity] duration-300"
            />
            <text
              x={p.x}
              y={p.y}
              fontSize={17}
              fill="var(--color-verde)"
              fillOpacity={off ? 0.5 : 1}
              textAnchor="middle"
              dominantBaseline="central"
              className="al-display pointer-events-none"
            >
              {num}
            </text>
          </>
        );
        if (!onSelect) return <g key={num}>{content}</g>;
        return (
          <g
            key={num}
            role="button"
            tabIndex={0}
            aria-label={`${lot.code}, disponible. Ver detalles`}
            className="al-plan-lot cursor-pointer outline-none"
            onMouseEnter={() => onHover?.(num)}
            onMouseLeave={() => onHover?.(null)}
            onFocus={() => onHover?.(num)}
            onBlur={() => onHover?.(null)}
            onClick={() => onSelect(lot)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(lot);
              }
            }}
          >
            {content}
          </g>
        );
      })}
    </svg>
  );
}
