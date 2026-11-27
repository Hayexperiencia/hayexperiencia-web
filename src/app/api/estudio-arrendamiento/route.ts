import { NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { getPool } from '@/lib/pg'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { validarSolicitud, AUTORIZACIONES_VERSION } from '@/lib/estudio-arrendamiento'
import { notifyVentasTelegram, escapeHtml } from '@/lib/property-lead'

// Recibe la solicitud de estudio de arrendamiento. Guarda en Postgres; no va a GHL
// (son datos financieros y de identidad, no un lead). El aviso a Telegram no lleva
// datos personales: solo código y razón social.

function codigo(): string {
  const d = new Date()
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`
  return `EA-${ymd}-${randomBytes(3).toString('hex').toUpperCase()}`
}

export async function POST(req: Request) {
  const ip = clientIp(req)
  if (!rateLimit(`estudio:${ip}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: 'Demasiados envíos. Intente de nuevo en unos minutos.' }, { status: 429 })
  }

  const len = Number(req.headers.get('content-length') || 0)
  if (len > 200_000) return NextResponse.json({ error: 'Solicitud demasiado grande' }, { status: 413 })

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })
  }

  // Honeypot: los humanos no ven este campo.
  if (body && typeof body === 'object' && (body as Record<string, unknown>).website) {
    return NextResponse.json({ ok: true, codigo: 'EA-OK' })
  }

  const { data, errors } = validarSolicitud(body)
  if (!data) {
    return NextResponse.json({ error: 'Hay campos por corregir', errors }, { status: 400 })
  }

  const code = codigo()
  try {
    const pool = await getPool()
    await pool.query(
      `INSERT INTO hei_estudios_arrendamiento
         (codigo, razon_social, nit, email, payload, autorizaciones_version, ip, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        code,
        data.sociedad.razonSocial,
        data.sociedad.nit ?? null,
        data.sociedad.email,
        JSON.stringify(data),
        AUTORIZACIONES_VERSION,
        ip.slice(0, 64),
        (req.headers.get('user-agent') || '').slice(0, 400),
      ],
    )
  } catch (e) {
    console.error('estudio-arrendamiento insert error:', e)
    return NextResponse.json({ error: 'No pudimos guardar la solicitud. Intente de nuevo o escriba a gerencia@hayexperiencia.com.' }, { status: 500 })
  }

  await notifyVentasTelegram(
    [
      '<b>Nueva solicitud de estudio de arrendamiento</b>',
      `${escapeHtml(data.sociedad.razonSocial)} · ${data.coarrendatarios.length} coarrendatario(s)`,
      `Código ${escapeHtml(code)}`,
      'Ver en https://hayexperiencia.com/admin/estudios',
    ].join('\n'),
  )

  return NextResponse.json({ ok: true, codigo: code })
}
