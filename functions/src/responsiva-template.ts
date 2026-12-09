// Contrato puro compartido por el editor Angular y la validación de la callable.
// Puntos de una hoja carta, compartidos por el renderizador y la muestra escalable.
export const paperSpacing = {
  beforeTitle: 14,
  afterTitle: 8,
  handwriting: 36,
  afterRule: 6,
  betweenLines: 5,
} as const;
export const sections = {
  encabezado: 'Encabezado',
  recepcion: 'Declaración de recepción',
  descripcion: 'Título de la descripción',
  responsabilidades: 'Responsabilidades',
  perdidas: 'Pérdidas, robo o daños',
  observaciones: 'Observaciones',
  despedida: 'Despedida',
  pie: 'Pie de página',
};
export const variables = ['receptor', 'placa', 'modelo', 'area', 'fechaEntrega', 'valor'] as const;
export type BlockKey = keyof typeof sections;
export const blockKeys = Object.keys(sections) as BlockKey[];
export const alignments = ['left', 'center', 'right', 'justify'];
export const fonts = ['Arial', 'Georgia', 'Verdana', 'Times New Roman'];
export const dates = ['dd/MM/yyyy', 'dd-MM-yyyy', 'largo'];
export const currencies = ['MXN', 'USD', 'EUR'];
export const optionalFields = {
  serie: 'Número de serie',
  valor: 'Precio de compra',
  imagen: 'Imagen del equipo',
  accesorios: 'Accesorios',
  observaciones: 'Observaciones',
};
export const signerKeys = ['otorgante', 'vistoBueno'] as const;
export interface Series {
  prefijo: string;
  digitos: number;
  corte: number | null;
}
export interface Signer {
  id: string;
  nombre: string;
  cargo: string;
  etiqueta: string;
}
export interface Block {
  texto: string;
  alineacion: string;
}
export function newTemplate() {
  const block = (texto: string, alineacion = 'left'): Block => ({ texto, alineacion });
  const signer = (etiqueta: string): Signer => ({ id: '', nombre: '', cargo: '', etiqueta });
  const serie: Series = { prefijo: 'TUP-SIS-', digitos: 3, corte: null };
  return {
    identidad: {
      institucion: 'Tecnológico Universitario Playacar',
      razonSocial: '',
      direccion: '',
      ciudad: 'Playa del Carmen',
      estado: 'Quintana Roo',
      moneda: 'MXN',
      fecha: 'dd/MM/yyyy',
    },
    logo: '',
    textos: {
      encabezado: block('**Responsiva de equipo**', 'center'),
      recepcion: block(
        'Yo, {{receptor}}, hago constar que recibí el equipo descrito a continuación para el desempeño de mis funciones.',
        'justify',
      ),
      descripcion: block('**Descripción del equipo o herramienta**'),
      responsabilidades: block(
        'Me comprometo a cuidar el equipo y utilizarlo exclusivamente para las actividades institucionales.',
        'justify',
      ),
      perdidas: block(
        'Informaré de inmediato cualquier pérdida, robo o daño del equipo.',
        'justify',
      ),
      observaciones: block(''),
      despedida: block('Atentamente', 'center'),
      pie: block('', 'center'),
    },
    receptor: 'Receptor',
    otorgante: signer('Otorgante'),
    vistoBueno: signer('Vo. Bo.'),
    diseno: {
      fuente: 'Arial',
      puntos: 11,
      margen: 18,
      espaciado: 8,
      anchoLogo: 28,
      alineacionLogo: 'center',
      anchoImagen: 22,
      firmas: 'columnas',
    },
    mostrar: { serie: true, valor: true, imagen: true, accesorios: true, observaciones: true },
    serie,
  };
}
export type Template = ReturnType<typeof newTemplate>;
export function nextFolio(s: Series) {
  if (
    !Number.isSafeInteger(s.corte) ||
    s.corte === null ||
    s.corte < 0 ||
    s.corte >= 999999999999 ||
    !Number.isInteger(s.digitos) ||
    s.digitos < 1 ||
    s.digitos > 12 ||
    !/^[A-Z][A-Z0-9-]{0,18}-$/u.test(s.prefijo)
  )
    return '';
  return s.prefijo + String(s.corte + 1).padStart(s.digitos, '0');
}
export function seriesChange(s: Series, active: Series | null) {
  return (
    !active ||
    s.prefijo !== active.prefijo ||
    s.digitos !== active.digitos ||
    s.corte !== active.corte
  );
}
export function templateProblem(t: Template, publish: boolean): string {
  const i = t.identidad,
    d = t.diseno;
  if (
    !dates.includes(i.fecha) ||
    !currencies.includes(i.moneda) ||
    Object.values(i).some((v) => v.length > 200)
  )
    return 'Revise la identidad, la fecha y la moneda.';
  if (publish && Object.values(i).some((v) => !v.trim()))
    return 'Complete la identidad institucional antes de publicar.';
  for (const key of blockKeys) {
    const block = t.textos[key];
    if (
      !alignments.includes(block.alineacion) ||
      block.texto.length > 2000 ||
      /[{}]/u.test(
        block.texto.replace(/\{\{(receptor|placa|modelo|area|fechaEntrega|valor)\}\}/gu, ''),
      )
    )
      return 'Revise las variables y el formato de «' + sections[key] + '».';
  }
  if (
    publish &&
    ['recepcion', 'descripcion', 'responsabilidades'].some(
      (k) => !t.textos[k as BlockKey].texto.trim(),
    )
  )
    return 'Complete la recepción, la descripción y las responsabilidades.';
  if (t.receptor.length > 60 || (publish && !t.receptor.trim()))
    return 'Revise la etiqueta del receptor.';
  for (const k of signerKeys) {
    const s = t[k];
    if (
      s.etiqueta.length > 60 ||
      s.cargo.length > 120 ||
      s.id.length > 1500 ||
      s.nombre.length > 250 ||
      !s.id !== !s.nombre ||
      (publish && Object.values(s).some((v) => !v.trim()))
    )
      return 'Seleccione a los firmantes y complete cargos y etiquetas.';
  }
  const range = (x: number, min: number, max: number) =>
    Number.isInteger(x) && x >= min && x <= max;
  if (
    !fonts.includes(d.fuente) ||
    !alignments.slice(0, 3).includes(d.alineacionLogo) ||
    !['filas', 'columnas'].includes(d.firmas) ||
    !range(d.puntos, 9, 14) ||
    !range(d.margen, 10, 30) ||
    !range(d.espaciado, 0, 20) ||
    !range(d.anchoLogo, 10, 60) ||
    !range(d.anchoImagen, 10, 45)
  )
    return 'Revise los valores de diseño.';
  if (!nextFolio({ ...t.serie, corte: t.serie.corte ?? 0 }))
    return 'Use un prefijo en mayúsculas terminado en guion, de 1 a 12 dígitos y un corte válido.';
  if (publish && t.serie.corte === null) return 'Indique el último número conciliado en Folios.';
  return '';
}
