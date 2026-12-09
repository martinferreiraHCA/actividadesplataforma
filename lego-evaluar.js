// Evaluación de una construcción LEGO a partir de una foto.
//
// Dos evaluadores que se complementan:
//
//  1. Comparación visual local (sin internet ni claves). La foto se compara
//     contra el mismo modelo 3D de la guía, dibujado desde muchos ángulos:
//     se recorta la construcción del fondo, se la reduce a una cuadrícula y se
//     mide cuánto coinciden la silueta, la mezcla de colores y el lugar donde
//     está cada color. Con vigas grises (kit NXT) manda la silueta. Es una
//     ESTIMACIÓN: depende de la luz, del fondo y del ángulo de la foto.
//
//  2. Evaluación con IA (Claude, con visión). Mira la foto junto a la imagen
//     del modelo terminado y los pasos de la guía, y devuelve puntajes y una
//     devolución escrita para el equipo. Necesita una clave de la API de
//     Anthropic que el docente carga en su navegador; el pedido sale directo
//     del navegador a api.anthropic.com (el sitio no tiene servidor propio).
//
// Este módulo no toca el DOM de la página: recibe y devuelve datos (usa
// <canvas> sueltos solo para leer píxeles).

import { piezaPorClave, colorPorCodigoLdraw } from './lego-catalogo.js';
import { piezasAgrupadas } from './lego-modelo.js';

// ============================================================
// Colores
// ============================================================

export const CLASES_COLOR = ['rojo', 'naranja', 'amarillo', 'verde', 'azul', 'violeta', 'negro', 'gris', 'blanco'];
const N_CLASES = CLASES_COLOR.length;
const [ROJO, NARANJA, AMARILLO, VERDE, AZUL, VIOLETA, NEGRO, GRIS, BLANCO] = [0, 1, 2, 3, 4, 5, 6, 7, 8];

// Parecido entre clases: los vecinos (rojo/naranja, gris/blanco…) dan medio
// punto, porque la luz de una foto los confunde con facilidad.
const AFINIDAD = (() => {
  const m = Array.from({ length: N_CLASES }, (_, i) => Array.from({ length: N_CLASES }, (_, j) => (i === j ? 1 : 0)));
  const vecinos = [[ROJO, NARANJA], [NARANJA, AMARILLO], [AZUL, VIOLETA], [NEGRO, GRIS], [GRIS, BLANCO], [ROJO, VIOLETA]];
  for (const [a, b] of vecinos) { m[a][b] = 0.5; m[b][a] = 0.5; }
  return m;
})();

function aHSV(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const v = max / 255;
  const d = max - min;
  const s = max === 0 ? 0 : d / max;
  let h = 0;
  if (d > 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, s, v];
}

export function claseDeColor(r, g, b) {
  const [h, s, v] = aHSV(r, g, b);
  if (v < 0.3) return NEGRO;
  if (s < 0.22) return v > 0.82 ? BLANCO : GRIS;
  if (h < 14 || h >= 335) return ROJO;
  if (h < 38) return NARANJA;
  if (h < 72) return AMARILLO;
  if (h < 170) return VERDE;
  if (h < 262) return AZUL;
  return VIOLETA;
}

function claseDeHex(hex) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  return claseDeColor((n >> 16) & 255, (n >> 8) & 255, n & 255);
}

// ============================================================
// Lectura de la imagen y recorte de la construcción
// ============================================================

const LADO_ANALISIS = 220;   // la imagen se achica a este lado mayor
const G = 32;                // cuadrícula de comparación G×G

// fuente: HTMLImageElement, HTMLCanvasElement, HTMLVideoElement o ImageBitmap
function leerPixeles(fuente) {
  const w0 = fuente.videoWidth || fuente.naturalWidth || fuente.width;
  const h0 = fuente.videoHeight || fuente.naturalHeight || fuente.height;
  if (!w0 || !h0) return null;
  const k = Math.min(1, LADO_ANALISIS / Math.max(w0, h0));
  const w = Math.max(8, Math.round(w0 * k)), h = Math.max(8, Math.round(h0 * k));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(fuente, 0, 0, w, h);
  return { w, h, datos: ctx.getImageData(0, 0, w, h).data };
}

function mediana(lista) {
  if (!lista.length) return 0;
  const o = Array.from(lista).sort((a, b) => a - b);
  return o[o.length >> 1];
}

// Máscara de un render del motor 3D: el fondo es transparente.
function mascaraPorAlfa({ w, h, datos }) {
  const m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = datos[i * 4 + 3] > 110 ? 1 : 0;
  return m;
}

