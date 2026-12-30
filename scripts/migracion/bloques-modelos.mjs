// Plan en memoria. No autoriza ni abre conexiones a ningún entorno.
import { check, digest } from './core.mjs';
import { simulateModels } from './modelos.mjs';

export async function modelBlocks(altas, initial) {
  check(Array.isArray(altas) && altas.length > 0, 'Lote vacío');
  const rows = altas.map(
    ({ unidad: source, datos: { nombre, modeloNo, categoriaId, fabricanteId, notas } }) => ({
      source,
      input: { nombre, modeloNo, categoriaId, fabricanteId, notas },
    }),
  );
  const { proposals, links, review } = await simulateModels(rows, initial);
  check(
    !links.length && !review.length && proposals.length === altas.length,
    'Lote con coincidencias o conflictos',
  );
  const entries = proposals.map(({ source: unidad, id: idPropuesto, key, draft }, i) => {
    const expected = {
      unidad,
      idPropuesto,
      datos: { ...draft, activo: true },
      reserva: { ...key, modeloId: idPropuesto },
    };
    check(digest(expected) === digest(altas[i]), 'Diferencia de unidad, datos o reserva');
    return expected;
  });
  const blocks = [];
  for (let i = 0; i < entries.length; i += 100)
    blocks.push({ body: { module: 'modelos', offset: i, entries: entries.slice(i, i + 100) } });
  return blocks;
}

// El adaptador entrega documentos canónicos ordenados con sus versiones y padres.
// Una relectura incierta solo puede corresponder a dos cortes exactos del mismo bloque.
export function classifyModelBlock(plan, snapshot) {
  const { before, after, entries, offset } = plan.body;
  const hash = digest(snapshot);
  check(before && after && before !== after, 'Cortes de bloque inválidos');
  if (hash === before) return { state: 'before', confirmed: offset };
  check(hash === after, 'Corte parcial o ajeno al lote');
  return { state: 'after', confirmed: offset + entries.length };
}

export function resumeIndex(blocks, receipts) {
  check(receipts.length <= blocks.length, 'Exceso de confirmaciones');
  for (const [i, r] of receipts.entries()) {
    const { offset, entries } = blocks[i].body;
    check(
      r.index === i &&
        r.offset === offset &&
        r.count === entries.length &&
        r.units === digest(entries) &&
        r.versions?.length === entries.length * 2 &&
        r.versions.every((v) => typeof v === 'string' && !!v.trim()),
      'Confirmación fuera de secuencia o sin versiones',
    );
  }
  return receipts.length;
}
