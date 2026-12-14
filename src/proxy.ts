import { NextRequest, NextResponse } from 'next/server';

// Gate admin: key por header x-admin-key (scripts/Harry), cookie hei_admin (login con
// contraseña) o query ?key= (compat).
// Sin ADMIN_API_KEY configurada falla cerrado: nunca volver al fallback público.
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Dominio de marca ALUNA: alunacampestre.com (+ www) sirve la landing en su raíz
  // SIN cambiar la URL (rewrite interno a /aluna). El resto de rutas pasa igual.
  const host = req.headers.get('host') || '';
  if (pathname === '/' && (host === 'alunacampestre.com' || host === 'www.alunacampestre.com')) {
    return NextResponse.rewrite(new URL('/aluna', req.url));
  }
  // Posicionar el dominio de marca: hayexperiencia.com/aluna -> 301 a alunacampestre.com.
  if (pathname === '/aluna' && (host === 'hayexperiencia.com' || host === 'www.hayexperiencia.com')) {
    const dest = new URL('https://alunacampestre.com/');
    dest.search = req.nextUrl.search;
    return NextResponse.redirect(dest, 301);
  }

  const adminKey = process.env.ADMIN_API_KEY;

  // La vía «Remote-Email» (inicio automático desde la intranet con Authelia) se retiró el
  // 2026-12-14: la intranet ya no existe y cualquiera podía enviar esa cabecera y recibir la
  // cookie de administrador. Solo vale la clave (x-admin-key, cookie hei_admin o ?key=).

  // (2) Gate clásico de las APIs admin.
  if (!pathname.startsWith('/api/admin') || pathname === '/api/admin/login') {
    return NextResponse.next();
  }
  const provided =
    req.headers.get('x-admin-key') ??
    req.cookies.get('hei_admin')?.value ??
    req.nextUrl.searchParams.get('key');

  if (!adminKey || provided !== adminKey) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.next();
}

export const config = { matcher: ['/', '/aluna', '/admin/:path*', '/api/admin/:path*'] };
