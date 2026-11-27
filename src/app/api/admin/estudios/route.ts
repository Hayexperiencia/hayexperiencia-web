import { NextRequest, NextResponse } from 'next/server'
import { getAdminPool, checkAdminAuth, jsonError } from '@/lib/admin-db'

const ESTADOS = ['recibida', 'en_estudio', 'aprobada', 'rechazada', 'archivada']

// Lista las solicitudes de estudio de arrendamiento (datos sensibles: sin caché).
export async function GET(req: NextRequest) {
  const denied = checkAdminAuth(req)
  if (denied) return denied
  try {
    const pool = await getAdminPool()
    const { rows } = await pool.query(
      `SELECT id, codigo, created_at, razon_social, nit, email, payload, autorizaciones_version,
              ip, estado, notas
         FROM hei_estudios_arrendamiento
        ORDER BY created_at DESC
        LIMIT 200`,
    )
    return NextResponse.json({ items: rows }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    console.error('admin estudios GET:', e)
    return jsonError('No se pudieron leer las solicitudes')
  }
}

// Cambia estado y notas de una solicitud.
export async function PATCH(req: NextRequest) {
  const denied = checkAdminAuth(req)
  if (denied) return denied
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return jsonError('JSON inválido', 400)
  }
  const id = Number(body.id)
  const estado = typeof body.estado === 'string' ? body.estado : null
  const notas = typeof body.notas === 'string' ? body.notas.slice(0, 4000) : null
  if (!Number.isInteger(id) || id <= 0) return jsonError('id inválido', 400)
  if (estado && !ESTADOS.includes(estado)) return jsonError('estado inválido', 400)
  try {
    const pool = await getAdminPool()
    const { rowCount } = await pool.query(
      `UPDATE hei_estudios_arrendamiento
          SET estado = COALESCE($2, estado), notas = COALESCE($3, notas)
        WHERE id = $1`,
      [id, estado, notas],
    )
    if (!rowCount) return jsonError('No existe', 404)
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('admin estudios PATCH:', e)
    return jsonError('No se pudo actualizar')
  }
}
