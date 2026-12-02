/* =====================================================================
   evaluador.js — lógica de la evaluación de calles
   Manual para evaluar calles seguras para ciclistas (Mapasin / Misión Cero).

   Qué hace:
   · Convierte cada levantamiento de Mapillary en un tramo entero (sin recortes ni filtros por empalme);
     la persona evaluadora los corta (dividir) y quita lo que sobre (eliminar) a mano.
   · Calcula el puntaje (0-105), el desglose por categoría y la clasificación.
   · Convierte todo al archivo evaluacion.js que lee el visor.

   Se usa desde index.html (window.Evaluador) y también se puede probar en Node.
   Cada dato lleva su origen: 'auto' (calculado), 'manual', 'sugerido' (calculado,
   pendiente de confirmar) o 'confirmado' (sugerido y confirmado por la persona).
   ===================================================================== */
(function (root) {
'use strict';
const RAD = Math.PI / 180;

// ---------- esquema de la evaluación ----------
// Clasificación según el puntaje total (se asigna solo con la evaluación completa).
const CLASES = [
  { k: 'biciamigable', titulo: 'Biciamigable', min: 75, color: '#2f9e8f' },
  { k: 'recomendable', titulo: 'Recomendable', min: 62, color: '#1b5e9b' },
  { k: 'precaucion', titulo: 'Con precaución', min: 45, color: '#e3a132' },
  { k: 'practica', titulo: 'Con práctica', min: 0, color: '#c1443c' }
];
// sin = «Sin evaluar»: ubicación ya clasificada (convencional), sin datos aún · sinclas = «Sin clasificar»: nada capturado, ni siquiera la ubicación.
const COLORES = { noeval: '#7f8c8d', proceso: '#8e6bbf', sin: '#000000', sinclas: '#000000', fuera: '#b7beba' };
const MAX_TOTAL = 105;

// Ubicaciones de la ciclovía. Las marcadas "noeval" invalidan la evaluación (se marcan "no evaluable").
const UBICACIONES = [
  { k: 'convencional', t: 'Convencional (sobre arroyo vial o trazo indep.)' },
  { k: 'camellon', t: 'Ciclovía de camellón', noeval: true },
  { k: 'banqueta', t: 'Ciclovía en banqueta', noeval: true },
  { k: 'elevada', t: 'Ciclovía elevada', noeval: true },
  { k: 'izquierda', t: 'Ciclovía al lado izquierdo', noeval: true }
];

// Campos de la evaluación. op: valor -> [etiqueta, puntos]; multi: se pueden marcar varias opciones.
const CAMPOS = [
  { k: 'tipo', cat: 'seguridad', sub: 'Infraestructura ciclista', t: 'Tipo de infraestructura', max: 30,
    op: { ciclovia: ['Ciclovía (con separación)', 30], ciclocarril: ['Ciclocarril (sin separación)', 15], compartido: ['Carril compartido', 7.5], busbici: ['Carril bus-bici', 7.5] } },
  { k: 'separacion', cat: null, t: 'Separación', sinPuntos: true,
    op: { amortiguamiento: ['Estacionamiento con amortiguamiento'], confinadores: ['Confinadores, segregadores, postes flexibles o bolardos'], barrera: ['Barrera permanente'], independiente: ['De trazo independiente'] } },
  { k: 'velocidad', cat: 'seguridad', sub: 'Velocidad', t: 'Velocidad', max: 30,
    op: { menor30: ['Menor a 30 km/h', 30], entre30y50: ['Entre 30 y 50 km/h', 15], mayor50: ['Mayor a 50 km/h', 7.5] } },
  { k: 'fachadas', cat: 'usabilidad', sub: 'Habitabilidad', t: 'Fachadas activas', max: 5,
    op: { si: ['Sí', 5], no: ['No', 0] } },
  { k: 'destinos', cat: 'usabilidad', sub: 'Habitabilidad', t: 'Destinos cercanos (200 m)', max: 5, multi: true,
    op: { hospital: ['Hospitales', 1], escuela: ['Escuelas', 1], comercio: ['Comercios', 1], parque: ['Parques o áreas verdes', 1], biciestacionamiento: ['Biciestacionamientos', 1] } },
  { k: 'actividad_nocturna', cat: 'usabilidad', sub: 'Vitalidad nocturna', t: 'Actividad nocturna', max: 5,
    op: { si: ['Sí', 5], no: ['No', 0] } },
  { k: 'alumbrado', cat: 'usabilidad', sub: 'Vitalidad nocturna', t: 'Alumbrado público', max: 5,
    op: { hay: ['Hay', 5], insuficiente: ['Insuficiente', 2.5], no_hay: ['No hay', 0] } },
  { k: 'convivencia', cat: 'usabilidad', sub: 'Convivencia vial', t: 'Tipo de vehículo con el que se convive', max: 5,
    op: { ligeros: ['Vehículos ligeros', 5], pesados: ['Vehículos pesados', 2.5] } },
  { k: 'arbolado', cat: 'confort', sub: 'Gestión del calor', t: 'Arbolado', max: 5,
    op: { hay: ['Hay', 5], insuficiente: ['Insuficiente', 2.5], no_hay: ['No hay', 0] } },
  { k: 'superficie', cat: 'confort', sub: 'Superficie de rodamiento', t: 'Superficie', max: 5,
    op: { concreto: ['Concreto', 5], asfalto: ['Asfalto', 5], estampado: ['Estampado', 3.75], adoquin: ['Adoquín', 3.75], empedrado: ['Empedrado', 1.25], terraceria: ['Terracería', 1.25] } },
  { k: 'obstaculos', cat: 'confort', sub: 'Obstáculos', t: 'Obstáculos', max: 10, multi: true,
    op: { alcantarilla: ['Alcantarilla vertical o diagonal', -2], acceso_inseguro: ['Accesos inseguros a predios', -2], ciclovia_invadida: ['Ciclovía invadida', -2], baches: ['Baches o en mal estado', -2], encharcamiento: ['Encharcamiento', -1] } },
  { k: 'estacionamiento', cat: 'confort', sub: 'Obstáculos', t: 'Orden del estacionamiento', sinPuntos: true,
    op: { ninguno: ['Sin estacionamiento', 0], amortiguamiento: ['Entre el arroyo vial y la ciclovía (amortiguamiento, no penaliza)', 0], lateral: ['Entre la ciclovía y la banqueta (penaliza −1)', -1] } }
];
const CAMPO = Object.fromEntries(CAMPOS.map((c) => [c.k, c]));
const CATEGORIAS = [
  { k: 'seguridad', t: 'Seguridad vial', max: 60 },
  { k: 'usabilidad', t: 'Usabilidad', max: 25 },
  { k: 'confort', t: 'Confort', max: 20 }
];
const ORIGENES = {
  auto: { icono: '⚙', t: 'Automático: calculado por el sistema' },
  manual: { icono: '✋', t: 'Manual: capturado por la persona evaluadora' },
  sugerido: { icono: '⚙?', t: 'Sugerido automáticamente, pendiente de confirmar' },
  confirmado: { icono: '⚙✓', t: 'Sugerido automáticamente y confirmado' }
};

// ---------- atajos de teclado (los edita el administrador aquí) ----------
// Solo funcionan con index.html?admin, con una ficha de tramo abierta y sin estar escribiendo en un cuadro de texto.
// Formato de cada tecla: la letra o símbolo en minúscula ('n', '?', '1'), o un nombre de tecla en minúscula
// ('delete', 'enter', 'arrowright'). Con Mayús: 'shift+n'. Deja '' para desactivar un atajo.
// Esc siempre cierra lo que esté abierto (campo activo, modo de división, visor) y no se puede cambiar.
const ATAJOS = {
  activos: true,                       // false = desactiva todos los atajos
  // Acciones directas sobre el tramo seleccionado.
  acciones: {
    siguiente: 'n',                    // ir al siguiente tramo pendiente (el más cercano)
    eliminar: 'x',                     // eliminar el tramo (pide confirmación; Enter confirma)
    dividir: 'd',                      // activar / cancelar el modo de dividir el tramo
    restaurar: 'r',                    // restaurar el tramo eliminado (línea rosa) que esté seleccionado
    deshacerEliminacion: 'z',          // deshacer la última eliminación
    confirmarSugerencias: 'c',         // confirmar todos los datos sugeridos del tramo
    darPorRevisados: 'h',              // dar por revisados los datos heredados de una división
    brocha: 'g',                       // copiar las propiedades del tramo y pegarlas en el siguiente tramo que se seleccione
    fuera: 'f',                        // marcar / desmarcar «La ciclovía ya no existe»
    sugerir: 'q',                      // «Sugerir en el tramo seleccionado»
    riesgo: 'k',                       // marcar / desmarcar «Riesgo de criminalidad» (muestra ⚠️ junto al tramo)
    nota: 'm',                         // escribir la nota del tramo (Esc para salir del cuadro)
    ayuda: '?'                         // mostrar / ocultar la lista de atajos
  },
  // Campos de la evaluación: la tecla ACTIVA el campo (se resalta) y luego se elige la opción con los números.
  // Las claves son las de CAMPOS más «infra» (infraestructura ciclista) y «ubicacion».
  campos: {
    infra: 'i', ubicacion: 'u', velocidad: 'v', fachadas: 'a', destinos: 't', actividad_nocturna: 'o',
    alumbrado: 'l', convivencia: 'y', arbolado: 'e', superficie: 's', obstaculos: 'b', estacionamiento: 'p'
  },
  // Con un campo activo: estas teclas eligen la 1.ª, 2.ª, 3.ª… opción (en campos de varias opciones la marcan o desmarcan).
  opciones: '123456789',
  // Con un campo activo: deja el campo «sin capturar» (o marca «Ninguno» en los de varias opciones).
  ninguno: '0'
};
const ATAJOS_ETIQUETAS = {
  siguiente: 'Siguiente tramo pendiente', eliminar: 'Eliminar tramo', dividir: 'Dividir tramo (Esc cancela)',
  restaurar: 'Restaurar tramo eliminado', deshacerEliminacion: 'Deshacer última eliminación',
  confirmarSugerencias: 'Confirmar datos sugeridos', darPorRevisados: 'Dar por revisados los datos heredados',
  brocha: 'Copiar propiedades (pegar en el siguiente tramo)', fuera: '«La ciclovía ya no existe»', riesgo: '«Riesgo de criminalidad»', sugerir: 'Sugerir en el tramo seleccionado', nota: 'Escribir la nota', ayuda: 'Mostrar / ocultar esta ayuda'
};
// Devuelve la lista de problemas de configuración (teclas repetidas).
function validarAtajos() {
  const vistas = new Map(), prob = [];
  const ver = (k, n) => { if (!k) return; if (k === 'escape') prob.push(`«${n}»: Esc está reservada`); else if (vistas.has(k)) prob.push(`«${k}» se usa en «${vistas.get(k)}» y en «${n}»`); else vistas.set(k, n); };
  for (const [n, k] of Object.entries(ATAJOS.acciones)) ver(k, n);
  for (const [n, k] of Object.entries(ATAJOS.campos)) ver(k, 'campo ' + n);
  for (const k of String(ATAJOS.opciones)) ver(k, 'opción ' + k);
  ver(ATAJOS.ninguno, 'ninguno');
  return prob;
}

// ---------- puntaje, estado y clasificación ----------
const dato = (t, k) => (t && t.datos && t.datos[k] ? t.datos[k].v : undefined);
const tiene = (v) => v !== undefined && v !== null && v !== '';
// Un dato "sugerido" (calculado, aún sin confirmar) se muestra, pero NO cuenta para el puntaje ni para el avance.
const vigente = (t, k) => { const d = t && t.datos && t.datos[k]; return d && d.o !== 'sugerido' ? d.v : undefined; };

// Infraestructura: un solo control que fija el tipo y, si es ciclovía, la separación (así no hay capturas contradictorias).
// Sin separación (solo pintura o elementos insignificantes como botones o boyas) = ciclocarril.
const INFRA = [
  { k: 'amortiguamiento', t: 'Ciclovía · estacionamiento como amortiguamiento', tipo: 'ciclovia', sep: 'amortiguamiento', pts: 25 },
  { k: 'confinadores', t: 'Ciclovía · confinadores, segregadores, postes flexibles o bolardos', tipo: 'ciclovia', sep: 'confinadores', pts: 20 },
  { k: 'barrera', t: 'Ciclovía · barrera permanente', tipo: 'ciclovia', sep: 'barrera', pts: 30 },
  { k: 'independiente', t: 'Ciclovía · de trazo independiente', tipo: 'ciclovia', sep: 'independiente', pts: 30 },
  { k: 'ciclocarril', t: 'Ciclocarril · sin separación (solo pintura, botones o boyas)', tipo: 'ciclocarril', pts: 15 },
  { k: 'compartido', t: 'Carril compartido', tipo: 'compartido', pts: 7.5 },
  { k: 'busbici', t: 'Carril bus-bici', tipo: 'busbici', pts: 7.5 }
];
function infraDe(t) {
  const tipo = dato(t, 'tipo');
  if (!tipo) return '';
  return tipo === 'ciclovia' ? (dato(t, 'separacion') || '') : tipo;
}
function aplicarInfra(datos, key, origen, fecha) {
  const i = INFRA.find((x) => x.k === key);
  delete datos.tipo; delete datos.separacion;
  if (!i) return;
  datos.tipo = { v: i.tipo, o: origen, f: fecha };
  if (i.sep) datos.separacion = { v: i.sep, o: origen, f: fecha };
}

// Puntos del indicador de infraestructura: salen de la opción elegida (INFRA), no del tipo.
// Una ciclovía sin separación vigente aún no puntúa (la separación es obligatoria).
function ptsInfra(t, tipo) {
  const key = tipo === 'ciclovia' ? vigente(t, 'separacion') : tipo;
  const i = INFRA.find((x) => x.k === key);
  return i ? i.pts : null;
}

function ubicacionDe(t) { return dato(t, 'ubicacion') || 'convencional'; }
function esNoEvaluable(t) { const u = UBICACIONES.find((x) => x.k === ubicacionDe(t)); return !!(u && u.noeval); }

function requeridos(t) {
  const r = ['tipo', 'velocidad', 'fachadas', 'destinos', 'actividad_nocturna', 'alumbrado', 'convivencia', 'arbolado', 'superficie', 'obstaculos', 'estacionamiento'];
  if (vigente(t, 'tipo') === 'ciclovia') r.push('separacion');
  return r;
}

function claseDe(total) {
  for (const c of CLASES) if (total >= c.min) return c;
  return CLASES[CLASES.length - 1];
}

// Devuelve el desglose. Los campos aún sin capturar no suman; la clasificación solo existe con todo capturado.
function puntaje(t) {
  const campos = {};
  for (const c of CAMPOS) {
    if (c.sinPuntos || c.k === 'obstaculos') continue;
    const v = vigente(t, c.k);
    if (!tiene(v)) { campos[c.k] = null; continue; }
    if (c.k === 'destinos') campos[c.k] = Math.min(c.max, (Array.isArray(v) ? v : []).filter((x) => c.op[x]).length);
    else if (c.k === 'tipo') campos[c.k] = ptsInfra(t, v);   // 25 / 20 / 30 según la separación
    else campos[c.k] = c.op[v] ? c.op[v][1] : null;
  }
  const ob = vigente(t, 'obstaculos'), es = vigente(t, 'estacionamiento');
  if (Array.isArray(ob) && tiene(es) && CAMPO.estacionamiento.op[es]) {
    let p = CAMPO.obstaculos.max;
    for (const x of ob) if (CAMPO.obstaculos.op[x]) p += CAMPO.obstaculos.op[x][1];
    p += CAMPO.estacionamiento.op[es][1];
    campos.obstaculos = Math.max(0, p);
  } else campos.obstaculos = null;

  const cat = {};
  for (const g of CATEGORIAS) cat[g.k] = { pts: 0, max: g.max, completo: true };
  for (const c of CAMPOS) {
    if (!c.cat || c.sinPuntos) continue;
    const p = campos[c.k];
    if (p === null || p === undefined) cat[c.cat].completo = false;
    else cat[c.cat].pts += p;
  }
  const faltan = requeridos(t).filter((k) => {
    const v = vigente(t, k);
    return !tiene(v) || (CAMPO[k].multi && !Array.isArray(v));
  });
  const total = CATEGORIAS.reduce((a, g) => a + cat[g.k].pts, 0);
  const completo = faltan.length === 0;
  return { campos, cat, total, max: MAX_TOTAL, completo, faltan, clase: completo ? claseDe(total) : null };
}

// Estado del tramo: fuera | no evaluable | evaluado | en proceso | sin evaluar | sin clasificar
function estadoDe(t) {
  if (t.fuera) return 'fuera';
  if (esNoEvaluable(t)) return 'no evaluable';
  const hay = Object.keys(t.datos || {}).some((k) => k !== 'ubicacion' && tiene(vigente(t, k)));
  if (!hay) return t.datos && t.datos.ubicacion ? 'sin evaluar' : 'sin clasificar';   // «sin evaluar» = la ubicación ya se eligió (aunque sea convencional)
  return puntaje(t).completo ? 'evaluado' : 'en proceso';
}

// Grupo para el resumen: clase | proceso | sin | noeval | fuera
function grupoDe(t) {
  const e = estadoDe(t);
  if (e === 'fuera') return 'fuera';
  if (e === 'no evaluable') return 'noeval';
  if (e === 'evaluado') return puntaje(t).clase.k;
  if (e === 'sin clasificar') return 'sinclas';
  return e === 'en proceso' ? 'proceso' : 'sin';
}

function resumen(tramos) {
  const g = {};
  for (const k of ['biciamigable', 'recomendable', 'precaucion', 'practica', 'proceso', 'sin', 'sinclas', 'noeval', 'fuera']) g[k] = { n: 0, km: 0 };
  for (const t of tramos) { const x = g[grupoDe(t)]; x.n++; x.km += (t.long || 0) / 1000; }
  return g;
}

function etiquetaValor(k, v) {
  const c = CAMPO[k];
  if (k === 'ubicacion') { const u = UBICACIONES.find((x) => x.k === v); return u ? u.t : String(v); }
  if (!c) return String(v);
  if (c.multi) return Array.isArray(v) && v.length ? v.map((x) => (c.op[x] ? c.op[x][0] : x)).join(', ') : 'Ninguno';
  return c.op[v] ? c.op[v][0] : String(v);
}

// ---------- geometría ----------
function haversine(a, b) {
  const dLat = (b[0] - a[0]) * RAD, dLng = (b[1] - a[1]) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
function proy(lat0, lng0) {
  const kx = 111320 * Math.cos(lat0 * RAD), ky = 110574;
  return { xy: (lat, lng) => [(lng - lng0) * kx, (lat - lat0) * ky] };
}
function longitud(g) { let m = 0; for (let i = 1; i < g.length; i++) m += haversine(g[i - 1], g[i]); return m; }
function puntoMedio(g) {
  const mitad = longitud(g) / 2; let acum = 0;
  for (let i = 1; i < g.length; i++) {
    const d = haversine(g[i - 1], g[i]);
    if (acum + d >= mitad && d > 0) { const t = (mitad - acum) / d; return [g[i - 1][0] + (g[i][0] - g[i - 1][0]) * t, g[i - 1][1] + (g[i][1] - g[i - 1][1]) * t]; }
    acum += d;
  }
  return g[Math.floor(g.length / 2)];
}
const r6 = (n) => Math.round(n * 1e6) / 1e6;

// ---------- tramos: un levantamiento = un tramo entero ----------
// Los tramos NO se recortan ni se filtran por empalme: cada levantamiento (las partes que el mapa carga por
// cuadros se unen en una sola línea) pasa completo, y la persona evaluadora corta y elimina a mano.
const PARAM = {
  tol: 10          // m: al regenerar, se reconoce como "el mismo lugar" lo que queda a esta distancia o menos
};
const MIN_DIVISION = 10; // m: cada mitad de un tramo dividido debe medir al menos esto
const UNION_PARTES = 3;  // m: las partes de un levantamiento cuyos extremos quedan a esta distancia se unen en una línea
const RUMBO = 30;        // grados: para traspasar datos solo se comparan líneas con rumbo parecido
const angDif = (a, b) => { const d = Math.abs(a - b) % Math.PI; return Math.min(d, Math.PI - d); };
// Índice espacial de muestras { x, y, ang, ... } en celdas.
function nuevoIdx(celda) { return { celda, g: new Map() }; }
const celdaK = (cx, cy) => (cx + 100000) * 200003 + (cy + 100000);
function idxAdd(ix, e) { const k = celdaK(Math.floor(e.x / ix.celda), Math.floor(e.y / ix.celda)); let a = ix.g.get(k); if (!a) ix.g.set(k, a = []); a.push(e); }
// Recorre las muestras a ≤ r m con rumbo parecido; cb devuelve true para detenerse.
function idxBuscar(ix, x, y, r, ang, tol, cb) {
  const c = ix.celda, r2 = r * r;
  for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let j = Math.floor((y - r) / c); j <= Math.floor((y + r) / c); j++) {
    const a = ix.g.get(celdaK(i, j)); if (!a) continue;
    for (const e of a) {
      const dx = e.x - x, dy = e.y - y, d2 = dx * dx + dy * dy;
      if (d2 > r2 || angDif(e.ang, ang) > tol) continue;
      if (cb(e, d2)) return true;
    }
  }
  return false;
}
// Douglas-Peucker: índices de las muestras que se conservan.
function simplificar(pts, eps) {
  const n = pts.length, keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  const pila = [[0, n - 1]];
  while (pila.length) {
    const [a, b] = pila.pop(); let md = 0, mi = -1;
    const dx = pts[b].x - pts[a].x, dy = pts[b].y - pts[a].y, l2 = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) {
      const t = l2 ? Math.max(0, Math.min(1, ((pts[i].x - pts[a].x) * dx + (pts[i].y - pts[a].y) * dy) / l2)) : 0;
      const d = Math.hypot(pts[i].x - (pts[a].x + dx * t), pts[i].y - (pts[a].y + dy * t));
      if (d > md) { md = d; mi = i; }
    }
    if (md > eps) { keep[mi] = 1; pila.push([a, mi], [mi, b]); }
  }
  const out = []; for (let i = 0; i < n; i++) if (keep[i]) out.push(i);
  return out;
}
// Une las partes de un levantamiento (cortadas por cuadros del mapa) cuyos extremos coinciden.
function unirPartes(parts, tolM) {
  tolM = tolM || UNION_PARTES;
  const piezas = (parts || []).filter((q) => q && q.length >= 2);
  if (!piezas.length) return [];
  const P = proy(piezas[0][0][0], piezas[0][0][1]), celda = Math.max(10, tolM * 2), usado = piezas.map(() => false), ix = new Map();
  const kk = (x, y) => Math.floor(x / celda) + ',' + Math.floor(y / celda);
  piezas.forEach((q, i) => { for (const fin of ['i', 'f']) { const pt = fin === 'i' ? q[0] : q[q.length - 1], [x, y] = P.xy(pt[0], pt[1]), k = kk(x, y); if (!ix.has(k)) ix.set(k, []); ix.get(k).push({ i, fin, x, y }); } });
  const buscar = (pt) => {
    const [x, y] = P.xy(pt[0], pt[1]); let mejor = null, md = tolM;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const e of ix.get(Math.floor(x / celda) + a + ',' + (Math.floor(y / celda) + b)) || []) {
      if (usado[e.i]) continue;
      const d = Math.hypot(e.x - x, e.y - y); if (d <= md) { md = d; mejor = e; }
    }
    return mejor;
  };
  const out = [];
  piezas.forEach((q, i) => {
    if (usado[i]) return;
    usado[i] = true; let linea = q.slice();
    for (let e; (e = buscar(linea[linea.length - 1])); ) { usado[e.i] = true; const r = e.fin === 'i' ? piezas[e.i] : piezas[e.i].slice().reverse(); linea = linea.concat(r.slice(1)); }
    for (let e; (e = buscar(linea[0])); ) { usado[e.i] = true; const r = e.fin === 'f' ? piezas[e.i] : piezas[e.i].slice().reverse(); linea = r.slice(0, -1).concat(linea); }
    out.push(linea);
  });
  return out;
}
// Línea de un levantamiento -> tramo. La línea se simplifica a 2 m y se orienta de forma canónica (sus
// identificadores no dependen del orden en que el mapa cargó las partes).
function tramoDeLinea(linea, s, usados) {
  const P = proy(linea[0][0], linea[0][1]);
  const pts = linea.map((q) => { const [x, y] = P.xy(q[0], q[1]); return { x, y, la: q[0], ln: q[1] }; });
  let g = simplificar(pts, 2).map((i) => [r6(pts[i].la), r6(pts[i].ln)]);
  const a = g[0], b = g[g.length - 1];
  if (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])) g = g.slice().reverse();
  let id = `${s.id}@${Math.round(g[0][0] * 1e5)},${Math.round(g[0][1] * 1e5)}`;
  for (let n = 2; usados.has(id); n++) id = `${s.id}@${Math.round(g[0][0] * 1e5)},${Math.round(g[0][1] * 1e5)}~${n}`;
  usados.add(id);
  return {
    id, calle: '', hw: '', sug: '',
    long: Math.round(longitud(g)), g, mid: puntoMedio(g).map(r6),
    lev: { sec: s.id, usr: s.creator || '', org: s.org || '', t0: s.t0 || 0 },
    datos: {}, fuera: false, riesgo: false, nota: ''
  };
}
function densificar(g, P, paso) {
  const out = [];
  for (let i = 1; i < g.length; i++) {
    const [x1, y1] = P.xy(g[i - 1][0], g[i - 1][1]), [x2, y2] = P.xy(g[i][0], g[i][1]), d = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1), n = Math.max(1, Math.ceil(d / paso));
    for (let k = 0; k < n || (i === g.length - 1 && k === n); k++) out.push({ x: x1 + (x2 - x1) * k / n, y: y1 + (y2 - y1) * k / n, ang });
  }
  return out;
}
// Lo capturado en tramos previos pasa a los nuevos que ocupan el mismo lugar: mismo id = tal cual; si solo
// coincide la posición (≥ 60 % del tramo nuevo a ≤ 10 m, mismo rumbo) se hereda marcado para revisarlo.
function traspasar(tramos, previos, P, p) {
  const con = [...previos.values()].filter((t) => t.fuera || t.riesgo || t.nota || Object.keys(t.datos || {}).length);
  const ix = nuevoIdx(20), tolR = RUMBO * RAD;
  for (const t of con) for (const m of densificar(t.g, P, 10)) idxAdd(ix, { id: t.id, x: m.x, y: m.y, ang: m.ang });
  const pasar = (t, prev, heredado) => {
    t.datos = heredado ? heredar(prev.datos) : (prev.datos || {}); t.fuera = !!prev.fuera; t.riesgo = !!prev.riesgo; t.nota = prev.nota || '';
  };
  let porPosicion = 0;
  for (const t of tramos) {
    const igual = previos.get(t.id);
    if (igual) { pasar(t, igual, false); previos.delete(t.id); continue; }
    if (!con.length) continue;
    const cuenta = new Map(); let n = 0;
    for (const m of densificar(t.g, P, 10)) {
      n++; const vistos = new Set();
      idxBuscar(ix, m.x, m.y, p.tol, m.ang, tolR, (e) => { vistos.add(e.id); return false; });
      for (const id of vistos) cuenta.set(id, (cuenta.get(id) || 0) + 1);
    }
    let mejor = null, mc = 0;
    for (const [id, c] of cuenta) if (c > mc && c >= n * 0.6 && previos.has(id)) { mc = c; mejor = id; }
    if (mejor) { pasar(t, previos.get(mejor), true); previos.delete(mejor); porPosicion++; }
  }
  return porPosicion;
}

