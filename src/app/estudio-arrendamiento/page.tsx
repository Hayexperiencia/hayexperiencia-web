import type { Metadata } from 'next'
import EstudioForm from '@/components/estudio/EstudioForm'

// Página privada: se comparte por enlace con el solicitante. No se indexa.
export const metadata: Metadata = {
  title: 'Solicitud de estudio de arrendamiento',
  description: 'Formulario para el estudio de arrendamiento de una sociedad y sus coarrendatarios.',
  robots: { index: false, follow: false },
}

export default function EstudioArrendamientoPage() {
  return (
    <div className="bg-gray-50 min-h-screen">
      <section className="bg-[var(--color-primary)] py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--color-accent)]">Arrendamiento de local comercial</p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-bold text-white leading-tight">
            Solicitud de estudio para persona jurídica y coarrendatarios
          </h1>
          <p className="mt-4 text-base text-gray-300 max-w-2xl">
            Diligencie los datos de la sociedad arrendataria y de cada coarrendatario. Los documentos de soporte se envían
            por separado al correo gerencia@hayexperiencia.com, según la lista que le compartimos.
          </p>
        </div>
      </section>
      <EstudioForm />
    </div>
  )
}
