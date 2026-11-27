'use client'

import { useState, type ReactNode } from 'react'
import {
  SOCIEDAD_FIELDS, REPRESENTANTE_FIELDS, SOCIO_FIELDS, COARRENDATARIO_GROUPS, REFERENCIA_TIPOS,
  REFERENCIA_FIELDS, AUTORIZACIONES, MIN_COARRENDATARIOS, MAX_COARRENDATARIOS, MAX_SOCIOS,
  validarSolicitud, type Field, type Obj,
} from '@/lib/estudio-arrendamiento'

type Co = { datos: Obj; referencias: Record<string, Obj> }
const emptyCo = (): Co => ({ datos: {}, referencias: { familiar: {}, personal: {}, comercial: {} } })

const SPAN: Record<number, string> = { 1: 'sm:col-span-1', 2: 'sm:col-span-2', 3: 'sm:col-span-3', 4: 'sm:col-span-4' }
const inputCls = (err?: string) =>
  `w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] ${err ? 'border-red-400' : 'border-[var(--color-border)]'}`

function Input({ f, value, onChange, error, id }: { f: Field; value: string; onChange: (v: string) => void; error?: string; id: string }) {
  const common = { id, name: id, value, 'aria-invalid': !!error, className: inputCls(error) }
  let control: ReactNode
  if (f.type === 'select') {
    control = (
      <select {...common} onChange={e => onChange(e.target.value)}>
        <option value="">Seleccione…</option>
        {f.options!.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    )
  } else if (f.type === 'textarea') {
    control = <textarea {...common} rows={2} onChange={e => onChange(e.target.value)} />
  } else {
    const type = f.type === 'money' || f.type === 'number' ? 'text' : f.type
    const inputMode = f.type === 'money' ? 'numeric' : f.type === 'number' ? 'decimal' : undefined
    const display = f.type === 'money' && value ? Number(value).toLocaleString('es-CO') : value
    control = (
      <input
        {...common}
        value={display}
        type={type}
        inputMode={inputMode}
        placeholder={f.type === 'money' ? '$' : undefined}
        onChange={e => onChange(f.type === 'money' ? e.target.value.replace(/\D/g, '').slice(0, 13) : e.target.value)}
      />
    )
  }
  return (
    <div className={`col-span-1 ${SPAN[f.span ?? 1]}`}>
      <label htmlFor={id} className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-light)] mb-1">
        {f.label}{f.required && <span className="text-[var(--color-primary)]"> *</span>}
      </label>
      {control}
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : f.help ? <p className="mt-1 text-xs text-[var(--color-text-light)]">{f.help}</p> : null}
    </div>
  )
}

function Grid({ fields, values, onChange, errors, prefix }: { fields: Field[]; values: Obj; onChange: (k: string, v: string) => void; errors: Record<string, string>; prefix: string }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
      {fields.map(f => (
        <Input key={f.key} f={f} id={`${prefix}.${f.key}`} value={values[f.key] ?? ''} error={errors[`${prefix}.${f.key}`]} onChange={v => onChange(f.key, v)} />
      ))}
    </div>
  )
}

function Section({ n, title, sub, children }: { n: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-[var(--color-border)] p-5 sm:p-8 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-accent)] text-sm font-bold text-[var(--color-primary)]">{n}</span>
        <h2 className="text-xl font-bold text-[var(--color-primary)]">{title}</h2>
      </div>
      {sub && <p className="mt-2 text-sm text-[var(--color-text-light)]">{sub}</p>}
      <div className="mt-6 space-y-6">{children}</div>
    </section>
  )
}

function Sub({ children }: { children: ReactNode }) {
  return <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-primary)] border-b-2 border-[var(--color-accent)] inline-block pb-1 mb-4">{children}</h3>
}