// ---------- dividir tramos ----------
// Punto más cercano de la línea g al punto p: { i (segmento g[i-1]→g[i]), q:[lat,lng], d (m) }.
function proyectarEn(g, p) {
  if (!g || g.length < 2) return null;
  const P = proy(p[0], p[1]), xy = g.map((q) => P.xy(q[0], q[1]));
  let mejor = null;
  for (let i = 1; i < g.length; i++) {
    const [ax, ay] = xy[i - 1], dx = xy[i][0] - ax, dy = xy[i][1] - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
    const d = Math.hypot(ax + dx * t, ay + dy * t);
    if (!mejor || d < mejor.d) mejor = { i, d, q: [g[i - 1][0] + (g[i][0] - g[i - 1][0]) * t, g[i - 1][1] + (g[i][1] - g[i - 1][1]) * t] };
  }
  return mejor;
}
// Copia los datos marcándolos como heredados (h: 1) para que la persona evaluadora los revise.
function heredar(datos) {
  const out = {};
  for (const k of Object.keys(datos || {})) { const d = datos[k]; out[k] = { ...d, v: Array.isArray(d.v) ? d.v.slice() : d.v, h: 1 }; }
  return out;
}
// Parte el tramo t en el punto de su línea más cercano a p. Cada mitad hereda datos, estado y nota.
// Devuelve { a, b, p } o null si alguna mitad queda de menos de minLong m.
function dividir(t, p, minLong) {
  minLong = minLong === undefined ? MIN_DIVISION : minLong;
  const r = proyectarEn(t.g, p); if (!r) return null;
  const q = [r6(r.q[0]), r6(r.q[1])];
  const limpia = (g) => g.filter((x, i) => i === 0 || x[0] !== g[i - 1][0] || x[1] !== g[i - 1][1]);
  const g1 = limpia(t.g.slice(0, r.i).concat([q])), g2 = limpia([q].concat(t.g.slice(r.i)));
  if (g1.length < 2 || g2.length < 2 || longitud(g1) < minLong || longitud(g2) < minLong) return null;
  const hija = (suf, g) => ({ ...t, id: t.id + '/' + suf, g, long: Math.round(longitud(g)), mid: puntoMedio(g).map(r6), lev: t.lev ? { ...t.lev } : t.lev, datos: heredar(t.datos), fuera: !!t.fuera, riesgo: !!t.riesgo, nota: t.nota || '' });
  return { a: hija('a', g1), b: hija('b', g2), p: q };
}
// Aplica cortes guardados ({ p:[lat,lng], calle }) sobre una lista de tramos recién generada.
function aplicarCortes(tramos, cortes, stats) {
  for (const c of cortes || []) {
    let mejor = -1, md = Infinity;
    for (let i = 0; i < tramos.length; i++) {
      const t = tramos[i];
      if (t.mid && haversine(t.mid, c.p) > t.long + 50) continue;
      const r = proyectarEn(t.g, c.p);
      if (r && r.d < md) { md = r.d; mejor = i; }
    }
    const d = mejor >= 0 && md <= 8 ? dividir(tramos[mejor], c.p) : null;
    if (d) { tramos.splice(mejor, 1, d.a, d.b); if (stats) stats.cortes++; } else if (stats) stats.cortesSinAplicar++;
  }
  return tramos;
}

