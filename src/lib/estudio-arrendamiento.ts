/**
 * Solicitud de estudio de arrendamiento: sociedad arrendataria + coarrendatarios.
 *
 * Este archivo es isomorfo: el formulario lo usa para pintar los campos y la API lo usa
 * para validar. Un campo nuevo se agrega aquí y queda en los dos lados.
 * Los datos del inmueble NO se piden: los diligencia la inmobiliaria.
 */

export type FieldType = 'text' | 'email' | 'tel' | 'date' | 'money' | 'number' | 'select' | 'textarea'

export interface Field {
  key: string
  label: string
  type: FieldType
  required?: boolean
  options?: { value: string; label: string }[]
  /** columnas que ocupa en una grilla de 4 */
  span?: 1 | 2 | 3 | 4
  help?: string
}

const opt = (...pairs: [string, string][]) => pairs.map(([value, label]) => ({ value, label }))

export const TIPOS_DOCUMENTO = opt(['CC', 'Cédula de ciudadanía'], ['CE', 'Cédula de extranjería'], ['PA', 'Pasaporte'], ['PPT', 'Permiso por protección temporal'])

export const SOCIEDAD_FIELDS: Field[] = [
  { key: 'estado', label: 'Estado de la sociedad', type: 'select', required: true, span: 2,
    options: opt(['constituida', 'Constituida y registrada en Cámara de Comercio'], ['en_constitucion', 'En proceso de constitución']) },
  { key: 'tipoSociedad', label: 'Tipo de sociedad', type: 'select', required: true, span: 2,
    options: opt(['SAS', 'S.A.S.'], ['LTDA', 'Limitada'], ['SA', 'S.A.'], ['OTRA', 'Otra']) },
  { key: 'razonSocial', label: 'Razón social', type: 'text', required: true, span: 3 },
  { key: 'nit', label: 'NIT', type: 'text', span: 1, help: 'Si está en constitución, déjelo vacío.' },
  { key: 'fechaConstitucion', label: 'Fecha de constitución', type: 'date', span: 1 },
  { key: 'matricula', label: 'Matrícula mercantil', type: 'text', span: 1 },
  { key: 'capitalPagado', label: 'Capital pagado o por aportar', type: 'money', required: true, span: 2 },
  { key: 'actividad', label: 'Actividad económica de la sociedad', type: 'text', required: true, span: 3 },
  { key: 'ciiu', label: 'Código CIIU', type: 'text', span: 1 },
  { key: 'direccion', label: 'Dirección de notificación', type: 'text', required: true, span: 2 },
  { key: 'municipio', label: 'Municipio', type: 'text', required: true, span: 1 },
  { key: 'telefono', label: 'Teléfono', type: 'tel', required: true, span: 1 },
  { key: 'email', label: 'Correo de notificación', type: 'email', required: true, span: 2 },
  { key: 'ingresosEsperados', label: 'Ingresos mensuales esperados', type: 'money', required: true, span: 2 },
  { key: 'banco', label: 'Banco y tipo de cuenta de la sociedad', type: 'text', span: 2 },
  { key: 'empleados', label: 'Empleados previstos', type: 'number', span: 2 },
]

export const REPRESENTANTE_FIELDS: Field[] = [
  { key: 'nombre', label: 'Nombres y apellidos', type: 'text', required: true, span: 2 },
  { key: 'tipoDocumento', label: 'Tipo de documento', type: 'select', required: true, span: 1, options: TIPOS_DOCUMENTO },
  { key: 'documento', label: 'Número de documento', type: 'text', required: true, span: 1 },
  { key: 'cargo', label: 'Cargo', type: 'text', required: true, span: 1 },
  { key: 'celular', label: 'Celular', type: 'tel', required: true, span: 1 },
  { key: 'email', label: 'Correo electrónico', type: 'email', required: true, span: 2 },
]

