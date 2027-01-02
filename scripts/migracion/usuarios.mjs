// Ensayo de 4.7. Trabaja sobre copias en memoria. No implementa un destino de escritura.
import { check, digest } from './core.mjs';

export const correo = (value) =>
  String(value ?? '')
    .trim()
    .toLowerCase();
const key = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .trim();
const institutional = (value) => /^[^\s@]+@tecplayacar\.edu\.mx$/u.test(value);

function unique(items, field) {
  const keys = items.map(field);
  check(
    keys.every(Boolean) && new Set(keys).size === keys.length,
    'Referencia ausente o duplicada',
  );
}

// Una coincidencia histórica nunca hereda el documento actual aunque coincida el buzón.
export function conciliar(origen, perfiles) {
  unique(origen, (x) => x.id);
  unique(perfiles, (x) => x.id);
  unique(perfiles, (x) => correo(x.correo));
  unique(
    perfiles.filter((x) => x.uid),
    (x) => x.uid,
  );
  return origen.map((x) => {
    const mail = correo(x.correo);
    const pares = origen.filter(
      (y) =>
        y.id !== x.id &&
        ((mail && correo(y.correo) === mail) || (key(x.nombre) && key(y.nombre) === key(x.nombre))),
    );
    const porCorreo = perfiles.find((p) => correo(p.correo) === mail);
    const estable = perfiles.filter(
      (p) =>
        (p.snipeId != null && String(p.snipeId) === String(x.id)) ||
        (p.snipeUserId != null && String(p.snipeUserId) === String(x.id)) ||
        (x.empleado &&
          [p.numeroEmpleado, p.empleadoId].some((num) => String(num) === String(x.empleado))),
    );
    const corroborado =
      porCorreo && [x.nombre, x.alias].some((n) => key(n) && key(n) === key(porCorreo.nombre));
    const conflicto =
      estable.some((p) => p !== porCorreo) ||
      perfiles.some((p) => p !== porCorreo && key(p.nombre) === key(x.nombre)) ||
      (porCorreo && !corroborado);
    const grupo = x.historico
      ? 'historia'
      : x.prueba
        ? 'prueba'
        : !institutional(mail)
          ? 'correo'
          : pares.length || conflicto
            ? 'duplicado'
            : x.revisar || !key(x.nombre)
              ? 'identidad'
              : porCorreo
                ? 'existente'
                : 'propuesta';
    return {
      origen: x.id,
      grupo,
      pares: pares.map((y) => y.id),
      destino: grupo === 'existente' ? porCorreo.id : null,
      candidato: !x.historico && !x.prueba && porCorreo ? porCorreo.id : null,
      corroborado: !!corroborado,
      conflicto,
    };
  });
}

// El estado laboral sigue siendo externo. Una fila hipotética nunca habilita acceso.
export function laboratorio(protegidos, propuestas) {
  unique(protegidos, (x) => x.id);
  unique(protegidos, (x) => correo(x.correo));
  unique(
    protegidos.filter((x) => x.uid),
    (x) => x.uid,
  );
  unique(propuestas, (x) => x.origen);
  unique(propuestas, (x) => correo(x.correo));
  check(protegidos.length + propuestas.length <= 500, 'Capacidad superada');
  const filas = propuestas.map((x) => {
    const mail = correo(x.correo);
    check(
      x.grupo === 'propuesta' &&
        Number.isSafeInteger(x.origen) &&
        x.origen > 0 &&
        key(x.nombre) &&
        institutional(mail) &&
        !protegidos.some((p) => correo(p.correo) === mail),
      'Alta no admisible',
    );
    return {
      origen: x.origen,
      nombre: x.nombre.trim(),
      correo: mail,
      uid: null,
      destino: null,
      rol: 'usuario',
      areaIds: [],
      permisos: { misResponsivas: ['ver'], misMantenimientos: ['ver'] },
    };
  });
  const original = structuredClone(protegidos),
    base = digest(original),
    lote = digest(filas);
  let altas = [],
    revision = 0;
  function corte() {
    return { base, lote, revision, altas: structuredClone(altas) };
  }
  function validar(c) {
    check(
      digest(protegidos) === base &&
        c.base === base &&
        c.lote === lote &&
        c.revision === revision &&
        digest(altas) === digest(c.altas),
      'Revisión incompatible',
    );
  }
  return {
    corte,
    avanzar(c, cuantas = filas.length) {
      validar(c);
      check(Number.isSafeInteger(cuantas) && cuantas >= 0, 'Tramo no válido');
      const paso = filas.slice(altas.length, altas.length + cuantas);
      if (paso.length) {
        altas = altas.concat(paso);
        revision++;
      }
      return paso.length;
    },
    recuperar(c) {
      check(
        digest(protegidos) === base &&
          c.base === base &&
          c.lote === lote &&
          revision === 0 &&
          Number.isSafeInteger(c.revision) &&
          c.revision >= 0 &&
          Array.isArray(c.altas) &&
          digest(c.altas) === digest(filas.slice(0, c.altas.length)),
        'Copia incompatible',
      );
      altas = structuredClone(c.altas);
      revision = c.revision;
    },
    revertir(c) {
      validar(c);
      altas = [];
      revision++;
      return digest(original) === base;
    },
    saldo() {
      return {
        base,
        lote,
        total: original.length + altas.length,
        altas: altas.length,
        margen: 500 - original.length - altas.length,
      };
    },
  };
}