// ---------- eliminar tramos ----------
// elim: [{ id, sec, g }]. Se quita el tramo con ese id o, si cambió, el del mismo levantamiento cuya línea
// coincide (≥ 60 % a ≤ tol m) con la línea eliminada.
function aplicarEliminados(tramos, elim, tol, stats) {
  for (const e of elim || []) {
    let i = tramos.findIndex((t) => t.id === e.id);
    if (i < 0 && e.g && e.g.length > 1) {
      let mc = 0;
      tramos.forEach((t, k) => {
        if (t.lev && e.sec && t.lev.sec !== e.sec) return;
        let n = 0, c = 0;
        for (let q = 0; q < t.g.length; q++) { n++; const r = proyectarEn(e.g, t.g[q]); if (r && r.d <= tol) c++; }
        if (n && c / n >= 0.6 && c > mc) { mc = c; i = k; }
      });
    }
    if (i >= 0) { tramos.splice(i, 1); if (stats) stats.eliminados++; } else if (stats) stats.eliminadosSinAplicar++;
  }
  return tramos;
}

// o: { seqs [{ id, t0, creator, org, parts }], existentes (tramos previos con sus datos), zona, ahora,
//      limites [oeste,sur,este,norte] (solo pasan los levantamientos que tocan la zona),
//      cortes (divisiones guardadas), eliminados (tramos eliminados guardados), param }
function generar(o) {
  const ahora = o.ahora || new Date().toISOString(), seqs = o.seqs || [], p = { ...PARAM, ...(o.param || {}) }, b = o.limites;
  const stats = { levantamientos: seqs.length, usados: 0, fuera: 0, tramos: 0, km: 0, conservados: 0, cortes: 0, cortesSinAplicar: 0, eliminados: 0, eliminadosSinAplicar: 0, traspasados: 0 };
  const previos = new Map((o.existentes || []).map((t) => [t.id, t]));
  const adentro = (q) => !b || (q[1] >= b[0] && q[1] <= b[2] && q[0] >= b[1] && q[0] <= b[3]);
  let tramos = []; const usados = new Set();
  for (const s of seqs.slice().sort((x, y) => ((x.t0 || 0) - (y.t0 || 0)) || (x.id < y.id ? -1 : 1))) {   // del más antiguo al más reciente: el reciente se dibuja encima
    const lineas = unirPartes(s.parts).filter((l) => l.some(adentro));
    if (!lineas.length) { stats.fuera++; continue; }
    stats.usados++;
    for (const l of lineas) tramos.push(tramoDeLinea(l, s, usados));
  }
  tramos = aplicarCortes(tramos, o.cortes, stats);
  tramos = aplicarEliminados(tramos, o.eliminados, p.tol, stats);
  const P = tramos.length ? proy(tramos[0].g[0][0], tramos[0].g[0][1]) : null;
  if (P) stats.traspasados = traspasar(tramos, previos, P, p);
  // Tramos previos que no salieron en esta corrida:
  //  · los que están fuera de la zona recalculada (o.limites) se dejan intactos;
  //  · los de dentro de la zona con captura se conservan marcados como obsoletos, para no perder trabajo;
  //  · los de dentro de la zona sin captura se descartan.
  const fuera = (t) => !!b && !!t.mid && (t.mid[1] < b[0] || t.mid[1] > b[2] || t.mid[0] < b[1] || t.mid[0] > b[3]);
  for (const t of previos.values()) {
    if (fuera(t)) { tramos.push(t); stats.conservados++; }
    else if (t.fuera || t.riesgo || t.nota || Object.keys(t.datos || {}).length) { tramos.push({ ...t, obsoleto: true }); stats.conservados++; }
  }
  stats.tramos = tramos.length; stats.km = tramos.reduce((a, t) => a + (t.long || 0), 0) / 1000;
  return { ev: { version: 1, generado: ahora, zona: o.zona || null, cortes: o.cortes || [], eliminados: o.eliminados || [], tramos }, stats };
}

