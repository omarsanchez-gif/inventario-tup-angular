import { blockKeys, type Template } from '../../../../functions/src/responsiva-template';

export function sample(t: Template) {
  const i = t.identidad;
  const fechaEntrega =
    i.fecha === 'largo'
      ? '8 de diciembre de 2026'
      : i.fecha === 'dd-MM-yyyy'
        ? '08-12-2026'
        : '08/12/2026';
  const valor = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: i.moneda,
    currencyDisplay: 'code',
  }).format(8700);
  const data = {
    receptor: 'María Ejemplo',
    placa: 'DEMO-001',
    modelo: 'Portátil 14″',
    area: 'Sistemas',
    fechaEntrega,
    valor,
  };
  const blocks = blockKeys.map((key) => {
    const text = t.textos[key];
    const lines = text.texto.split('\n').map((line) => ({
      bullet: line.startsWith('- '),
      parts: line
        .replace(/^- /u, '')
        .split(/(\*\*[^*]+\*\*|_[^_]+_)/gu)
        .filter(Boolean)
        .map((part) => {
          const bold = part.startsWith('**') && part.endsWith('**') && part.length > 4;
          const italic = part.startsWith('_') && part.endsWith('_') && part.length > 2;
          const raw = bold ? part.slice(2, -2) : italic ? part.slice(1, -1) : part;
          return {
            bold,
            italic,
            text: raw.replace(/\{\{(\w+)\}\}/gu, (token, k: string) =>
              Object.hasOwn(data, k) ? data[k as keyof typeof data] : token,
            ),
          };
        }),
    }));
    return {
      key,
      align: text.alineacion,
      lines,
      show: !!text.texto.trim() && (key !== 'observaciones' || t.mostrar.observaciones),
    };
  });
  return { ...data, blocks };
}