export const SOCIO_FIELDS: Field[] = [
  { key: 'nombre', label: 'Nombre o razón social', type: 'text', required: true, span: 2 },
  { key: 'documento', label: 'Documento o NIT', type: 'text', required: true, span: 1 },
  { key: 'participacion', label: 'Participación (%)', type: 'number', required: true, span: 1 },
]

export const COARRENDATARIO_GROUPS: { title: string; fields: Field[] }[] = [
  {
    title: 'Datos personales',
    fields: [
      { key: 'nombre', label: 'Nombres y apellidos', type: 'text', required: true, span: 2 },
      { key: 'tipoDocumento', label: 'Tipo de documento', type: 'select', required: true, span: 1, options: TIPOS_DOCUMENTO },
      { key: 'documento', label: 'Número de documento', type: 'text', required: true, span: 1 },
      { key: 'fechaExpedicion', label: 'Fecha de expedición', type: 'date', required: true, span: 1 },
      { key: 'lugarExpedicion', label: 'Lugar de expedición', type: 'text', required: true, span: 1 },
      { key: 'fechaNacimiento', label: 'Fecha de nacimiento', type: 'date', required: true, span: 1 },
      { key: 'estadoCivil', label: 'Estado civil', type: 'select', required: true, span: 1,
        options: opt(['soltero', 'Soltero(a)'], ['casado', 'Casado(a)'], ['union_libre', 'Unión libre'], ['separado', 'Separado(a) o divorciado(a)'], ['viudo', 'Viudo(a)']) },
      { key: 'direccion', label: 'Dirección de residencia', type: 'text', required: true, span: 2 },
      { key: 'municipio', label: 'Municipio', type: 'text', required: true, span: 1 },
      { key: 'personasACargo', label: 'Personas a cargo', type: 'number', span: 1 },
      { key: 'vivienda', label: 'La vivienda donde reside es', type: 'select', required: true, span: 1,
        options: opt(['propia', 'Propia'], ['arrendada', 'Arrendada'], ['familiar', 'Familiar']) },
      { key: 'tiempoVivienda', label: 'Tiempo en esa vivienda', type: 'text', span: 1 },
      { key: 'celular', label: 'Celular', type: 'tel', required: true, span: 1 },
      { key: 'email', label: 'Correo electrónico', type: 'email', required: true, span: 1 },
      { key: 'participacion', label: 'Participación en la sociedad (%)', type: 'number', span: 2 },
      { key: 'cargoSociedad', label: 'Cargo en la sociedad', type: 'text', span: 2 },
    ],
  },
  {
    title: 'Actividad económica',
    fields: [
      { key: 'tipoIngreso', label: 'Tipo de ingreso', type: 'select', required: true, span: 2,
        options: opt(['empleado', 'Empleado'], ['independiente', 'Independiente'], ['rentista', 'Rentista de capital'], ['pensionado', 'Pensionado']) },
      { key: 'empresa', label: 'Empresa o actividad', type: 'text', required: true, span: 2 },
      { key: 'cargo', label: 'Cargo u oficio', type: 'text', required: true, span: 2 },
      { key: 'antiguedad', label: 'Antigüedad', type: 'text', required: true, span: 2 },
      { key: 'telEmpresa', label: 'Teléfono de la empresa', type: 'tel', span: 2 },
      { key: 'dirEmpresa', label: 'Dirección de la empresa', type: 'text', span: 2 },
    ],
  },
  {
    title: 'Información financiera mensual',
    fields: [
      { key: 'ingresosFijos', label: 'Ingresos fijos', type: 'money', required: true, span: 1 },
      { key: 'otrosIngresos', label: 'Otros ingresos', type: 'money', span: 1 },
      { key: 'egresos', label: 'Total egresos', type: 'money', required: true, span: 1 },
      { key: 'cuotasCreditos', label: 'Cuotas de créditos', type: 'money', span: 1 },
      { key: 'inmuebles', label: 'Bienes inmuebles (dirección y matrícula)', type: 'textarea', span: 2 },
      { key: 'vehiculos', label: 'Vehículos (marca y placa)', type: 'textarea', span: 2 },
      { key: 'banco', label: 'Banco y tipo de cuenta', type: 'text', span: 4 },
    ],
  },
]