export default function EstudioForm() {
  const [sociedad, setSociedad] = useState<Obj>({})
  const [representante, setRepresentante] = useState<Obj>({})
  const [socios, setSocios] = useState<Obj[]>([{}, {}])
  const [cos, setCos] = useState<Co[]>([emptyCo(), emptyCo()])
  const [aut, setAut] = useState<Record<string, boolean>>({})
  const [website, setWebsite] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [done, setDone] = useState<string | null>(null)

  const payload = () => ({ sociedad, representante, socios, coarrendatarios: cos, autorizaciones: aut, website })

  const focusFirstError = (errs: Record<string, string>) => {
    const first = Object.keys(errs)[0]
    if (!first) return
    const el = document.getElementById(first)
    if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); (el as HTMLElement).focus?.() }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const { errors: errs } = validarSolicitud(payload())
    setErrors(errs)
    if (Object.keys(errs).length > 0) {
      setStatus('error')
      setMessage(`Hay ${Object.keys(errs).length} campo(s) por corregir.`)
      focusFirstError(errs)
      return
    }
    setStatus('sending')
    setMessage('')
    try {
      const r = await fetch('/api/estudio-arrendamiento', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload()),
      })
      const data = await r.json().catch(() => ({}))
      if (!r.ok) {
        setErrors(data.errors ?? {})
        setStatus('error')
        setMessage(data.error ?? 'No pudimos enviar la solicitud.')
        if (data.errors) focusFirstError(data.errors)
        return
      }
      setDone(data.codigo)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      setStatus('error')
      setMessage('Error de conexión. Revise su internet e intente de nuevo.')
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="bg-white rounded-2xl border border-[var(--color-border)] p-8 shadow-sm">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--color-text-light)]">Solicitud recibida</p>
          <h2 className="mt-2 text-2xl font-bold text-[var(--color-primary)]">Gracias. Ya tenemos sus datos.</h2>
          <p className="mt-4 text-sm text-[var(--color-primary)]">
            Código de su solicitud: <strong className="bg-[var(--color-accent)] px-2 py-0.5 rounded">{done}</strong>
          </p>
          <p className="mt-4 text-sm text-[var(--color-text-light)]">
            Para continuar, envíe los documentos de la lista al correo <strong className="text-[var(--color-primary)]">gerencia@hayexperiencia.com</strong> con
            el asunto «Estudio local comercial — {done}». Le informaremos por escrito el resultado del estudio.
          </p>
        </div>
      </div>
    )
  }

  const setCoDatos = (i: number, k: string, v: string) =>
    setCos(prev => prev.map((c, j) => (j === i ? { ...c, datos: { ...c.datos, [k]: v } } : c)))
  const setCoRef = (i: number, t: string, k: string, v: string) =>
    setCos(prev => prev.map((c, j) => (j === i ? { ...c, referencias: { ...c.referencias, [t]: { ...c.referencias[t], [k]: v } } } : c)))

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <div className="grid sm:grid-cols-3 gap-3">
        {[
          ['1', 'Diligencie', 'Los datos de la sociedad, del representante legal y de cada coarrendatario.'],
          ['2', 'Acepte', 'Las autorizaciones de consulta y de tratamiento de datos, al final del formulario.'],
          ['3', 'Envíe los documentos', 'Al correo gerencia@hayexperiencia.com, con el código que recibirá al enviar.'],
        ].map(([n, t, d]) => (
          <div key={n} className="rounded-xl border border-[var(--color-border)] bg-white p-4">
            <p className="font-bold text-[var(--color-primary)] text-sm">
              <span className="inline-flex h-5 w-5 mr-2 items-center justify-center rounded-full bg-[var(--color-accent)] text-[11px]">{n}</span>{t}
            </p>
            <p className="mt-1 text-xs text-[var(--color-text-light)]">{d}</p>
          </div>
        ))}
      </div>

      {/* Honeypot */}
      <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} className="hidden" aria-hidden="true" name="website" />

      <Section n="1" title="Sociedad arrendataria" sub="La persona jurídica que firmará el contrato como arrendataria. El contrato solo se firma cuando la sociedad tenga registro en Cámara de Comercio y NIT.">
        <Grid prefix="sociedad" fields={SOCIEDAD_FIELDS} values={sociedad} errors={errors} onChange={(k, v) => setSociedad(s => ({ ...s, [k]: v }))} />
        <div>
          <Sub>Representante legal</Sub>
          <Grid prefix="representante" fields={REPRESENTANTE_FIELDS} values={representante} errors={errors} onChange={(k, v) => setRepresentante(s => ({ ...s, [k]: v }))} />
        </div>
        <div>
          <Sub>Socios o accionistas</Sub>
          {errors.socios && <p className="text-xs text-red-600 mb-2">{errors.socios}</p>}
          <div className="space-y-4">
            {socios.map((s, i) => (
              <div key={i} className="rounded-xl bg-gray-50 p-4">
                <div className="flex justify-between items-center mb-3">
                  <p className="text-sm font-semibold text-[var(--color-primary)]">Socio {i + 1}</p>
                  {socios.length > 1 && (
                    <button type="button" onClick={() => setSocios(p => p.filter((_, j) => j !== i))} className="text-xs text-[var(--color-text-light)] underline">Quitar</button>
                  )}
                </div>
                <Grid prefix={`socios.${i}`} fields={SOCIO_FIELDS} values={s} errors={errors} onChange={(k, v) => setSocios(p => p.map((x, j) => (j === i ? { ...x, [k]: v } : x)))} />
              </div>
            ))}
          </div>
          {socios.length < MAX_SOCIOS && (
            <button type="button" onClick={() => setSocios(p => [...p, {}])} className="mt-3 text-sm font-semibold text-[var(--color-primary)] underline decoration-[var(--color-accent)] decoration-2 underline-offset-4">
              Agregar socio
            </button>
          )}
        </div>
      </Section>

      {cos.map((c, i) => (
        <Section key={i} n={String(i + 2)} title={`Coarrendatario ${i + 1}`} sub="Persona natural que responde solidariamente por todas las obligaciones del contrato.">
          {COARRENDATARIO_GROUPS.map(g => (
            <div key={g.title}>
              <Sub>{g.title}</Sub>
              <Grid prefix={`coarrendatarios.${i}.datos`} fields={g.fields} values={c.datos} errors={errors} onChange={(k, v) => setCoDatos(i, k, v)} />
            </div>
          ))}
          <div>
            <Sub>Referencias</Sub>
            <div className="space-y-4">
              {REFERENCIA_TIPOS.map(t => (
                <div key={t.key}>
                  <p className="text-sm font-semibold text-[var(--color-primary)] mb-2">{t.label}</p>
                  <Grid prefix={`coarrendatarios.${i}.referencias.${t.key}`} fields={REFERENCIA_FIELDS} values={c.referencias[t.key]} errors={errors} onChange={(k, v) => setCoRef(i, t.key, k, v)} />
                </div>
              ))}
            </div>
          </div>
          {cos.length > MIN_COARRENDATARIOS && (
            <button type="button" onClick={() => setCos(p => p.filter((_, j) => j !== i))} className="text-xs text-[var(--color-text-light)] underline">
              Quitar este coarrendatario
            </button>
          )}
        </Section>
      ))}
      {errors.coarrendatarios && <p className="text-sm text-red-600">{errors.coarrendatarios}</p>}
      {cos.length < MAX_COARRENDATARIOS && (
        <button type="button" onClick={() => setCos(p => [...p, emptyCo()])} className="w-full rounded-2xl border-2 border-dashed border-[var(--color-border)] py-4 text-sm font-semibold text-[var(--color-primary)] hover:border-[var(--color-accent)]">
          Agregar otro coarrendatario
        </button>
      )}

      <Section n={String(cos.length + 2)} title="Declaraciones y autorizaciones" sub="El representante legal y los coarrendatarios aceptan estos textos al enviar el formulario.">
        <div className="space-y-4">
          {AUTORIZACIONES.map(a => {
            const id = `autorizaciones.${a.key}`
            return (
              <label key={a.key} htmlFor={id} className={`flex gap-3 rounded-xl border p-4 cursor-pointer ${errors[id] ? 'border-red-400' : 'border-[var(--color-border)]'}`}>
                <input id={id} type="checkbox" checked={!!aut[a.key]} onChange={e => setAut(s => ({ ...s, [a.key]: e.target.checked }))} className="mt-1 h-4 w-4 accent-[var(--color-primary)] flex-none" />
                <span>
                  <span className="block text-sm font-bold text-[var(--color-primary)]">{a.title}</span>
                  <span className="block mt-1 text-xs leading-relaxed text-[var(--color-text-light)]">{a.text}</span>
                  {errors[id] && <span className="block mt-1 text-xs text-red-600">{errors[id]}</span>}
                </span>
              </label>
            )
          })}
        </div>
      </Section>

      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <button type="submit" disabled={status === 'sending'} className="rounded-xl bg-[var(--color-accent)] px-8 py-3.5 font-bold text-[var(--color-primary)] hover:bg-[var(--color-accent-light)] disabled:opacity-60">
          {status === 'sending' ? 'Enviando…' : 'Enviar solicitud'}
        </button>
        {message && <p className={`text-sm ${status === 'error' ? 'text-red-600' : 'text-[var(--color-text-light)]'}`}>{message}</p>}
      </div>
      <p className="text-xs text-[var(--color-text-light)]">Dudas: gerencia@hayexperiencia.com · 302 234 3659</p>
    </form>
  )
}