// Máscara de una foto: el fondo se estima con el borde de la imagen (se pide
// una hoja o mesa lisa). Es "construcción" lo que tiene un color vivo distinto
// al del fondo, o lo que es mucho más oscuro que el fondo. Las sombras suaves
// (grises, poco más oscuras que la hoja) quedan afuera.
//
// Con `grises` (guías de vigas grises, como las del kit NXT) eso no alcanza,
// porque la pieza se parece a una sombra. Entonces:
//  - sobre un fondo de color (cartulina, mesa de madera) es construcción todo
//    lo que perdió el color del fondo: una sombra oscurece la hoja pero le
//    deja el color, una viga gris no;
//  - sobre un fondo blanco o gris, lo que es más oscuro que el fondo de esa
//    zona de la foto (ahí sí pueden colarse sombras fuertes).
function mascaraPorFondo({ w, h, datos }, grises) {
  const rs = [], gs = [], bs = [];
  const lados = { arr: [], aba: [], izq: [], der: [] };
  const borde = Math.max(2, Math.round(Math.min(w, h) * 0.05));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x >= borde && x < w - borde && y >= borde && y < h - borde) continue;
      const i = (y * w + x) * 4;
      rs.push(datos[i]); gs.push(datos[i + 1]); bs.push(datos[i + 2]);
      const v = Math.max(datos[i], datos[i + 1], datos[i + 2]) / 255;
      if (y < borde) lados.arr.push(v); else if (y >= h - borde) lados.aba.push(v);
      if (x < borde) lados.izq.push(v); else if (x >= w - borde) lados.der.push(v);
    }
  }
  const fr = mediana(rs), fg = mediana(gs), fb = mediana(bs);
  const [fh, fs, fv] = aHSV(fr, fg, fb);
  // la luz casi nunca es pareja: el brillo del fondo se interpola entre los bordes
  const vArr = mediana(lados.arr), vAba = mediana(lados.aba), vIzq = mediana(lados.izq), vDer = mediana(lados.der);
  const fondoColorido = fs >= 0.25;
  const m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const vVert = vArr + (vAba - vArr) * (y / (h - 1));
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const r = datos[i * 4], g = datos[i * 4 + 1], b = datos[i * 4 + 2];
      const [hh, s, v] = aHSV(r, g, b);
      const vLocal = (vVert + vIzq + (vDer - vIzq) * (x / (w - 1))) / 2;
      let dh = Math.abs(hh - fh); if (dh > 180) dh = 360 - dh;
      const colorVivo = s > 0.38 && v > 0.22 && (!fondoColorido || dh > 35) && s > fs + 0.18;
      const muyOscuro = v < Math.min(0.3, vLocal * 0.45);
      let es = colorVivo || muyOscuro;
      if (grises && !es) {
        if (fondoColorido) es = s < Math.min(0.3, fs * 0.5) || (dh > 35 && s > 0.3);
        else es = v < vLocal * 0.8;
      }
      m[i] = es ? 1 : 0;
    }
  }
  return { mascara: m, fondo: { r: fr, g: fg, b: fb, s: fs, v: fv } };
}

// Deja la mancha más grande y las que no sean mucho más chicas (una
// construcción puede verse partida por un reflejo); borra el ruido suelto.
function limpiarMascara(m, w, h) {
  const etiqueta = new Int32Array(w * h);
  const tamanos = [0];
  const pila = [];
  for (let i = 0; i < w * h; i++) {
    if (!m[i] || etiqueta[i]) continue;
    const id = tamanos.length;
    let n = 0;
    pila.push(i); etiqueta[i] = id;
    while (pila.length) {
      const p = pila.pop();
      n++;
      const x = p % w, y = (p - x) / w;
      if (x > 0 && m[p - 1] && !etiqueta[p - 1]) { etiqueta[p - 1] = id; pila.push(p - 1); }
      if (x < w - 1 && m[p + 1] && !etiqueta[p + 1]) { etiqueta[p + 1] = id; pila.push(p + 1); }
      if (y > 0 && m[p - w] && !etiqueta[p - w]) { etiqueta[p - w] = id; pila.push(p - w); }
      if (y < h - 1 && m[p + w] && !etiqueta[p + w]) { etiqueta[p + w] = id; pila.push(p + w); }
    }
    tamanos.push(n);
  }
  const mayor = Math.max(...tamanos);
  if (!mayor) return m;
  const minimo = Math.max(6, mayor * 0.06);
  for (let i = 0; i < w * h; i++) m[i] = (etiqueta[i] && tamanos[etiqueta[i]] >= minimo) ? 1 : 0;
  return m;
}