export const REFERENCIA_TIPOS = [
  { key: 'familiar', label: 'Referencia familiar' },
  { key: 'personal', label: 'Referencia personal' },
  { key: 'comercial', label: 'Referencia comercial o de arrendamiento anterior' },
] as const

export const REFERENCIA_FIELDS: Field[] = [
  { key: 'nombre', label: 'Nombre', type: 'text', required: true, span: 2 },
  { key: 'relacion', label: 'Parentesco o relación', type: 'text', required: true, span: 1 },
  { key: 'celular', label: 'Celular', type: 'tel', required: true, span: 1 },
]

/** Textos que el solicitante acepta. Se guarda la versión junto con la solicitud. */
export const AUTORIZACIONES_VERSION = '2026-11-27'
export const AUTORIZACIONES = [
  {
    key: 'consulta',
    title: 'Consulta y reporte de información',
    text: 'Autorizamos de manera previa, expresa e irrevocable a Gabriel Jaime Ramírez Gómez y a Hay Experiencia S.A.S., a la compañía afianzadora que contraten y a quien represente sus derechos, para consultar, solicitar, procesar, reportar y divulgar ante los operadores de información y centrales de riesgo, y en las demás bases de datos públicas o privadas de verificación, nuestra información de identificación, financiera, crediticia y comercial. Esta autorización tiene por fin el estudio de esta solicitud y, si se celebra el contrato, su ejecución durante su vigencia y mientras existan obligaciones a nuestro cargo, conforme a la Ley 1266 de 2008.',
  },
  {
    key: 'datos',
    title: 'Tratamiento de datos personales',
    text: 'Autorizamos el tratamiento de los datos personales suministrados en este formulario y sus anexos, conforme a la Ley 1581 de 2012, para verificar la identidad, evaluar la capacidad de pago, celebrar y ejecutar el contrato de arrendamiento y gestionar el afianzamiento y el cobro de las obligaciones que de él se deriven. Conocemos nuestros derechos a conocer, actualizar, rectificar y suprimir la información, que podemos ejercer en el correo gerencia@hayexperiencia.com.',
  },
  {
    key: 'origen',
    title: 'Origen de fondos y veracidad',
    text: 'Declaramos que los recursos con los que se pagarán las obligaciones del contrato provienen de actividades lícitas y que no estamos incluidos en listas de control por lavado de activos o financiación del terrorismo. Declaramos que la información y los documentos entregados son verdaderos y completos. Cualquier inexactitud faculta al arrendador para rechazar la solicitud o dar por terminado el contrato.',
  },
  {
    key: 'alcance',
    title: 'Alcance del estudio',
    text: 'La recepción de este formulario y de los documentos no constituye aprobación ni obliga al arrendador a celebrar el contrato. La decisión se comunicará por escrito. La información se tratará de forma confidencial y solo se usará para los fines aquí descritos.',
  },
] as const

export const MIN_COARRENDATARIOS = 1
export const MAX_COARRENDATARIOS = 3
export const MAX_SOCIOS = 6

export type Obj = Record<string, string>
export interface Solicitud {
  sociedad: Obj
  representante: Obj
  socios: Obj[]
  coarrendatarios: { datos: Obj; referencias: Record<string, Obj> }[]
  autorizaciones: Record<string, boolean>
}

export const COARRENDATARIO_FIELDS: Field[] = COARRENDATARIO_GROUPS.flatMap(g => g.fields)

// ---------------------------------------------------------------- validación

const MAX_LEN: Record<FieldType, number> = {
  text: 200, email: 200, tel: 30, date: 10, money: 20, number: 6, select: 40, textarea: 600,
}

function clean(v: unknown, max: number): string {
  if (typeof v !== 'string' && typeof v !== 'number') return ''
  return String(v).replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, max)
}

