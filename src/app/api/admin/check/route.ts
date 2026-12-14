import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Verifica si el usuario ya está autenticado por la cookie hei_admin (login con contraseña).
// La cabecera Remote-Email ya no se acepta (2026-12-14): cualquiera podía enviarla.
// Si no está autenticado, el propio proxy.ts responde 401 antes de llegar aquí.
export async function GET(req: NextRequest) {
  const adminKey = process.env.ADMIN_API_KEY;
  const cookie = req.cookies.get('hei_admin')?.value;
  if (adminKey && cookie === adminKey) {
    return NextResponse.json({ ok: true, user: null });
  }
  return NextResponse.json({ ok: false }, { status: 401 });
}