// Descriptor de la construcción: cuadrícula G×G ajustada a su caja, con la
// parte de cada celda que está cubierta y su color dominante, + reparto global
// de colores. La cobertura se suaviza con las celdas vecinas: una viga fina
// corrida media celda tiene que seguir pareciéndose a sí misma.
// `giro` (radianes) describe la misma imagen girada alrededor de su centro.
function describir(img, mascara, giro = 0) {
  const { w, h, datos } = img;
  const co = Math.cos(giro), se = Math.sin(giro), cx = w / 2, cy = h / 2;
  const girar = (x, y) => [cx + (x - cx) * co - (y - cy) * se, cy + (x - cx) * se + (y - cy) * co];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, area = 0;
  let pMinX = w, pMinY = h, pMaxX = -1, pMaxY = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!mascara[y * w + x]) continue;
    area++;
    if (x < pMinX) pMinX = x; if (x > pMaxX) pMaxX = x;
    if (y < pMinY) pMinY = y; if (y > pMaxY) pMaxY = y;
    const [xr, yr] = giro ? girar(x, y) : [x, y];
    if (xr < minX) minX = xr; if (xr > maxX) maxX = xr;
    if (yr < minY) minY = yr; if (yr > maxY) maxY = yr;
  }
  if (pMaxX < 0) return null;
  const bw = maxX - minX + 1, bh = maxY - minY + 1;
  const lado = Math.max(bw, bh);
  // la caja se centra en un cuadrado: así se compara también la proporción
  const ox = minX - (lado - bw) / 2, oy = minY - (lado - bh) / 2;
  const cuenta = new Float32Array(G * G);
  const total = new Float32Array(G * G);
  const porClase = new Float32Array(G * G * N_CLASES);
  const hist = new Float32Array(N_CLASES);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [xr, yr] = giro ? girar(x, y) : [x, y];
    const gx = Math.floor(((xr - ox) / lado) * G), gy = Math.floor(((yr - oy) / lado) * G);
    if (gx < 0 || gy < 0 || gx >= G || gy >= G) continue;
    const c = gy * G + gx;
    total[c]++;
    if (!mascara[y * w + x]) continue;
    const i = (y * w + x) * 4;
    const k = claseDeColor(datos[i], datos[i + 1], datos[i + 2]);
    cuenta[c]++;
    porClase[c * N_CLASES + k]++;
    hist[k]++;
  }
  // cobertura (0–1) y clase de cada celda, suavizadas con las 8 vecinas
  const cob = new Float32Array(G * G);
  const clase = new Int8Array(G * G).fill(-1);
  const votos = new Float32Array(N_CLASES);
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
    let suma = 0, pesos = 0;
    votos.fill(0);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = gx + dx, y = gy + dy;
      const p = (dx ? 1 : 2) * (dy ? 1 : 2);
      pesos += p;
      if (x < 0 || y < 0 || x >= G || y >= G) continue;
      const c = y * G + x;
      if (!total[c]) continue;
      suma += p * cuenta[c] / total[c];
      for (let k = 0; k < N_CLASES; k++) votos[k] += p * porClase[c * N_CLASES + k];
    }
    const c = gy * G + gx;
    cob[c] = suma / pesos;
    if (cob[c] < 0.04) { cob[c] = 0; continue; }
    let mejor = 0;
    for (let k = 1; k < N_CLASES; k++) if (votos[k] > votos[mejor]) mejor = k;
    clase[c] = mejor;
  }
  let suma = 0;
  for (let k = 0; k < N_CLASES; k++) suma += hist[k];
  if (suma) for (let k = 0; k < N_CLASES; k++) hist[k] /= suma;
  return {
    cob, clase, hist: Array.from(hist),
    proporcion: bw / bh,
    cobertura: area / (w * h),
    caja: { x: pMinX / w, y: pMinY / h, w: (pMaxX - pMinX + 1) / w, h: (pMaxY - pMinY + 1) / h },
    tocaBorde: pMinX <= 1 || pMinY <= 1 || pMaxX >= w - 2 || pMaxY >= h - 2,
  };
}

// Descriptor de un render del motor (PNG con fondo transparente).
export async function describirRender(dataURL) {
  const img = await cargarImagen(dataURL);
  const px = leerPixeles(img);
  if (!px) return null;
  const d = describir(px, mascaraPorAlfa(px));
  // modelo casi sin colores (vigas grises y pines negros): se compara sobre
  // todo por la forma
  if (d) d.acromatico = d.hist[NEGRO] + d.hist[GRIS] + d.hist[BLANCO] >= 0.8;
  return d;
}

// La foto se describe también un poco girada para cada lado: junto con las
// referencias (una cada 20°) cubre cualquier giro de la construcción sobre la mesa.
const GIROS_FOTO = [-7, 7];

// Descriptor de una foto (cámara o archivo). Con `grises: true` se recorta
// pensando en piezas grises (ver mascaraPorFondo).
export function describirFoto(fuente, { grises = false } = {}) {
  const px = leerPixeles(fuente);
  if (!px) return { error: 'No se pudo leer la imagen.' };
  const { mascara, fondo } = mascaraPorFondo(px, grises);
  limpiarMascara(mascara, px.w, px.h);
  const d = describir(px, mascara);
  const consejo = grises
    ? 'Ponela sobre una hoja lisa (mejor si es de color), con buena luz, y sacá la foto desde arriba.'
    : 'Ponela sobre una hoja blanca, con buena luz, y acercá la cámara.';
  if (!d || d.cobertura < (grises ? 0.006 : 0.012)) {
    return { error: 'No encuentro la construcción en la foto. ' + consejo };
  }
  if (d.cobertura > (grises ? 0.6 : 0.8)) {
    return { error: 'No puedo separar la construcción del fondo (ocupa casi toda la foto, hay mucha sombra o el fondo no es liso). ' + consejo };
  }
  d.fondo = fondo;
  d.grises = grises;
  d.giros = GIROS_FOTO.map(g => describir(px, mascara, g * Math.PI / 180)).filter(Boolean);
  return d;
}