/** Devuelve el error del campo o null. `v` ya viene limpio. */
export function fieldError(f: Field, v: string): string | null {
  if (!v) return f.required ? 'Campo obligatorio' : null
  switch (f.type) {
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? null : 'Correo no válido'
    case 'tel': {
      const d = v.replace(/\D/g, '')
      return d.length >= 7 && d.length <= 12 ? null : 'Teléfono no válido'
    }
    case 'date': {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'Fecha no válida'
      const t = Date.parse(v + 'T00:00:00Z')
      return Number.isNaN(t) ? 'Fecha no válida' : null
    }
    case 'money':
      return /^\d{1,13}$/.test(v.replace(/[.,\s$]/g, '')) ? null : 'Valor no válido'
    case 'number':
      return /^\d{1,3}([.,]\d{1,2})?$/.test(v) ? null : 'Número no válido'
    case 'select':
      return f.options?.some(o => o.value === v) ? null : 'Opción no válida'
    default:
      return null
  }
}

function pick(raw: unknown, fields: Field[], prefix: string, errors: Record<string, string>): Obj {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const out: Obj = {}
  for (const f of fields) {
    let v = clean(src[f.key], MAX_LEN[f.type])
    if (f.type === 'money' && v) v = v.replace(/[.,\s$]/g, '')
    const err = fieldError(f, v)
    if (err) errors[`${prefix}.${f.key}`] = err
    if (v) out[f.key] = v
  }
  return out
}

/** Valida y normaliza la solicitud completa. Solo conserva claves conocidas. */
export function validarSolicitud(raw: unknown): { data: Solicitud | null; errors: Record<string, string> } {
  const errors: Record<string, string> = {}
  const body = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}

  const sociedad = pick(body.sociedad, SOCIEDAD_FIELDS, 'sociedad', errors)
  if (sociedad.estado === 'constituida' && !sociedad.nit) errors['sociedad.nit'] = 'Obligatorio si la sociedad ya está constituida'

  const representante = pick(body.representante, REPRESENTANTE_FIELDS, 'representante', errors)

  const sociosRaw = Array.isArray(body.socios) ? body.socios.slice(0, MAX_SOCIOS) : []
  const socios = sociosRaw.map((s, i) => pick(s, SOCIO_FIELDS, `socios.${i}`, errors))
  if (socios.length === 0) errors['socios'] = 'Indique al menos un socio'

  const coRaw = Array.isArray(body.coarrendatarios) ? body.coarrendatarios : []
  if (coRaw.length < MIN_COARRENDATARIOS || coRaw.length > MAX_COARRENDATARIOS) {
    errors['coarrendatarios'] = `Debe registrar entre ${MIN_COARRENDATARIOS} y ${MAX_COARRENDATARIOS} coarrendatarios`
  }
  const coarrendatarios = coRaw.slice(0, MAX_COARRENDATARIOS).map((c, i) => {
    const src = c && typeof c === 'object' ? (c as Record<string, unknown>) : {}
    const datos = pick(src.datos, COARRENDATARIO_FIELDS, `coarrendatarios.${i}.datos`, errors)
    const refsSrc = src.referencias && typeof src.referencias === 'object' ? (src.referencias as Record<string, unknown>) : {}
    const referencias: Record<string, Obj> = {}
    for (const t of REFERENCIA_TIPOS) {
      referencias[t.key] = pick(refsSrc[t.key], REFERENCIA_FIELDS, `coarrendatarios.${i}.referencias.${t.key}`, errors)
    }
    return { datos, referencias }
  })

  const autSrc = body.autorizaciones && typeof body.autorizaciones === 'object' ? (body.autorizaciones as Record<string, unknown>) : {}
  const autorizaciones: Record<string, boolean> = {}
  for (const a of AUTORIZACIONES) {
    autorizaciones[a.key] = autSrc[a.key] === true
    if (!autorizaciones[a.key]) errors[`autorizaciones.${a.key}`] = 'Debe aceptar esta autorización'
  }

  if (Object.keys(errors).length > 0) return { data: null, errors }
  return { data: { sociedad, representante, socios, coarrendatarios, autorizaciones }, errors }
}