// ---------- datos de Mapillary: luminarias y bolardos (paso 2) ----------
// Los objetos (map features) de Mapillary vienen en tiles vectoriales de zoom 14, capa «point», con la clase en «value».
// Todos los umbrales son ajustables desde config.js (datosMapillary); aquí van los valores de partida.
const MLY = {
  radioM: 25,                                  // m: se cuentan los objetos a esta distancia o menos de la línea del tramo
  luminarias: ['object--street-light'],        // clases que cuentan como luminaria
  separadores: ['object--bollard'],            // clases que cuentan como pista de separación (bolardos); ver el diagnóstico de clases
  minLongM: 30,                                // m: en tramos más cortos no se sugiere nada
  luzHay: 2,                                   // luminarias por 100 m para «Hay»
  luzInsuficiente: 0.7,                        // luminarias por 100 m para «Insuficiente» (menos = «No hay»)
  sepMinN: 2,                                  // separadores mínimos para considerar que hay pista de separación
  sepMinPor100: 1.5,                           // y densidad mínima (por 100 m)
  biciestacionamientos: ['object--bike-rack'], // clases que cuentan como biciestacionamiento
  destinosRadioM: 200,                         // m: distancia de «destinos cercanos» (biciestacionamientos incluidos)
  biciMin: 1,                                  // biciestacionamientos mínimos a esa distancia
  velRadioM: 40,                               // m: señales de límite de velocidad a esta distancia de la línea (también más allá de los extremos)
  velBajo: 30, velAlto: 50,                    // cortes de las opciones de velocidad (km/h)
  velBajoInclusivo: false                      // false: «Menor a 30» es < 30 (una señal de 30 cae en «Entre 30 y 50»); true: ≤ 30
};
const mlyConfig = (c) => Object.assign({}, MLY, c || {});