export function cargarImagen(url) {
  return new Promise((ok, mal) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => mal(new Error('No se pudo cargar la imagen.'));
    img.src = url;
  });
}

// ============================================================
// Comparación de dos descriptores
// ============================================================

// La caja de la foto nunca calza al píxel con la del render: se prueba
// también corriendo la cuadrícula una celda para cada lado y se toma lo mejor.
const CORRIMIENTOS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];

// a: la foto; b: la referencia.
export function compararDescriptores(a, b) {
  let mejorForma = 0, mejorLugar = 0;
  for (const [dx, dy] of CORRIMIENTOS) {
    let inter = 0, union = 0, lugar = 0;
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
      const ca = y * G + x;
      const xb = x + dx, yb = y + dy;
      const cb = (xb >= 0 && yb >= 0 && xb < G && yb < G) ? yb * G + xb : -1;
      const oa = a.cob[ca], ob = cb < 0 ? 0 : b.cob[cb];
      if (!oa && !ob) continue;
      const mn = oa < ob ? oa : ob;
      union += oa > ob ? oa : ob;
      if (mn > 0) { inter += mn; lugar += mn * AFINIDAD[a.clase[ca]][b.clase[cb]]; }
    }
    if (!union) continue;
    const forma = inter / union, lug = lugar / union;
    if (forma + lug > mejorForma + mejorLugar) { mejorForma = forma; mejorLugar = lug; }
  }
  // reparto de colores: intersección de histogramas, con medio punto para
  // lo que quedó sin pareja pero tiene un color vecino del otro lado
  let comun = 0;
  const sobraA = [], sobraB = [];
  for (let k = 0; k < N_CLASES; k++) {
    const m = Math.min(a.hist[k], b.hist[k]);
    comun += m;
    sobraA.push(a.hist[k] - m); sobraB.push(b.hist[k] - m);
  }
  let vecino = 0;
  for (let i = 0; i < N_CLASES; i++) for (let j = 0; j < N_CLASES; j++) {
    if (i === j || AFINIDAD[i][j] <= 0) continue;
    const m = Math.min(sobraA[i], sobraB[j]);
    if (m > 0) { vecino += m * AFINIDAD[i][j]; sobraA[i] -= m; sobraB[j] -= m; }
  }
  const colores = Math.min(1, comun + vecino);
  // con vigas grises el color casi no dice nada (y el tono cambia de un kit a
  // otro): manda la forma
  const total = b.acromatico
    ? 0.7 * mejorForma + 0.2 * mejorLugar + 0.1 * colores
    : 0.25 * mejorForma + 0.5 * mejorLugar + 0.25 * colores;
  return { forma: mejorForma, lugar: mejorLugar, colores, total };
}

// ============================================================
// Referencias: el modelo de la guía dibujado desde muchos ángulos
// ============================================================

// Direcciones de cámara: alrededor del modelo cada 20° y a cinco alturas
// (desde casi de frente hasta casi desde arriba, que es como se fotografía
// una construcción plana apoyada en la mesa).
export function direccionesDeReferencia() {
  const dirs = [];
  for (const elev of [12, 28, 44, 60, 80]) {
    const e = elev * Math.PI / 180;
    for (let g = 0; g < 360; g += 20) {
      const y = g * Math.PI / 180;
      dirs.push([Math.cos(e) * Math.sin(y), Math.sin(e), Math.cos(e) * Math.cos(y)]);
    }
  }
  return dirs;
}

// Prepara las referencias de una guía. `motor` es el de lego-render.js.
// Devuelve { vistas: [{dir, desc}], pasos, parciales: Map } — los modelos
// parciales (pasos intermedios) se dibujan recién cuando hacen falta.
export async function prepararReferencias(motor, pasos, avance) {
  const todas = pasos.flatMap(p => p.piezas);
  const dirs = direccionesDeReferencia();
  const vistas = [];
  for (let i = 0; i < dirs.length; i++) {
    const url = await motor.fotoModelo(todas, { ancho: 300, alto: 260, dir: dirs[i], margen: 1.1 });
    const desc = url ? await describirRender(url) : null;
    if (desc) vistas.push({ dir: dirs[i], desc });
    if (avance) avance((i + 1) / dirs.length);
  }
  const grises = vistas.filter(v => v.desc.acromatico).length > vistas.length / 2;
  return { vistas, pasos, parciales: new Map(), motor, grises };
}

