"use client";
import { useRef, useState } from "react";
import { getAttribution, newEventId, ALUNA_PIXEL_ID } from "@/lib/attribution";
import { alunaWa } from "@/lib/aluna-lots";
import { markLeadSent } from "@/lib/aluna-popup";

const INTERES = [
  { v: "vivir", l: "Vivir / construir" },
  { v: "inversion", l: "Inversión" },
  { v: "descanso", l: "Casa de descanso" },
];

const field =
  "w-full rounded-xl border border-verde-200 bg-white px-4 py-3 text-verde placeholder:text-gris/60 focus:border-tierra focus:outline-none focus:ring-2 focus:ring-tierra/30";

function validPhone(v: string) {
  const d = v.replace(/\D/g, "");
  return d.length === 10 || (d.length === 12 && d.startsWith("57"));
}

// `origen` y `lote` viajan al CRM como etiquetas. `plain` quita la tarjeta, para usarlo
// dentro de una ventana que ya tiene su propio fondo.
export default function AlunaLeadForm({
  origen = "seccion",
  lote,
  plain = false,
}: {
  origen?: "seccion" | "popup" | "ficha";
  lote?: string;
  plain?: boolean;
}) {
  const wa = alunaWa(
    lote
      ? `Hola, quiero información del Lote ${lote} de ALUNA y agendar una visita.`
      : "Hola, quiero información de ALUNA y agendar una visita.",
  );
  // Un solo id por envío, aunque la persona tenga que reintentar: Meta cuenta un Lead.
  const eventIdRef = useRef<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [interes, setInteres] = useState("vivir");
  const [company, setCompany] = useState(""); // honeypot
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (name.trim().length < 3) return setErr("Escribe tu nombre completo.");
    if (!validPhone(phone)) return setErr("Escribe un celular válido (10 dígitos).");

    setState("sending");
    const eventId = (eventIdRef.current ??= newEventId());
    try {
      const res = await fetch("/api/aluna/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email: email || null,
          interes,
          company,
          origen,
          lote: lote ?? null,
          event_id: eventId,
          attribution: getAttribution(),
        }),
      });
      if (!res.ok) throw new Error();
      // Evento Lead al pixel de ALUNA, deduplicado con CAPI por eventID.
      const w = window as unknown as { fbq?: (...a: unknown[]) => void; gtag?: (...a: unknown[]) => void };
      try {
        // Advanced Matching: el pixel hashea client-side. Sube el EMQ del evento
        // de navegador (el de CAPI ya manda em/ph server-side).
        const digits = phone.replace(/\D/g, "");
        const am: Record<string, string> = {};
        if (email) am.em = email.trim().toLowerCase();
        if (digits) am.ph = digits.length === 10 ? "57" + digits : digits;
        const fn = name.trim().split(/\s+/)[0];
        if (fn) am.fn = fn.toLowerCase();
        if (Object.keys(am).length) w.fbq?.("init", ALUNA_PIXEL_ID, am);
        w.fbq?.("trackSingle", ALUNA_PIXEL_ID, "Lead", { content_name: "ALUNA", currency: "COP", value: 0 }, { eventID: eventId });
        w.gtag?.("event", "generate_lead", { proyecto: "aluna" });
      } catch {}
      markLeadSent();
      setState("ok");
    } catch {
      setState("error");
      setErr("No pudimos enviar. Intenta de nuevo o escríbenos por WhatsApp.");
    }
  }

  if (state === "ok") {
    return (
      <div role="status" className={plain ? "py-4" : "rounded-3xl bg-crema p-8 text-center shadow-sm ring-1 ring-verde-100"}>
        <h3 className="al-display text-3xl text-verde">¡Listo! Te contactamos pronto.</h3>
        <p className="mt-3 text-gris">
          Hay Experiencia se comunica contigo para agendar tu visita. Si quieres, adelántate por WhatsApp.
        </p>
        <a
          href={wa}
          className="mt-6 inline-block rounded-full bg-tierra px-8 py-4 font-semibold text-verde transition hover:bg-tierra-400"
        >
          Escribir por WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={plain ? "" : "rounded-3xl bg-crema p-6 shadow-sm ring-1 ring-verde-100 md:p-8"}>
      <div className="grid gap-4">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre completo" aria-label="Nombre completo" className={field} autoComplete="name" />
        <input required inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Celular (WhatsApp)" aria-label="Celular con WhatsApp" type="tel" className={field} autoComplete="tel" />
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo (opcional)" aria-label="Correo, opcional" className={field} autoComplete="email" />
        <select value={interes} onChange={(e) => setInteres(e.target.value)} className={field} aria-label="Interés">
          {INTERES.map((o) => (
            <option key={o.v} value={o.v}>{o.l}</option>
          ))}
        </select>
        {/* honeypot: oculto para humanos, tentador para bots */}
        <input
          tabIndex={-1}
          autoComplete="off"
          name="company"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className="hidden"
          aria-hidden="true"
        />
      </div>
      {err && <p role="alert" className="mt-3 text-sm font-medium text-marron">{err}</p>}
      <button
        type="submit"
        disabled={state === "sending"}
        className="mt-5 w-full rounded-full bg-tierra px-8 py-4 text-base font-semibold text-verde transition hover:bg-tierra-400 disabled:opacity-60"
      >
        {state === "sending" ? "Enviando…" : "Quiero que me contacten"}
      </button>
      <p className="mt-3 text-center text-xs text-gris">
        Al enviar aceptas nuestra{" "}
        <a href="/privacidad" className="underline">política de datos</a>. O escríbenos directo por{" "}
        <a href={wa} className="font-semibold text-verde underline">WhatsApp</a>.
      </p>
    </form>
  );
}