// Lee la capa «point» de un tile vectorial (formato Mapbox, protobuf) y devuelve [{ lat, lng, value }].
function decodificarPuntos(buf, z, tx, ty, capa) {
  capa = capa || 'point';                       // 'point' (objetos) o 'traffic_sign' (señales)
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf), utf8 = new TextDecoder();
  const rd = (r) => { let n = 0, m = 1, b; do { b = u8[r.p++]; n += (b & 0x7f) * m; m *= 128; } while (b & 0x80); return n; };
  const salta = (r, w) => { if (w === 0) rd(r); else if (w === 1) r.p += 8; else if (w === 2) { const l = rd(r); r.p += l; } else if (w === 5) r.p += 4; else r.p = u8.length; };
  const valor = (a, b) => {
    const r = { p: a }; let v = null;
    while (r.p < b) {
      const tg = rd(r), f = tg >>> 3, w = tg & 7;
      if (f === 1) { const l = rd(r); v = utf8.decode(u8.subarray(r.p, r.p + l)); r.p += l; }
      else if (f === 2) { v = new DataView(u8.buffer, u8.byteOffset + r.p, 4).getFloat32(0, true); r.p += 4; }
      else if (f === 3) { v = new DataView(u8.buffer, u8.byteOffset + r.p, 8).getFloat64(0, true); r.p += 8; }
      else if (f === 4 || f === 5) v = rd(r);
      else if (f === 6) { const n = rd(r); v = n % 2 ? -(n + 1) / 2 : n / 2; }
      else if (f === 7) v = !!rd(r);
      else salta(r, w);
    }
    return v;
  };
  const out = [], top = { p: 0 };
  while (top.p < u8.length) {
    const tg = rd(top), f = tg >>> 3, w = tg & 7;
    if (f !== 3 || w !== 2) { salta(top, w); continue; }
    const len = rd(top), ini = top.p, fin = ini + len; top.p = fin;
    const lr = { p: ini }; let nombre = '', extent = 4096; const keys = [], vals = [], feats = [];
    while (lr.p < fin) {
      const t2 = rd(lr), lf = t2 >>> 3, lw = t2 & 7;
      if (lw === 0) { const v = rd(lr); if (lf === 5) extent = v; continue; }
      if (lw !== 2) { salta(lr, lw); continue; }
      const l = rd(lr), a = lr.p; lr.p = a + l;
      if (lf === 1) nombre = utf8.decode(u8.subarray(a, a + l));
      else if (lf === 2) feats.push([a, a + l]);
      else if (lf === 3) keys.push(utf8.decode(u8.subarray(a, a + l)));
      else if (lf === 4) vals.push([a, a + l]);
    }
    if (nombre !== capa) continue;
    const valores = vals.map(([a, b]) => valor(a, b)), n2 = 2 ** z;
    for (const [a, b] of feats) {
      const fr = { p: a }; let tipo = 0, tags = [], geom = null;
      while (fr.p < b) {
        const tg2 = rd(fr), ff = tg2 >>> 3, fw = tg2 & 7;
        if (ff === 3 && fw === 0) tipo = rd(fr);
        else if (ff === 2 && fw === 2) { const l = rd(fr), pe = fr.p + l; while (fr.p < pe) tags.push(rd(fr)); }
        else if (ff === 4 && fw === 2) { const l = rd(fr); geom = [fr.p, fr.p + l]; fr.p += l; }
        else salta(fr, fw);
      }
      if (tipo !== 1 || !geom) continue;
      const g = { p: geom[0] }, ci = rd(g);
      if ((ci & 7) !== 1) continue;
      const zz = (n) => (n % 2 ? -(n + 1) / 2 : n / 2), px = zz(rd(g)), py = zz(rd(g));
      const props = {}; for (let i = 0; i + 1 < tags.length; i += 2) props[keys[tags[i]]] = valores[tags[i + 1]];
      out.push({
        lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + py / extent) / n2))) / RAD,
        lng: (tx + px / extent) / n2 * 360 - 180,
        value: String(props.value || ''), id: props.id
      });
    }
  }
  return out;
}