async function descriptorParcial(ref, hastaPaso, dir) {
  const k = hastaPaso + '|' + dir.map(v => v.toFixed(3)).join(',');
  if (ref.parciales.has(k)) return ref.parciales.get(k);
  const piezas = ref.pasos.slice(0, hastaPaso + 1).flatMap(p => p.piezas);
  let desc = null;
  if (piezas.length) {
    const url = await ref.motor.fotoModelo(piezas, { ancho: 300, alto: 260, dir, margen: 1.1 });
    desc = url ? await describirRender(url) : null;
  }
  ref.parciales.set(k, desc);
  return desc;
}

// ============================================================
// Evaluación local completa
// ============================================================

// Del valor crudo de la comparación (0–1) a un puntaje de 0 a 100. Los
// extremos salen de pruebas con imágenes sintéticas: el mismo modelo visto
// desde un ángulo que no está entre las referencias da entre 0.65 y 0.8; un
// modelo distinto (otro desafío, con colores parecidos) queda cerca de 0.5.
const CRUDO_MIN = 0.42, CRUDO_MAX = 0.8;
// Con vigas grises (se compara casi solo la silueta, que es fina) el mismo
// modelo da entre 0.65 y 0.85, y uno distinto no pasa de 0.46.
const CRUDO_MIN_GRISES = 0.45, CRUDO_MAX_GRISES = 0.75;
export function puntajeDesdeCrudo(v, grises = false) {
  const [a, b] = grises ? [CRUDO_MIN_GRISES, CRUDO_MAX_GRISES] : [CRUDO_MIN, CRUDO_MAX];
  return Math.round(100 * Math.max(0, Math.min(1, (v - a) / (b - a))));
}

function nombreNivel(p) {
  if (p >= 85) return { clave: 'excelente', texto: '¡Excelente! Quedó casi igual al modelo.' };
  if (p >= 65) return { clave: 'muybien', texto: '¡Muy bien! Se parece mucho al modelo.' };
  if (p >= 40) return { clave: 'encamino', texto: 'Vas en camino: todavía hay diferencias con el modelo.' };
  return { clave: 'revisar', texto: 'Todavía no se parece al modelo: revisá los pasos de la guía.' };
}

// Piezas de la guía agrupadas por clase de color: [{clase, items:[{nombre, cantidad, paso}]}]
function piezasPorColor(pasos) {
  const mapa = new Map();
  pasos.forEach((p, i) => {
    for (const g of piezasAgrupadas(p.piezas)) {
      if (g.cruda) continue;
      const c = colorPorCodigoLdraw(g.color);
      const info = piezaPorClave(g.pieza);
      if (!c || !info) continue;
      const k = claseDeHex(c.hex);
      if (!mapa.has(k)) mapa.set(k, []);
      mapa.get(k).push({ nombre: info.nombre, color: c.nombre, cantidad: g.cantidad, paso: i + 1 });
    }
  });
  return mapa;
}

