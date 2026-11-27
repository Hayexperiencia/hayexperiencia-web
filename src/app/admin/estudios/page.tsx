'use client'

import { useEffect, useState } from 'react'
import AdminGate from '@/components/admin/AdminGate'
import {
  SOCIEDAD_FIELDS, REPRESENTANTE_FIELDS, SOCIO_FIELDS, COARRENDATARIO_GROUPS, REFERENCIA_TIPOS,
  REFERENCIA_FIELDS, AUTORIZACIONES, type Field, type Solicitud,
} from '@/lib/estudio-arrendamiento'

interface Item {
  id: number
  codigo: string
  created_at: string
  razon_social: string
  nit: string | null
  email: string
  payload: Solicitud
  autorizaciones_version: string
  ip: string | null
  estado: string
  notas: string | null
}

const ESTADOS = ['recibida', 'en_estudio', 'aprobada', 'rechazada', 'archivada']

function val(f: Field, v?: string) {
  if (!v) return '—'
  if (f.type === 'select') return f.options?.find(o => o.value === v)?.label ?? v
  if (f.type === 'money') return '$' + Number(v).toLocaleString('es-CO')
  return v
}

function Table({ fields, data }: { fields: Field[]; data: Record<string, string> }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
      {fields.map(f => (
        <div key={f.key} className="flex gap-2 border-b border-gray-100 py-1">
          <dt className="w-48 flex-none text-[var(--color-text-light)]">{f.label}</dt>
          <dd className="font-medium text-[var(--color-primary)] break-words">{val(f, data?.[f.key])}</dd>
        </div>
      ))}
    </dl>
  )
}

function H({ children }: { children: React.ReactNode }) {
  return <h3 className="mt-6 mb-2 text-sm font-bold uppercase tracking-wide text-[var(--color-primary)]">{children}</h3>
}

function Detalle({ it, onSaved }: { it: Item; onSaved: () => void }) {
  const p = it.payload
  const [estado, setEstado] = useState(it.estado)
  const [notas, setNotas] = useState(it.notas ?? '')
  const [saving, setSaving] = useState(false)
  async function save() {
    setSaving(true)
    await fetch('/api/admin/estudios', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: it.id, estado, notas }) })
    setSaving(false)
    onSaved()
  }
  return (
    <div className="p-6 bg-white print:p-0">
      <div className="flex flex-wrap gap-3 items-end print:hidden">
        <label className="text-xs">Estado
          <select value={estado} onChange={e => setEstado(e.target.value)} className="block mt-1 rounded border px-2 py-1 text-sm">
            {ESTADOS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="text-xs flex-1 min-w-64">Notas internas
          <input value={notas} onChange={e => setNotas(e.target.value)} className="block mt-1 w-full rounded border px-2 py-1 text-sm" />
        </label>
        <button onClick={save} disabled={saving} className="rounded bg-[var(--color-primary)] px-4 py-1.5 text-sm text-white">{saving ? 'Guardando…' : 'Guardar'}</button>
        <button onClick={() => window.print()} className="rounded border px-4 py-1.5 text-sm">Imprimir</button>
      </div>
      <H>Sociedad</H>
      <Table fields={SOCIEDAD_FIELDS} data={p.sociedad} />
      <H>Representante legal</H>
      <Table fields={REPRESENTANTE_FIELDS} data={p.representante} />
      <H>Socios</H>
      {p.socios.map((s, i) => <div key={i} className="mb-2"><Table fields={SOCIO_FIELDS} data={s} /></div>)}
      {p.coarrendatarios.map((c, i) => (
        <div key={i}>
          <H>Coarrendatario {i + 1}</H>
          {COARRENDATARIO_GROUPS.map(g => (
            <div key={g.title} className="mb-3">
              <p className="text-xs font-semibold text-[var(--color-text-light)] mb-1">{g.title}</p>
              <Table fields={g.fields} data={c.datos} />
            </div>
          ))}
          {REFERENCIA_TIPOS.map(t => (
            <div key={t.key} className="mb-2">
              <p className="text-xs font-semibold text-[var(--color-text-light)] mb-1">{t.label}</p>
              <Table fields={REFERENCIA_FIELDS} data={c.referencias?.[t.key]} />
            </div>
          ))}
        </div>
      ))}
      <H>Autorizaciones</H>
      <ul className="text-sm">
        {AUTORIZACIONES.map(a => <li key={a.key}>{p.autorizaciones?.[a.key] ? 'Aceptada' : 'NO aceptada'} — {a.title}</li>)}
      </ul>
      <p className="mt-2 text-xs text-[var(--color-text-light)]">
        Aceptadas en línea el {new Date(it.created_at).toLocaleString('es-CO', { timeZone: 'America/Bogota' })} · versión de textos {it.autorizaciones_version} · IP {it.ip ?? '—'}
      </p>
    </div>
  )
}

function Panel() {
  const [items, setItems] = useState<Item[] | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState<number | null>(null)
  const load = () =>
    fetch('/api/admin/estudios', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(d => setItems(d.items))
      .catch(() => setError('No se pudieron cargar las solicitudes.'))
  useEffect(() => { load() }, [])

  return (
    <main className="flex-1 min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold text-[var(--color-primary)] print:hidden">Estudios de arrendamiento</h1>
        <p className="text-sm text-[var(--color-text-light)] mb-6 print:hidden">Solicitudes enviadas desde hayexperiencia.com/estudio-arrendamiento. Datos confidenciales.</p>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        {!items && !error && <p className="text-sm">Cargando…</p>}
        {items?.length === 0 && <p className="text-sm">Aún no hay solicitudes.</p>}
        <div className="space-y-3">
          {items?.map(it => (
            <div key={it.id} className={`rounded-xl border border-[var(--color-border)] bg-white overflow-hidden ${open !== null && open !== it.id ? 'print:hidden' : ''}`}>
              <button onClick={() => setOpen(open === it.id ? null : it.id)} className="w-full flex flex-wrap gap-x-6 gap-y-1 items-center text-left px-5 py-4 hover:bg-gray-50">
                <span className="font-mono text-xs">{it.codigo}</span>
                <span className="font-semibold text-[var(--color-primary)]">{it.razon_social}</span>
                <span className="text-sm text-[var(--color-text-light)]">NIT {it.nit ?? 'en constitución'}</span>
                <span className="text-sm text-[var(--color-text-light)]">{it.payload.coarrendatarios.length} coarrendatario(s)</span>
                <span className="text-sm text-[var(--color-text-light)]">{new Date(it.created_at).toLocaleDateString('es-CO', { timeZone: 'America/Bogota' })}</span>
                <span className="ml-auto text-xs rounded-full bg-[var(--color-accent)]/30 px-3 py-1">{it.estado}</span>
              </button>
              {open === it.id && <Detalle it={it} onSaved={load} />}
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}

export default function AdminEstudiosPage() {
  return (
    <AdminGate title="Estudios de arrendamiento">
      <Panel />
    </AdminGate>
  )
}