// Distancia (m) de un punto a la línea del tramo. Para los objetos más allá de los extremos no se cuenta nada:
// solo cuentan los que quedan «a lo largo» del tramo (así los de un tramo vecino no se suman a este).
function distATramo(g, P, lat, lng, conExtremos) {
  const [px, py] = P.xy(lat, lng); let mejor = Infinity;
  for (let i = 1; i < g.length; i++) {
    const [ax, ay] = P.xy(g[i - 1][0], g[i - 1][1]), [bx, by] = P.xy(g[i][0], g[i][1]);
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const u = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
    if (!conExtremos && ((i === 1 && u < 0) || (i === g.length - 1 && u > 1))) continue;
    const c = Math.max(0, Math.min(1, u));
    mejor = Math.min(mejor, Math.hypot(px - (ax + dx * c), py - (ay + dy * c)));
  }
  return mejor;
}

// Cuenta lo que hay cerca del tramo. «clases» lista TODAS las clases detectadas a ≤ radioM (sirve para descubrir cómo
// llama Mapillary a los bolardos o postes flexibles de esta ciudad).
function analizarMapillary(t, pts, cfg) {
  cfg = mlyConfig(cfg);
  const g = t.g || [], long = t.long || longitud(g);
  const r = { long, luces: 0, seps: 0, clases: {}, lucesPor100: 0, sepsPor100: 0, bicis: 0, biciMinM: null };
  if (g.length < 2) return r;
  const P = proy(g[0][0], g[0][1]), vistos = new Set();
  for (const q of pts || []) {
    const k = q.value + '|' + r6(q.lat) + '|' + r6(q.lng);
    if (vistos.has(k)) continue; vistos.add(k);
    if (cfg.biciestacionamientos.includes(q.value)) {   // destinos: se mide a la línea completa (también más allá de los extremos)
      const d = distATramo(g, P, q.lat, q.lng, true);
      if (d <= cfg.destinosRadioM) { r.bicis++; r.biciMinM = r.biciMinM === null ? d : Math.min(r.biciMinM, d); }
    }
    if (distATramo(g, P, q.lat, q.lng) > cfg.radioM) continue;
    r.clases[q.value] = (r.clases[q.value] || 0) + 1;
    if (cfg.luminarias.includes(q.value)) r.luces++;
    if (cfg.separadores.includes(q.value)) r.seps++;
  }
  const por100 = long ? 100 / long : 0;
  r.lucesPor100 = r.luces * por100; r.sepsPor100 = r.seps * por100;
  return r;
}

// Lo que sugiere el sistema: { alumbrado: 'hay' | 'insuficiente' | 'no_hay' | null, bolardos: true | false | null, infra, razon }.
// null = sin evidencia suficiente (tramo corto, o Mapillary no trae ningún objeto cerca: ahí «no hay» sería puro vacío de datos).
function sugerirMapillary(a, cfg) {
  cfg = mlyConfig(cfg);
  const s = { alumbrado: null, bolardos: null, infra: null, biciestacionamiento: null, razon: '' };
  const hayObjetos = Object.keys(a.clases).length > 0;
  if (a.bicis >= cfg.biciMin) s.biciestacionamiento = true;           // verlos es evidencia; no verlos solo vale si Mapillary cubre la zona
  else if (hayObjetos) s.biciestacionamiento = false;
  if (a.long < cfg.minLongM) { s.razon = 'tramo demasiado corto'; return s; }
  if (!hayObjetos) { s.razon = 'Mapillary no trae ningún objeto cerca (sin cobertura de objetos)'; return s; }
  s.alumbrado = a.lucesPor100 >= cfg.luzHay ? 'hay' : a.lucesPor100 >= cfg.luzInsuficiente ? 'insuficiente' : 'no_hay';
  s.bolardos = a.seps >= cfg.sepMinN && a.sepsPor100 >= cfg.sepMinPor100;
  if (s.bolardos) s.infra = 'confinadores';
  return s;
}