// foto: descriptor de describirFoto(). Devuelve el resultado listo para mostrar.
export async function evaluarLocal(ref, foto) {
  if (!ref || !ref.vistas.length) return { error: 'No se pudo dibujar el modelo de referencia.' };
  if (foto.error) return { error: foto.error };

  let mejor = null;
  for (const f of [foto, ...(foto.giros || [])]) {
    for (const v of ref.vistas) {
      const c = compararDescriptores(f, v.desc);
      if (!mejor || c.total > mejor.c.total) mejor = { c, v, f };
    }
  }
  let puntaje = puntajeDesdeCrudo(mejor.c.total, ref.grises);

  // ¿se parece más a un paso intermedio? (construcción a medio hacer)
  const nPasos = ref.pasos.length;
  let pasoEstimado = nPasos, crudoPaso = mejor.c.total;
  for (let i = 0; i < nPasos - 1; i++) {
    const d = await descriptorParcial(ref, i, mejor.v.dir);
    if (!d) continue;
    const c = compararDescriptores(mejor.f, d);
    if (c.total > crudoPaso + 0.04) { crudoPaso = c.total; pasoEstimado = i + 1; }
  }
  // una construcción a medio hacer no puede puntuar más que su avance
  if (pasoEstimado < nPasos) puntaje = Math.min(puntaje, Math.round(100 * pasoEstimado / nPasos) - 5);

  // observaciones sobre los colores
  const observaciones = [];
  const porColor = piezasPorColor(ref.pasos);
  const hRef = mejor.v.desc.hist;
  for (let k = 0; k < N_CLASES; k++) {
    const esperado = hRef[k], visto = foto.hist[k];
    const sinColor = k === NEGRO || k === GRIS || k === BLANCO;
    if (ref.grises && sinColor) continue;   // el tono de gris cambia de un kit a otro
    if (esperado >= 0.06 && visto < esperado * 0.35 && porColor.has(k)) {
      const items = (porColor.get(k) || []).slice(0, 3)
        .map(it => `${it.cantidad} × ${it.nombre} (paso ${it.paso})`).join(', ');
      observaciones.push({ tipo: 'falta', texto: `Casi no veo ${CLASES_COLOR[k]}${items ? ': revisá ' + items : ''}.` });
    } else if (visto >= 0.12 && esperado < 0.02 && k !== GRIS && k !== BLANCO) {
      const vecinoEsperado = AFINIDAD[k].some((a, j) => j !== k && a > 0 && hRef[j] >= 0.06);
      if (!vecinoEsperado) observaciones.push({ tipo: 'sobra', texto: `Veo bastante ${CLASES_COLOR[k]}, y la guía no usa piezas de ese color.` });
    }
  }
  if (mejor.c.forma < 0.5) {
    const pr = mejor.v.desc.proporcion, pf = foto.proporcion;
    if (pf > pr * 1.35) observaciones.push({ tipo: 'forma', texto: 'La construcción se ve más ancha (o más baja) que el modelo.' });
    else if (pf < pr / 1.35) observaciones.push({ tipo: 'forma', texto: 'La construcción se ve más alta (o más angosta) que el modelo.' });
    else observaciones.push({ tipo: 'forma', texto: 'La silueta no coincide del todo con el modelo: fijate si falta alguna parte.' });
  }
  if (ref.grises) {
    if (puntaje < 85) observaciones.push({ tipo: 'foto', texto: 'Acomodá el mecanismo en escuadra, igual que en el dibujo, y sacá la foto bien desde arriba.' });
    if (foto.fondo && foto.fondo.s < 0.25) observaciones.push({ tipo: 'foto', texto: 'Con piezas grises la comparación sale mejor sobre una hoja lisa de color (una cartulina): ahí las sombras no molestan.' });
  } else if (foto.fondo && foto.fondo.s >= 0.25) {
    observaciones.push({ tipo: 'foto', texto: 'El fondo de la foto tiene color: sobre una hoja blanca la comparación sale mucho mejor.' });
  }
  if (foto.tocaBorde) observaciones.push({ tipo: 'foto', texto: 'La construcción toca el borde de la foto: alejá un poco la cámara para que entre entera.' });
  if (pasoEstimado < nPasos) {
    observaciones.unshift({ tipo: 'avance', texto: `Se parece más al modelo del paso ${pasoEstimado} de ${nPasos}: ¿faltan los últimos pasos?` });
  }

  return {
    puntaje,
    nivel: nombreNivel(puntaje),
    forma: Math.round(mejor.c.forma * 100),
    colores: Math.round(mejor.c.colores * 100),
    lugar: Math.round(mejor.c.lugar * 100),
    crudo: mejor.c.total,
    dir: mejor.v.dir,
    pasoEstimado, nPasos,
    observaciones,
  };
}

// ============================================================
// Evaluación con IA (Claude con visión)
// ============================================================

export const MODELOS_IA = [
  { id: 'claude-opus-5-5', nombre: 'Claude Opus 5.5 (recomendado)' },
  { id: 'claude-sonnet-5-5', nombre: 'Claude Sonnet 5.5 (más rápido y económico)' },
  { id: 'claude-haiku-5-5', nombre: 'Claude Haiku 5.5 (el más económico)' },
];

// Si el modelo rechaza un pedido, la API puede reintentarlo sola con otro
// modelo. Haiku no tiene ese respaldo del lado del servidor.
const MODELOS_CON_RESPALDO = new Set(['claude-opus-5-5', 'claude-sonnet-5-5']);

const ESTADOS_PASO = ['bien', 'con_errores', 'falta', 'no_se_ve'];

const ESQUEMA_EVALUACION = {
  type: 'object',
  additionalProperties: false,
  required: ['es_la_construccion', 'parecido', 'completitud', 'fidelidad', 'calidad', 'pasos', 'aciertos', 'mejoras', 'mensaje'],
  properties: {
    es_la_construccion: { type: 'boolean', description: 'true si en la foto se ve una construcción con bloques que intenta ser el modelo de la guía.' },
    parecido: { type: 'integer', description: 'Parecido global con el modelo terminado, de 0 a 100.' },
    completitud: { type: 'integer', description: 'Qué parte de las piezas y los pasos de la guía está presente, de 0 a 100.' },
    fidelidad: { type: 'integer', description: 'Qué tan bien ubicadas y orientadas están las piezas presentes (colores, posiciones, simetría), de 0 a 100.' },
    calidad: { type: 'integer', description: 'Calidad de la construcción visible en la foto: piezas bien encastradas, sin huecos, derecha y firme, de 0 a 100.' },
    pasos: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['paso', 'estado', 'comentario'],
        properties: {
          paso: { type: 'integer' },
          estado: { type: 'string', enum: ESTADOS_PASO },
          comentario: { type: 'string' },
        },
      },
    },
    aciertos: { type: 'array', items: { type: 'string' } },
    mejoras: { type: 'array', items: { type: 'string' } },
    mensaje: { type: 'string', description: 'Devolución breve y alentadora para el equipo, en español rioplatense.' },
  },
};

