import { describe, it, expect } from 'vitest'
import { validarSolicitud, AUTORIZACIONES } from './estudio-arrendamiento'

const persona = (n: string) => ({
  datos: {
    nombre: `Persona ${n}`, tipoDocumento: 'CC', documento: '1036000000', fechaExpedicion: '2010-05-01',
    lugarExpedicion: 'Marinilla', fechaNacimiento: '1990-01-01', estadoCivil: 'casado', direccion: 'Cra 30 # 1-2',
    municipio: 'Marinilla', vivienda: 'propia', celular: '300 123 4567', email: `p${n}@correo.com`,
    tipoIngreso: 'independiente', empresa: 'Comercio', cargo: 'Dueño', antiguedad: '5 años',
    ingresosFijos: '8.000.000', egresos: '3000000',
  },
  referencias: Object.fromEntries(['familiar', 'personal', 'comercial'].map(t => [t, { nombre: 'Ref', relacion: 'Amigo', celular: '3001112233' }])),
})

const valida = () => ({
  sociedad: {
    estado: 'en_constitucion', tipoSociedad: 'SAS', razonSocial: 'Ejemplo S.A.S.', capitalPagado: '50000000',
    actividad: 'Restaurante', direccion: 'Calle 1', municipio: 'Marinilla', telefono: '3001234567',
    email: 'socios@ejemplo.com', ingresosEsperados: '30000000',
  },
  representante: { nombre: 'Ana Pérez', tipoDocumento: 'CC', documento: '123', cargo: 'Gerente', celular: '3001234567', email: 'ana@ejemplo.com' },
  socios: [{ nombre: 'Ana Pérez', documento: '123', participacion: '50' }],
  coarrendatarios: [persona('1'), persona('2')],
  autorizaciones: Object.fromEntries(AUTORIZACIONES.map(a => [a.key, true])),
})

describe('validarSolicitud', () => {
  it('acepta una solicitud completa y normaliza montos', () => {
    const { data, errors } = validarSolicitud(valida())
    expect(errors).toEqual({})
    expect(data!.coarrendatarios[0].datos.ingresosFijos).toBe('8000000')
  })

  it('descarta claves desconocidas', () => {
    const body = valida() as Record<string, unknown>
    ;(body.sociedad as Record<string, string>).inyectado = 'x'
    const { data } = validarSolicitud(body)
    expect(data!.sociedad).not.toHaveProperty('inyectado')
  })

  it('exige NIT si la sociedad está constituida', () => {
    const body = valida()
    body.sociedad.estado = 'constituida'
    expect(validarSolicitud(body).errors['sociedad.nit']).toBeTruthy()
  })

  it('rechaza autorizaciones sin aceptar, correo inválido y opción fuera de lista', () => {
    const body = valida()
    body.autorizaciones.consulta = false
    body.representante.email = 'no-es-correo'
    body.coarrendatarios[1].datos.vivienda = 'castillo'
    const { data, errors } = validarSolicitud(body)
    expect(data).toBeNull()
    expect(errors['autorizaciones.consulta']).toBeTruthy()
    expect(errors['representante.email']).toBeTruthy()
    expect(errors['coarrendatarios.1.datos.vivienda']).toBeTruthy()
  })

  it('limita el número de coarrendatarios', () => {
    const body = valida()
    body.coarrendatarios = [persona('1'), persona('2'), persona('3'), persona('4')]
    expect(validarSolicitud(body).errors.coarrendatarios).toBeTruthy()
    expect(validarSolicitud({}).data).toBeNull()
  })
})