// Compara lo sugerido con lo capturado a mano. Cada fila: { campo, manual, sistema, ok } (ok = true | false | null si no es comparable).
function compararMapillary(t, s, a, cfg) {
  cfg = mlyConfig(cfg);
  const filas = [], man = dato(t, 'alumbrado');
  if (tiene(man)) filas.push({ campo: 'Alumbrado', manual: etiquetaValor('alumbrado', man), sistema: s.alumbrado ? etiquetaValor('alumbrado', s.alumbrado) + ` (${a.luces} luminarias, ${a.lucesPor100.toFixed(1)}/100 m)` : 'sin sugerencia: ' + s.razon, ok: s.alumbrado ? s.alumbrado === man : null });
  const inf = infraDe(t);
  if (inf) {
    const conSep = inf === 'confinadores' ? true : (inf === 'ciclocarril' || inf === 'compartido' || inf === 'busbici') ? false : null;   // amortiguamiento y barrera no se miden con bolardos
    filas.push({ campo: 'Separación (bolardos)', manual: INFRA.find((x) => x.k === inf).t, sistema: s.bolardos === null ? 'sin sugerencia: ' + s.razon : (s.bolardos ? 'con bolardos' : 'sin bolardos') + ` (${a.seps} detectados)`, ok: s.bolardos === null || conSep === null ? null : s.bolardos === conSep });
  }
  return filas;
}

// ---------- velocidad por señales de Mapillary (paso 4) ----------
// Las señales vienen en otro tile (mly_map_feature_traffic_sign, capa «traffic_sign»). El límite sale del nombre de la clase:
// regulatory--maximum-speed-limit-40--g1 (o ...-led-40--g2). Las de «fin de límite» y las nocturnas NO cuentan.
const RX_VEL = /^regulatory--maximum-speed-limit(?:-led)?-(\d+)--/;
const limiteDe = (valor) => { const m = RX_VEL.exec(valor || ''); return m ? Number(m[1]) : null; };

function categoriaVelocidad(v, cfg) {
  cfg = mlyConfig(cfg);
  const bajo = cfg.velBajoInclusivo ? v <= cfg.velBajo : v < cfg.velBajo;
  return bajo ? 'menor30' : v <= cfg.velAlto ? 'entre30y50' : 'mayor50';
}

// Cuenta las señales de límite de velocidad cerca del tramo. «limites» = { 40: 2, 30: 1 }; «otras» = señales de otro tipo
// (sirve para saber si Mapillary cubre la zona aunque no haya señal de velocidad).
function analizarSenales(t, senales, cfg) {
  cfg = mlyConfig(cfg);
  const g = t.g || [], r = { limites: {}, n: 0, otras: 0 };
  if (g.length < 2) return r;
  const P = proy(g[0][0], g[0][1]), vistos = new Set();
  for (const q of senales || []) {
    const k = q.value + '|' + r6(q.lat) + '|' + r6(q.lng);
    if (vistos.has(k)) continue; vistos.add(k);
    if (distATramo(g, P, q.lat, q.lng, true) > cfg.velRadioM) continue;
    const v = limiteDe(q.value);
    if (v === null) { r.otras++; continue; }
    r.limites[v] = (r.limites[v] || 0) + 1; r.n++;
  }
  return r;
}

// Sugerencia: la opción de velocidad si todas las señales cercanas caen en la misma. Si no hay señales, o se contradicen
// (p. ej. 30 y 60), no se sugiere nada: sin señal no hay límite conocido, y con señales mezcladas no sabemos cuál aplica al tramo.
function sugerirVelocidad(a, cfg) {
  cfg = mlyConfig(cfg);
  const v = Object.keys(a.limites).map(Number).sort((x, y) => x - y);
  if (!v.length) return { velocidad: null, razon: a.otras ? 'hay señales de otro tipo pero ninguna de límite de velocidad' : 'Mapillary no trae ninguna señal cerca' };
  const cats = [...new Set(v.map((x) => categoriaVelocidad(x, cfg)))];
  if (cats.length > 1) return { velocidad: null, razon: 'señales contradictorias (' + v.join(', ') + ' km/h)' };
  return { velocidad: cats[0], razon: '' };
}

function compararVelocidad(t, sv, a) {
  const man = dato(t, 'velocidad');
  if (!tiene(man)) return [];
  const det = Object.entries(a.limites).sort((x, y) => x[0] - y[0]).map(([v, n]) => `${v} km/h ×${n}`).join(', ');
  return [{ campo: 'Velocidad', manual: etiquetaValor('velocidad', man), sistema: sv.velocidad ? etiquetaValor('velocidad', sv.velocidad) + ` (${det})` : 'sin sugerencia: ' + sv.razon, ok: sv.velocidad ? sv.velocidad === man : null }];
}

// ---------- destinos cercanos (paso 3): OSM + DENUE + biciestacionamientos de Mapillary ----------
// Un destino «cuenta» si alguna fuente encuentra al menos uno a ≤ radio m de la línea del tramo. No encontrarlo NO prueba que no exista
// (OSM y DENUE tienen huecos), así que lo que se sugiere son solo los destinos encontrados: nunca se infla el puntaje.
const DEST_K = ['hospital', 'escuela', 'comercio', 'parque', 'biciestacionamiento'];
const DEST = {
  // OSM: por categoría, pares [clave, expresión regular del valor]; basta que cumpla uno.
  osm: {
    // hospital, escuela y comercio se detectan solo con DENUE (OSM tenía pocos aciertos para ellos).
    hospital: [], escuela: [], comercio: [],
    parque: [['leisure', '^(park|garden|playground|recreation_ground)$'], ['landuse', '^(recreation_ground|village_green)$']],
    biciestacionamiento: [['amenity', '^bicycle_parking$']]
  },
  // DENUE: prefijos del código SCIAN de 6 dígitos (van dentro de la clave CLEE, posiciones 6 a 11).
  denue: { hospital: ['622'], escuela: ['6111', '6112', '6113'], comercio: ['46'], parque: [], biciestacionamiento: [] }
};
const destConfig = (c) => Object.assign({}, DEST, c || {});

// Puntos de consulta para DENUE (que solo busca por círculo): centros cada ~250 m a lo largo del tramo y el radio que cubre
// toda la franja; luego se filtra con la distancia exacta a la línea.
function centrosConsulta(g, radio) {
  const L = longitud(g), n = Math.max(1, Math.ceil(L / 250)), seg = [];
  let acum = 0;
  for (let i = 1; i < g.length; i++) { const l = haversine(g[i - 1], g[i]); seg.push([acum, acum + l, g[i - 1], g[i]]); acum += l; }
  const en = (d) => { const q = seg.find((x) => d <= x[1]) || seg[seg.length - 1], f = q[1] > q[0] ? (d - q[0]) / (q[1] - q[0]) : 0; return [q[2][0] + (q[3][0] - q[2][0]) * f, q[2][1] + (q[3][1] - q[2][1]) * f]; };
  const rad = Math.min(5000, Math.ceil(radio + L / n / 2 + 5));
  return Array.from({ length: n }, (_, i) => ({ lat: en((i + 0.5) * L / n)[0], lng: en((i + 0.5) * L / n)[1], radio: rad }));
}