const SISTEMA_EVALUACION = `Sos un docente de taller de robótica y construcción que evalúa lo que arman chicos de escuela con piezas tipo LEGO: ladrillos clásicos, o vigas con agujeros y pines del kit Mindstorms NXT. Te dan la guía de armado (pasos y piezas), una imagen del modelo terminado dibujado en 3D y la foto de lo que construyó un equipo.

Compará la foto con el modelo y evaluá solo lo que se puede ver. La foto está sacada con una cámara común, desde un ángulo cualquiera, con la luz del aula: el ángulo, las sombras y los tonos de color distintos a los del dibujo no son errores. Sí son errores las piezas que faltan, sobran o están en otro lugar, los colores cambiados entre partes, las partes torcidas o mal encastradas y lo que rompe la simetría del modelo. Si una parte queda tapada en la foto, marcala como "no_se_ve" en vez de suponer que está mal.

Sé exigente pero justo con los puntajes: una construcción igual al modelo merece 90 o más; una a la que le falta un paso entero no debería pasar de 75. Si en la foto no hay una construcción de bloques, o es claramente otra cosa, poné es_la_construccion en false y puntajes bajos.

Si la guía es un mecanismo de vigas y pines: las vigas pueden ser de otro tono de gris (o de otro color) que en el dibujo y eso no es un error; lo que importa es el largo de cada viga, en qué agujero va cada pin y qué viga va arriba de cuál. Las uniones con un solo pin son bisagras: si una parte móvil aparece girada respecto del dibujo, no es un error de armado (mencionalo solo como sugerencia para la foto). Sí es un error un pin que falta, una viga de otro largo o tomada por otro agujero, o una unión que tenía que ser rígida (dos pines) y quedó con uno. En "calidad" mirá que los pines estén hundidos hasta el tope y las vigas bien apoyadas una sobre otra.

La devolución la van a leer los chicos: escribila en español rioplatense, corta, concreta y alentadora, nombrando las piezas por su lugar y su color o su largo ("la placa azul del tablero", "la viga de 9 de la base"), sin tecnicismos.`;

// Texto de la guía que recibe la IA (pasos, piezas y criterios).
export function textoGuiaParaIA(guia) {
  const L = [];
  L.push(`Guía: ${guia.titulo || 'Construcción LEGO'}`);
  if (guia.descripcion) L.push(guia.descripcion);
  L.push('');
  guia.pasos.forEach((p, i) => {
    L.push(`Paso ${i + 1}: ${p.titulo || ''}`.trim());
    if (p.consigna) L.push('  ' + p.consigna);
    const piezas = piezasAgrupadas(p.piezas).map(g => {
      const info = piezaPorClave(g.pieza);
      const c = colorPorCodigoLdraw(g.color);
      return `${g.cantidad} × ${info ? info.nombre : g.pieza}${c ? ' ' + c.nombre.toLowerCase() : ''}`;
    });
    if (piezas.length) L.push('  Piezas: ' + piezas.join(', '));
  });
  if (guia.criterios && guia.criterios.length) {
    L.push('');
    L.push('Qué mirar especialmente:');
    guia.criterios.forEach(c => L.push('- ' + c));
  }
  return L.join('\n');
}

// Consigna para pegar en cualquier IA con visión (ChatGPT, Claude, Gemini…)
// junto con la imagen comparativa, cuando no hay clave de API.
export function promptParaOtraIA(guia) {
  return `${SISTEMA_EVALUACION}

${textoGuiaParaIA(guia)}

Te adjunto una imagen con dos partes: a la izquierda el MODELO terminado (dibujo 3D, dos vistas) y a la derecha la FOTO de lo que armó el equipo.

Respondé con este formato:
PARECIDO: (0 a 100)
COMPLETITUD: (0 a 100)
FIDELIDAD: (0 a 100)
CALIDAD DE LA CONSTRUCCIÓN: (0 a 100)
PASO POR PASO: (para cada paso: bien / con errores / falta / no se ve, y por qué)
LO QUE ESTÁ BIEN: (lista corta)
PARA MEJORAR: (lista corta)
MENSAJE PARA EL EQUIPO: (2 o 3 oraciones)`;
}

function base64DeDataURL(url) {
  const i = String(url).indexOf(',');
  return i < 0 ? '' : url.slice(i + 1);
}
function tipoDeDataURL(url) {
  const m = /^data:([^;,]+)/.exec(String(url));
  return m ? m[1] : 'image/jpeg';
}

function limitar(n) {
  n = Math.round(Number(n));
  return isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
}

class ErrorIA extends Error {
  constructor(mensaje, tipo) { super(mensaje); this.tipo = tipo; }
}

async function pedirAClaude(apiKey, cuerpo, conRespaldo) {
  const cabeceras = {
    'content-type': 'application/json',
    'x-api-key': apiKey,
    'anthropic-version': '2026-10-21',
    // el pedido sale del navegador del docente, con su propia clave
    'anthropic-dangerous-direct-browser-access': 'true',
  };
  const datos = { ...cuerpo };
  if (conRespaldo) {
    cabeceras['anthropic-beta'] = 'server-side-fallback-2026-07-01';
    datos.fallbacks = 'default';
  }
  let resp;
  try {
    resp = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: cabeceras, body: JSON.stringify(datos) });
  } catch (e) {
    throw new ErrorIA('No se pudo conectar con la IA. Revisá la conexión a internet (o si la red de la escuela bloquea api.anthropic.com).', 'red');
  }
  let json = null;
  try { json = await resp.json(); } catch (e) { /* respuesta sin cuerpo JSON */ }
  if (!resp.ok) {
    const detalle = (json && json.error && json.error.message) || '';
    const error = new ErrorIA(detalle || ('Error ' + resp.status), 'api');
    error.status = resp.status;
    throw error;
  }
  return json;
}

function mensajeDeErrorApi(e) {
  switch (e.status) {
    case 401: return 'La clave de API no es válida. Copiala de nuevo desde la consola de Anthropic.';
    case 403: return 'Esa clave no tiene permiso para usar este modelo.';
    case 404: return 'El modelo elegido no está disponible para esta clave. Probá con otro modelo.';
    case 413: return 'La foto es demasiado pesada. Sacala de nuevo o subí una más chica.';
    case 429: return 'Se alcanzó el límite de uso de la clave. Esperá un minuto y probá de nuevo.';
    case 529: return 'La IA está con mucha demanda en este momento. Probá de nuevo en un rato.';
    default:
      if (e.status >= 500) return 'La IA tuvo un problema del lado del servidor. Probá de nuevo en un rato.';
      return 'La IA rechazó el pedido: ' + e.message;
  }
}

// Evalúa la foto con Claude. Devuelve el objeto del esquema (con los puntajes
// acotados a 0–100) más { modelo } con el modelo que respondió.
//   foto, referencia: dataURL (JPEG o PNG)
//   guia: { titulo, descripcion, pasos, criterios }
export async function evaluarConIA({ apiKey, modelo, foto, referencia, guia, local }) {
  if (!apiKey) throw new ErrorIA('Falta la clave de API.', 'config');
  const contenido = [
    { type: 'text', text: 'Imagen 1 — MODELO TERMINADO (dibujo 3D de la guía, visto de adelante y de atrás):' },
    { type: 'image', source: { type: 'base64', media_type: tipoDeDataURL(referencia), data: base64DeDataURL(referencia) } },
    { type: 'text', text: 'Imagen 2 — FOTO de lo que construyó el equipo:' },
    { type: 'image', source: { type: 'base64', media_type: tipoDeDataURL(foto), data: base64DeDataURL(foto) } },
    {
      type: 'text',
      text: textoGuiaParaIA(guia)
        + (local && !local.error
          ? `\n\nDato orientativo: una comparación automática de siluetas y colores le dio ${local.puntaje}/100 a esta foto. Puede fallar con la luz o el ángulo: confiá en lo que ves.`
          : '')
        + '\n\nEvaluá la construcción de la foto contra el modelo.',
    },
  ];
  const cuerpo = {
    model: modelo || MODELOS_IA[0].id,
    max_tokens: 16000,
    system: SISTEMA_EVALUACION,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: ESQUEMA_EVALUACION } },
    messages: [{ role: 'user', content: contenido }],
  };

  let json;
  const conRespaldo = MODELOS_CON_RESPALDO.has(cuerpo.model);
  try {
    json = await pedirAClaude(apiKey, cuerpo, conRespaldo);
  } catch (e) {
    // si la cuenta no tiene habilitado el respaldo automático, se pide sin él
    if (conRespaldo && e.tipo === 'api' && e.status === 400 && /fallback|beta/i.test(e.message)) {
      try { json = await pedirAClaude(apiKey, cuerpo, false); }
      catch (e2) { throw new ErrorIA(e2.tipo === 'api' ? mensajeDeErrorApi(e2) : e2.message, e2.tipo); }
    } else {
      throw new ErrorIA(e.tipo === 'api' ? mensajeDeErrorApi(e) : e.message, e.tipo);
    }
  }

  if (json.stop_reason === 'refusal') throw new ErrorIA('La IA no quiso evaluar esta foto. Probá con otra foto donde se vea solo la construcción.', 'rechazo');
  if (json.stop_reason === 'max_tokens') throw new ErrorIA('La respuesta de la IA quedó cortada. Probá de nuevo.', 'corte');
  const bloque = (json.content || []).find(b => b.type === 'text');
  let r;
  try { r = JSON.parse(bloque.text); }
  catch (e) { throw new ErrorIA('La IA respondió algo que no se pudo leer. Probá de nuevo.', 'formato'); }

  for (const k of ['parecido', 'completitud', 'fidelidad', 'calidad']) r[k] = limitar(r[k]);
  r.pasos = Array.isArray(r.pasos) ? r.pasos.filter(p => p && ESTADOS_PASO.includes(p.estado)) : [];
  r.aciertos = Array.isArray(r.aciertos) ? r.aciertos : [];
  r.mejoras = Array.isArray(r.mejoras) ? r.mejoras : [];
  r.modelo = json.model || cuerpo.model;
  return r;
}