// Consulta de Overpass (OSM): todo lo de interés a ≤ radio m de la polilínea del tramo.
function consultaOverpass(g, radio, cfg) {
  cfg = destConfig(cfg);
  const L = g.map((p) => p[0] + ',' + p[1]).join(','), filtros = [];
  for (const k of DEST_K) for (const [clave, rx] of cfg.osm[k] || []) filtros.push(`nwr["${clave}"${rx === '.+' ? '' : `~"${rx}"`}](around:${radio},${L});`);
  return `[out:json][timeout:25];\n(\n${filtros.join('\n')}\n);\nout tags center;`;
}

// Elementos de Overpass → conteo por categoría.
function clasificarOSM(elementos, cfg) {
  cfg = destConfig(cfg);
  const c = Object.fromEntries(DEST_K.map((k) => [k, (cfg.osm[k] || []).length ? 0 : null]));   // null = OSM no tiene regla para esa categoría
  for (const e of elementos || []) {
    const tg = e.tags || {};
    for (const k of DEST_K) if ((cfg.osm[k] || []).some(([clave, rx]) => tg[clave] !== undefined && new RegExp(rx).test(tg[clave]))) c[k]++;
  }
  return c;
}

// Registros de DENUE (de uno o varios círculos) → conteo por categoría, usando la distancia exacta a la línea del tramo.
function clasificarDENUE(registros, g, radio, cfg) {
  cfg = destConfig(cfg);
  const c = Object.fromEntries(DEST_K.map((k) => [k, (cfg.denue[k] || []).length ? 0 : null])), vistos = new Set(), P = g.length ? proy(g[0][0], g[0][1]) : null;
  const campo = (o, ...ns) => { for (const n of ns) if (o[n] !== undefined) return o[n]; };
  for (const r of registros || []) {
    const id = campo(r, 'CLEE', 'Clee', 'clee', 'Id', 'id');
    if (id !== undefined) { if (vistos.has(id)) continue; vistos.add(id); }
    const lat = Number(campo(r, 'Latitud', 'latitud')), lng = Number(campo(r, 'Longitud', 'longitud'));
    if (!isFinite(lat) || !isFinite(lng) || g.length < 2 || distATramo(g, P, lat, lng, true) > radio) continue;
    const scian = String(id || '').slice(5, 11);
    for (const k of DEST_K) if ((cfg.denue[k] || []).some((pre) => scian.startsWith(pre))) c[k]++;
  }
  return c;
}

// Junta las fuentes. fuentes = { osm: conteos | null, denue: conteos | null, mly: nº de bicis de Mapillary | null } (null = no se consultó o falló).
function resumirDestinos(fuentes) {
  const ev = {}, presentes = [];
  for (const k of DEST_K) {
    ev[k] = { osm: fuentes.osm ? fuentes.osm[k] : null, denue: fuentes.denue ? fuentes.denue[k] : null, mly: k === 'biciestacionamiento' ? fuentes.mly : null };
    if (Object.values(ev[k]).some((n) => n > 0)) presentes.push(k);
  }
  return { presentes, ev, consultado: !!(fuentes.osm || fuentes.denue || fuentes.mly !== null && fuentes.mly !== undefined) };
}
const evTexto = (e) => ['OSM', 'DENUE', 'Mapillary'].map((n, i) => { const v = [e.osm, e.denue, e.mly][i]; return v === null || v === undefined ? null : `${n} ${v}`; }).filter(Boolean).join(' · ') || 'sin fuentes';

// Una fila por destino: lo capturado a mano contra lo que encontró el sistema.
function compararDestinos(t, res) {
  const man = dato(t, 'destinos');
  if (!Array.isArray(man)) return [];
  return DEST_K.map((k) => {
    const m = man.includes(k), sis = res.presentes.includes(k);
    return { campo: 'Destino: ' + CAMPO.destinos.op[k][0], manual: m ? 'Sí' : 'No', sistema: (sis ? 'Sí' : 'No') + ' (' + evTexto(res.ev[k]) + ')', ok: !res.consultado ? null : m === sis };
  });
}

// Escribe las sugerencias como datos «sugeridos» (no cuentan para el puntaje hasta que la persona los confirma) y
// SOLO en los campos que siguen vacíos: nunca pisa una captura manual. Devuelve los campos que llenó.
function aplicarSugerenciasMapillary(t, s, fecha, destinos, vel) {
  const llenos = [];
  t.datos = t.datos || {};
  if (s.alumbrado && !t.datos.alumbrado) { t.datos.alumbrado = { v: s.alumbrado, o: 'sugerido', f: fecha }; llenos.push('alumbrado'); }
  if (s.infra && !t.datos.tipo) { aplicarInfra(t.datos, s.infra, 'sugerido', fecha); llenos.push('infraestructura'); }
  if (destinos && destinos.presentes.length && !t.datos.destinos) { t.datos.destinos = { v: destinos.presentes.slice(), o: 'sugerido', f: fecha }; llenos.push('destinos'); }
  if (vel && vel.velocidad && !t.datos.velocidad) { t.datos.velocidad = { v: vel.velocidad, o: 'sugerido', f: fecha }; llenos.push('velocidad'); }
  return llenos;
}

// ---------- archivo evaluacion.js ----------
function aTexto(ev) {
  const cab = JSON.stringify({ version: ev.version || 1, generado: ev.generado, zona: ev.zona || null, titulo: ev.titulo || '', ciudad: ev.ciudad || null, criterios: ev.criterios || [], cortes: ev.cortes || [], eliminados: ev.eliminados || [] });
  const lineas = ev.tramos.map((t) => '    ' + JSON.stringify(t));
  return '// Datos de la evaluación de calles. Generado el ' + ev.generado + '.\n'
    + '// Se produce desde index.html?admin (no se edita a mano).\n'
    + 'window.EVALUACION = ' + cab.slice(0, -1) + ',"tramos":[\n' + lineas.join(',\n') + '\n  ]};\n';
}

const api = {
  ATAJOS, ATAJOS_ETIQUETAS, validarAtajos,
  CLASES, COLORES, MAX_TOTAL, UBICACIONES, CAMPOS, CAMPO, CATEGORIAS, ORIGENES,
  dato, vigente, INFRA, infraDe, aplicarInfra, ubicacionDe, esNoEvaluable, requeridos, claseDe, puntaje, estadoDe, grupoDe, resumen, etiquetaValor,
  haversine, longitud, puntoMedio,
  PARAM, MIN_DIVISION, unirPartes, proyectarEn, heredar, dividir, aplicarCortes, aplicarEliminados,
  proy, generar, aTexto,
  MLY, mlyConfig, decodificarPuntos, analizarMapillary, sugerirMapillary, compararMapillary, aplicarSugerenciasMapillary,
  limiteDe, categoriaVelocidad, analizarSenales, sugerirVelocidad, compararVelocidad,
  DEST, DEST_K, destConfig, centrosConsulta, consultaOverpass, clasificarOSM, clasificarDENUE, resumirDestinos, compararDestinos
};
root.Evaluador = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
