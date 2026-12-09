// Desafíos LEGO con cámara e IA (lego-desafios.html).
//
// Flujo: elegir un desafío (o la guía que está en el editor) → hoja A4 de una
// página con la guía → foto de la construcción → comparación local contra el
// modelo 3D → (opcional) devolución de una IA con visión.

import { piezaPorClave, colorPorCodigoLdraw, registrarPiezaImportada } from './lego-catalogo.js';
import { parsearTexto, piezasAgrupadas } from './lego-modelo.js';
import { motorLego } from './lego-render.js';
import { DESAFIOS_LEGO } from './lego-desafios-datos.js';
import {
  prepararReferencias, describirFoto, evaluarLocal, evaluarConIA, promptParaOtraIA,
  cargarImagen, MODELOS_IA,
} from './lego-evaluar.js';

const CLAVE_EDITOR = 'gen_fichas_lego';          // borrador del editor (lego-fichas.js)
const CLAVE_API = 'lego_desafios_clave_api';
const CLAVE_MODELO = 'lego_desafios_modelo_ia';
const CLAVE_TABLA = 'lego_desafios_resultados';
const MAX_PASOS_HOJA = 9;
const ACENTOS = {
  puente: '#d62828', grua: '#e09f00', pinza: '#7a3fb5', limpia: '#1d64c8',
  'puente-ladrillos': '#d62828', 'grua-ladrillos': '#e09f00', 'avion-ladrillos': '#1d64c8',
  editor: '#2a7f62',
};
const GRUPOS = [
  { kit: 'nxt', titulo: 'Mecanismos con vigas y pines (kit NXT)' },
  { kit: 'clasico', titulo: 'Con ladrillos clásicos' },
  { kit: 'editor', titulo: 'Tu guía' },
];

const $ = (id) => document.getElementById(id);

let guias = [];            // [{id, emoji, nombre, minutos, objetivo, prueba, criterios, titulo, descripcion, pasos}]
let actual = null;         // guía elegida
let referencias = null;    // prepararReferencias() de la guía elegida
let turno = 0;             // para descartar trabajos viejos al cambiar de guía
let fotoActual = null;     // { lienzo, url } — la foto sacada
let ultimoLocal = null;    // resultado de evaluarLocal
let ultimaIA = null;       // resultado de evaluarConIA
let refIA = null;          // imagen del modelo para la IA (dos vistas)
let flujo = null;          // MediaStream de la cámara
let camaraFrontal = false;

// ============================================================
// Utilidades
// ============================================================
function toast(msg) {
  const t = $('toast');
  if (!t) { alert(msg); return; }
  t.textContent = msg;
  t.classList.add('toast--visible');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => t.classList.remove('toast--visible'), 3500);
}

function el(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto != null) e.textContent = texto;
  return e;
}

function descargar(url, nombre) {
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function copiar(texto, msg) {
  const listo = () => toast(msg || 'Copiado al portapapeles.');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(texto).then(listo, () => copiarViejo(texto, listo));
  } else copiarViejo(texto, listo);
}
function copiarViejo(texto, listo) {
  const ta = document.createElement('textarea');
  ta.value = texto;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
  listo();
}

function colorDePuntaje(p) {
  if (p >= 85) return '#2a9d8f';
  if (p >= 65) return '#6a994e';
  if (p >= 40) return '#e09f3e';
  return '#d62828';
}

let _motor = null;
function motor() {
  if (!_motor) {
    _motor = motorLego().catch((e) => {
      console.error('motor LEGO:', e);
      _motor = null;
      toast('No se pudo iniciar el motor 3D. ¿El navegador tiene WebGL?');
      throw e;
    });
  }
  return _motor;
}

function todasLasPiezas(g) { return g.pasos.flatMap(p => p.piezas); }

// ============================================================
// Guías disponibles
// ============================================================
function cargarGuias() {
  guias = DESAFIOS_LEGO.map((d) => {
    const { doc } = parsearTexto(d.texto);
    return {
      id: d.id, kit: d.kit, vista: d.vista, maquina: d.maquina, emoji: d.emoji, nombre: d.nombre, minutos: d.minutos,
      objetivo: d.objetivo, prueba: d.prueba, criterios: d.criterios,
      titulo: doc.titulo, descripcion: doc.descripcion, pasos: doc.pasos,
    };
  });
  const propia = guiaDelEditor();
  if (propia) guias.push(propia);
}

// La guía que el docente tiene armada en lego.html (se guarda sola en el navegador).
function guiaDelEditor() {
  try {
    const s = JSON.parse(localStorage.getItem(CLAVE_EDITOR) || 'null');
    if (!s || !Array.isArray(s.pasos)) return null;
    (s.piezasImportadas || []).forEach(p => registrarPiezaImportada(p));
    const pasos = s.pasos
      .filter(p => p && Array.isArray(p.piezas) && p.piezas.length)
      .map(p => ({ titulo: p.titulo || '', consigna: p.consigna || '', notas: p.notas || '', piezas: p.piezas }));
    if (!pasos.length) return null;
    return {
      id: 'editor', kit: 'editor', emoji: '📝', nombre: 'Mi guía del editor', minutos: null,
      objetivo: s.descripcion || '', prueba: '', criterios: [],
      titulo: s.titulo || 'Mi guía', descripcion: s.descripcion || '', pasos,
    };
  } catch (e) { return null; }
}

function pintarTarjetas() {
  const cont = $('dzTarjetas');
  cont.innerHTML = '';
  let kit = null;
  for (const g of guias) {
    if (g.kit !== kit) {
      kit = g.kit;
      const grupo = GRUPOS.find(x => x.kit === kit);
      if (grupo) cont.appendChild(el('h3', 'dz-tarjetas__grupo', grupo.titulo));
    }
    const b = el('button', 'dz-tarjeta');
    b.type = 'button';
    b.dataset.id = g.id;
    const marco = el('div', 'dz-tarjeta__img');
    const img = el('img');
    img.alt = g.nombre;
    marco.appendChild(img);
    const n = todasLasPiezas(g).length;
    b.append(
      marco,
      el('span', 'dz-tarjeta__nombre', `${g.emoji} ${g.nombre}`),
      el('span', 'dz-tarjeta__dato', `${g.maquina ? g.maquina + ' · ' : ''}${g.minutos ? g.minutos + ' min · ' : ''}${g.pasos.length} pasos · ${n} piezas`),
      el('span', 'dz-tarjeta__desc', g.id === 'editor' ? (g.titulo || '') : g.objetivo),
    );
    b.addEventListener('click', () => elegir(g.id));
    cont.appendChild(b);
    motor().then(m => m.fotoModelo(todasLasPiezas(g), { ancho: 520, alto: 400, dir: g.vista }))
      .then((url) => { if (url) img.src = url; })
      .catch(() => { /* sin motor: la tarjeta queda sin imagen */ });
  }
}

// ============================================================
// Elegir una guía
// ============================================================
async function elegir(id) {
  const g = guias.find(x => x.id === id) || guias[0];
  if (!g) return;
  actual = g;
  referencias = null;
  refIA = null;
  ultimoLocal = null;
  ultimaIA = null;
  const miTurno = ++turno;
  document.querySelectorAll('.dz-tarjeta').forEach(t => t.classList.toggle('dz-tarjeta--activa', t.dataset.id === g.id));
  try { history.replaceState(null, '', '?d=' + encodeURIComponent(g.id)); } catch (e) { /* file:// */ }

  $('cajaPrompt').textContent = promptParaOtraIA(g);
  $('dzResultado').style.display = 'none';
  $('dzResultadoIA').innerHTML = '';
  $('dzAnotar').disabled = true;

  // imagen grande del modelo terminado
  const ref = $('dzRef');
  ref.innerHTML = '';
  $('dzEstadoRef').textContent = 'Dibujando el modelo…';
  try {
    const m = await motor();
    const url = await m.fotoModelo(todasLasPiezas(g), { ancho: 1000, alto: 800, dir: g.vista });
    if (miTurno !== turno) return;
    const img = el('img');
    img.alt = 'Modelo terminado: ' + g.nombre;
    img.src = url;
    ref.appendChild(img);
  } catch (e) {
    $('dzEstadoRef').textContent = 'No se pudo dibujar el modelo.';
    return;
  }

  await armarHoja(miTurno);
  if (miTurno !== turno) return;

  // referencias para la comparación (el modelo visto desde muchos ángulos)
  try {
    const m = await motor();
    const r = await prepararReferencias(m, g.pasos, (av) => {
      if (miTurno === turno) $('dzEstadoRef').textContent = `Preparando la comparación… ${Math.round(av * 100)} %`;
    });
    if (miTurno !== turno) return;
    referencias = r;
    $('dzEstadoRef').textContent = 'Listo para comparar.';
    if (fotoActual) evaluarFoto();
  } catch (e) {
    console.error(e);
    $('dzEstadoRef').textContent = 'No se pudo preparar la comparación.';
  }
}

// ============================================================
// Hoja A4 de una página
// ============================================================
async function construirHoja(g, resaltar) {
  const m = await motor();
  const hoja = el('div', 'dz-hoja');
  hoja.style.setProperty('--acento', ACENTOS[g.id] || '#d62828');
  const pasos = g.pasos.slice(0, MAX_PASOS_HOJA);
  if (pasos.length > 4) hoja.classList.add('dz-hoja--muchos');

  // cabecera
  const cab = el('div', 'dz-hoja__cab');
  const izq = el('div');
  izq.append(el('h1', 'dz-hoja__titulo', `${g.emoji} ${g.titulo || g.nombre}`));
  izq.append(el('div', 'dz-hoja__sub', g.maquina ? `Mecanismo: ${g.maquina.toLowerCase()} · armalo, probalo y sacale la foto` : 'Guía de armado · construí, hacé la prueba y sacale la foto'));
  cab.append(izq);
  if (g.minutos) cab.append(el('div', 'dz-hoja__tiempo', `⏱ ${g.minutos} minutos`));
  hoja.append(cab);

  const datos = el('div', 'dz-hoja__datos');
  datos.append(el('span', null, 'Equipo:'), el('span', null, 'Fecha:'));
  hoja.append(datos);
  if (g.objetivo) hoja.append(el('p', 'dz-hoja__objetivo', g.objetivo));

  // modelo terminado + piezas
  const arriba = el('div', 'dz-hoja__arriba');
  const final = el('div', 'dz-hoja__final');
  final.append(el('div', 'dz-hoja__etiqueta', 'Así tiene que quedar'));
  const finalImg = el('div', 'dz-hoja__final-img');
  const imgFinal = el('img');
  imgFinal.alt = 'Modelo terminado';
  imgFinal.src = await m.fotoModelo(todasLasPiezas(g), { ancho: 1100, alto: 800, margen: 1.05, dir: g.vista });
  finalImg.append(imgFinal);
  final.append(finalImg);
  arriba.append(final);

  const piezas = el('div', 'dz-hoja__piezas');
  const grupos = piezasAgrupadas(todasLasPiezas(g));
  const total = grupos.reduce((s, x) => s + x.cantidad, 0);
  piezas.append(el('div', 'dz-hoja__etiqueta', `Buscá estas ${total} piezas`));
  const lista = el('div', 'dz-hoja__piezas-lista');
  for (const gr of grupos) {
    const info = piezaPorClave(gr.pieza);
    const c = colorPorCodigoLdraw(gr.color);
    const item = el('div', 'dz-pieza');
    const im = el('img');
    im.alt = '';
    try {
      const url = gr.cruda ? await m.fotoDat(gr.dat, gr.color, 160) : await m.fotoPieza(gr.pieza, gr.color, 160);
      if (url) im.src = url;
    } catch (e) { /* pieza sin miniatura */ }
    const txt = el('div');
    txt.append(el('div', 'dz-pieza__cant', gr.cantidad + ' ×'));
    txt.append(el('div', 'dz-pieza__nombre', (info ? info.nombre : 'Pieza ' + gr.pieza) + (c ? ' ' + c.nombre.toLowerCase() : '')));
    item.append(im, txt);
    lista.append(item);
  }
  piezas.append(lista);
  arriba.append(piezas);
  hoja.append(arriba);

  // pasos
  const zona = el('div', 'dz-hoja__pasos');
  zona.style.setProperty('--cols', pasos.length <= 4 ? 2 : 3);
  let previas = 0;
  for (let i = 0; i < pasos.length; i++) {
    const p = pasos[i];
    const hasta = g.pasos.slice(0, i + 1).flatMap(x => x.piezas);
    const caja = el('div', 'dz-paso');
    const pc = el('div', 'dz-paso__cab');
    pc.append(el('span', 'dz-paso__num', String(i + 1)), el('span', 'dz-paso__titulo', p.titulo || 'Paso ' + (i + 1)));
    const pi = el('div', 'dz-paso__img');
    const im = el('img');
    im.alt = 'Paso ' + (i + 1);
    im.src = await m.fotoModelo(hasta, { ancho: 900, alto: 640, margen: 1.05, dir: g.vista, atenuarHasta: resaltar ? previas : 0 });
    pi.append(im);
    caja.append(pc, pi);
    if (p.consigna) caja.append(el('p', 'dz-paso__texto', p.consigna));
    zona.append(caja);
    previas = hasta.length;
  }
  hoja.append(zona);

  // pie: qué se evalúa + casillero del puntaje
  const pie = el('div', 'dz-hoja__pie');
  const cr = el('div', 'dz-hoja__criterios');
  if (g.criterios && g.criterios.length) {
    cr.append(el('div', 'dz-hoja__etiqueta', 'Antes de la foto, revisá'));
    const ul = el('ul');
    g.criterios.forEach(c => ul.append(el('li', null, c)));
    cr.append(ul);
  } else {
    cr.append(el('div', 'dz-hoja__etiqueta', 'Antes de la foto, revisá'));
    const ul = el('ul');
    ['Están todas las piezas de la lista.', 'Cada pieza está en su lugar, como en el dibujo.', 'Todo está bien apretado: no quedan huecos.', 'La construcción se mantiene firme.']
      .forEach(c => ul.append(el('li', null, c)));
    cr.append(ul);
  }
  if (g.prueba) {
    const pr = el('p', 'dz-hoja__prueba');
    pr.append(el('strong', null, 'Prueba final: '), document.createTextNode(g.prueba));
    cr.append(pr);
  }
  const pt = el('div', 'dz-hoja__puntaje');
  pt.append(el('div', 'dz-hoja__etiqueta', 'Puntaje'), el('div', 'dz-hoja__puntaje-num', '/100'), el('small', null, 'Lo da la cámara al comparar con el modelo'));
  pie.append(cr, pt);
  hoja.append(pie);
  return hoja;
}

async function armarHoja(miTurno) {
  const g = actual;
  const estado = $('dzEstadoHoja');
  const aviso = $('dzAvisoHoja');
  estado.textContent = 'Armando la hoja…';
  aviso.style.display = 'none';
  try {
    const hoja = await construirHoja(g, $('dzResaltar').checked);
    if (miTurno !== turno) return;
    const marco = $('dzHojaMarco');
    marco.innerHTML = '';
    marco.appendChild(hoja);
    const area = $('areaImpresion');
    area.innerHTML = '';
    area.appendChild(hoja.cloneNode(true));
    ajustarVistaHoja();
    estado.textContent = '';
    if (g.pasos.length > MAX_PASOS_HOJA) {
      aviso.textContent = `Esta guía tiene ${g.pasos.length} pasos: en una sola hoja entran los primeros ${MAX_PASOS_HOJA}. Para un desafío de 10 minutos conviene juntar pasos en el editor (botón «🔁 por capas») o imprimir el manual completo desde el editor.`;
      aviso.style.display = 'block';
    }
  } catch (e) {
    console.error(e);
    estado.textContent = 'No se pudo armar la hoja.';
  }
}

// La hoja mide 210 × 297 mm reales; en pantalla se achica para entrar en la columna.
function ajustarVistaHoja() {
  const marco = $('dzHojaMarco');
  const hoja = marco.querySelector('.dz-hoja');
  if (!hoja) return;
  hoja.style.transform = 'none';
  const k = Math.min(1, marco.clientWidth / hoja.offsetWidth);
  hoja.style.transform = `scale(${k})`;
  marco.style.height = Math.round(hoja.offsetHeight * k) + 'px';
}

// ============================================================
// Cámara y foto
// ============================================================
function avisoCamara(texto) {
  const a = $('dzAvisoCamara');
  a.textContent = texto || '';
  a.style.display = texto ? 'block' : 'none';
}

async function encenderCamara() {
  avisoCamara('');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    avisoCamara('Este navegador no deja usar la cámara desde la página (hace falta abrirla por https). Usá «Subir una foto».');
    return;
  }
  apagarCamara();
  try {
    flujo = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: camaraFrontal ? 'user' : { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false,
    });
  } catch (e) {
    const negado = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
    avisoCamara(negado
      ? 'No hay permiso para usar la cámara. Habilitalo en el candado de la barra de direcciones, o usá «Subir una foto».'
      : 'No se encontró una cámara disponible. Usá «Subir una foto».');
    return;
  }
  const video = $('dzVideo');
  video.srcObject = flujo;
  try { await video.play(); } catch (e) { /* el navegador lo arranca solo */ }
  $('dzCamara').classList.add('dz-camara--viva');
  $('dzFoto').style.display = 'none';
  $('dzCamaraVacio').style.display = 'none';
  $('dzCamaraMarco').style.display = 'block';
  $('dzBtnCamara').style.display = 'none';
  $('dzBtnFoto').style.display = '';
  $('dzBtnCambiar').style.display = '';
  $('dzBtnOtra').style.display = 'none';
}

function apagarCamara() {
  if (flujo) flujo.getTracks().forEach(t => t.stop());
  flujo = null;
  $('dzVideo').srcObject = null;
  $('dzCamara').classList.remove('dz-camara--viva');
  $('dzCamaraMarco').style.display = 'none';
}

// Guarda la foto (achicada a 1280 px de lado mayor) y la evalúa.
function usarFoto(fuente) {
  const w0 = fuente.videoWidth || fuente.naturalWidth || fuente.width;
  const h0 = fuente.videoHeight || fuente.naturalHeight || fuente.height;
  if (!w0 || !h0) { toast('No se pudo leer la imagen.'); return; }
  const k = Math.min(1, 1280 / Math.max(w0, h0));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(w0 * k);
  lienzo.height = Math.round(h0 * k);
  lienzo.getContext('2d').drawImage(fuente, 0, 0, lienzo.width, lienzo.height);
  fotoActual = { lienzo, url: lienzo.toDataURL('image/jpeg', 0.88) };
  ultimaIA = null;
  $('dzResultadoIA').innerHTML = '';
  apagarCamara();
  const img = $('dzFoto');
  img.src = fotoActual.url;
  img.style.display = 'block';
  $('dzCamaraVacio').style.display = 'none';
  $('dzBtnCamara').style.display = 'none';
  $('dzBtnFoto').style.display = 'none';
  $('dzBtnCambiar').style.display = 'none';
  $('dzBtnOtra').style.display = '';
  evaluarFoto();
}

async function evaluarFoto() {
  if (!fotoActual) return;
  const caja = $('dzResultado');
  caja.style.display = 'grid';
  if (!referencias) {
    caja.innerHTML = '';
    caja.append(el('p', 'dz-resultado__nota', 'Preparando la comparación con el modelo…'));
    return;
  }
  const miTurno = turno;
  const r = await evaluarLocal(referencias, describirFoto(fotoActual.lienzo, { grises: referencias.grises }));
  if (miTurno !== turno) return;
  ultimoLocal = r;
  pintarResultado(r);
  $('dzAnotar').disabled = !!r.error;
}

function aro(puntaje) {
  const a = el('div', 'dz-aro');
  a.style.setProperty('--p', puntaje);
  a.style.setProperty('--c', colorDePuntaje(puntaje));
  const c = el('div', 'dz-aro__centro');
  c.append(el('span', 'dz-aro__num', String(puntaje)), el('span', 'dz-aro__de', 'de 100'));
  a.append(c);
  return a;
}

function barras(filas) {
  const b = el('div', 'dz-barras');
  for (const [nombre, valor] of filas) {
    const barra = el('div', 'dz-barra');
    const relleno = el('span');
    relleno.style.width = valor + '%';
    barra.style.setProperty('--c', colorDePuntaje(valor));
    barra.append(relleno);
    b.append(el('span', null, nombre), barra, el('span', null, valor + ' %'));
  }
  return b;
}

function pintarResultado(r) {
  const caja = $('dzResultado');
  caja.innerHTML = '';
  if (r.error) {
    const a = el('div', 'alerta alerta--aviso', r.error);
    a.style.gridColumn = '1 / -1';
    caja.append(a);
    return;
  }
  caja.append(aro(r.puntaje));
  const der = el('div');
  der.append(el('p', 'dz-resultado__nivel', r.nivel.texto));
  der.append(barras([['Silueta', r.forma], ['Colores', r.colores], ['Cada color en su lugar', r.lugar]]));
  if (r.observaciones.length) {
    const ul = el('ul', 'dz-obs');
    r.observaciones.forEach(o => ul.append(el('li', null, o.texto)));
    der.append(ul);
  }
  caja.append(der);
  caja.append(el('p', 'dz-resultado__nota',
    'Puntaje estimado comparando la foto con el modelo 3D de la guía (parecido visual). Depende de la luz, el fondo y el ángulo: '
    + 'si salió bajo y la construcción está bien, probá otra foto sobre una hoja blanca. No mide si las piezas están bien apretadas: eso lo confirma la prueba final o la devolución con IA.'));
}

// ============================================================
// Tabla de resultados de la clase
// ============================================================
function leerTabla() {
  try { const t = JSON.parse(localStorage.getItem(CLAVE_TABLA) || '[]'); return Array.isArray(t) ? t : []; }
  catch (e) { return []; }
}
function guardarTabla(t) {
  try { localStorage.setItem(CLAVE_TABLA, JSON.stringify(t)); } catch (e) { /* sin espacio */ }
}

function pintarTabla() {
  const cont = $('dzTabla');
  const t = leerTabla();
  cont.innerHTML = '';
  if (!t.length) return;
  const tabla = el('table', 'dz-tabla');
  const cab = el('tr');
  ['Equipo', 'Desafío', 'Cámara', 'IA', 'Hora'].forEach(x => cab.append(el('th', null, x)));
  tabla.append(cab);
  t.forEach((f) => {
    const tr = el('tr');
    [f.equipo, f.desafio, f.local != null ? f.local + '/100' : '—', f.ia != null ? f.ia + '/100' : '—', f.hora].forEach(x => tr.append(el('td', null, x)));
    tabla.append(tr);
  });
  cont.append(tabla);
  const acc = el('div', 'dz-tabla__acciones');
  const csv = el('button', 'btn btn--ghost', 'Descargar la tabla .csv');
  csv.type = 'button';
  csv.addEventListener('click', () => {
    const celda = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const lineas = [['Equipo', 'Desafío', 'Puntaje cámara', 'Puntaje IA', 'Hora'].map(celda).join(';')]
      .concat(t.map(f => [f.equipo, f.desafio, f.local, f.ia, f.hora].map(celda).join(';')));
    const blob = new Blob(['﻿' + lineas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    descargar(url, 'resultados-desafios-lego.csv');
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  });
  const borrar = el('button', 'btn btn--ghost', 'Vaciar la tabla');
  borrar.type = 'button';
  borrar.addEventListener('click', () => {
    if (!confirm('Se borran todos los resultados anotados en este navegador. ¿Seguimos?')) return;
    guardarTabla([]);
    pintarTabla();
  });
  acc.append(csv, borrar);
  cont.append(acc);
}

function anotarResultado() {
  if (!ultimoLocal || ultimoLocal.error) return;
  const t = leerTabla();
  t.push({
    equipo: $('dzEquipo').value.trim() || 'Equipo ' + (t.length + 1),
    desafio: actual.nombre === 'Mi guía del editor' ? actual.titulo : actual.nombre,
    local: ultimoLocal.puntaje,
    ia: ultimaIA ? ultimaIA.parecido : null,
    hora: new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }),
  });
  guardarTabla(t);
  pintarTabla();
  $('dzEquipo').value = '';
  $('dzAnotar').disabled = true;
  toast('Resultado anotado.');
}

// ============================================================
// IA
// ============================================================

// Imagen del modelo para la IA: de adelante y de atrás, sobre blanco.
async function imagenReferenciaIA() {
  if (refIA) return refIA;
  const m = await motor();
  const piezas = todasLasPiezas(actual);
  const urls = [
    // los mecanismos planos: desde arriba y en perspectiva; el resto, de adelante y de atrás
    await m.fotoModelo(piezas, { ancho: 900, alto: 700, dir: actual.vista ? [0.02, 1, 0.08] : undefined }),
    await m.fotoModelo(piezas, { ancho: 900, alto: 700, dir: actual.vista ? [0.72, 0.62, 0.9] : [-0.72, 0.62, -0.9] }),
  ];
  const imgs = await Promise.all(urls.map(cargarImagen));
  const alto = 560, sep = 30;
  const anchos = imgs.map(i => Math.round(i.width * Math.min(1, (alto - 40) / i.height, 620 / i.width)));
  const c = document.createElement('canvas');
  c.width = anchos[0] + anchos[1] + sep * 3;
  c.height = alto;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  let x = sep;
  imgs.forEach((im, i) => {
    const h = Math.round(im.height * anchos[i] / im.width);
    ctx.drawImage(im, x, Math.round((alto - h) / 2), anchos[i], h);
    x += anchos[i] + sep;
  });
  refIA = c.toDataURL('image/jpeg', 0.9);
  return refIA;
}

// Imagen comparativa (modelo | foto) para adjuntar en cualquier IA.
async function imagenComparativa() {
  const ref = await cargarImagen(await imagenReferenciaIA());
  const foto = fotoActual.lienzo;
  const alto = 640, banda = 46, sep = 16;
  const wRef = Math.round(ref.width * alto / ref.height);
  const wFoto = Math.round(foto.width * alto / foto.height);
  const c = document.createElement('canvas');
  c.width = wRef + wFoto + sep * 3;
  c.height = alto + banda + sep;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#111';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('MODELO TERMINADO (dibujo 3D)', sep, banda / 2);
  ctx.fillText('FOTO DEL EQUIPO', sep * 2 + wRef, banda / 2);
  ctx.drawImage(ref, sep, banda, wRef, alto);
  ctx.drawImage(foto, sep * 2 + wRef, banda, wFoto, alto);
  return c.toDataURL('image/jpeg', 0.9);
}

function pintarResultadoIA(r) {
  const cont = $('dzResultadoIA');
  cont.innerHTML = '';
  const caja = el('div', 'dz-ia-res');
  if (!r.es_la_construccion) {
    caja.append(el('div', 'alerta alerta--aviso', 'La IA no reconoce en la foto la construcción de esta guía. ' + (r.mensaje || '')));
    cont.append(caja);
    return;
  }
  const cab = el('div', 'dz-ia-res__cab');
  cab.append(aro(r.parecido));
  cab.append(barras([['Completitud', r.completitud], ['Cada pieza en su lugar', r.fidelidad], ['Calidad de la construcción', r.calidad]]));
  caja.append(cab);
  if (r.mensaje) caja.append(el('p', 'dz-ia-res__mensaje', r.mensaje));
  if (r.pasos.length) {
    caja.append(el('h4', null, 'Paso por paso'));
    const ul = el('ul', 'dz-ia-pasos');
    const NOMBRES = { bien: 'bien', con_errores: 'con errores', falta: 'falta', no_se_ve: 'no se ve' };
    r.pasos.forEach((p) => {
      const li = el('li');
      const titulo = (actual.pasos[p.paso - 1] && actual.pasos[p.paso - 1].titulo) || '';
      li.append(el('span', 'dz-chip dz-chip--' + p.estado, NOMBRES[p.estado]));
      li.append(el('span', null, `Paso ${p.paso}${titulo ? ' · ' + titulo : ''}${p.comentario ? ': ' + p.comentario : ''}`));
      ul.append(li);
    });
    caja.append(ul);
  }
  const lista = (titulo, items) => {
    if (!items.length) return;
    caja.append(el('h4', null, titulo));
    const ul = el('ul');
    items.forEach(t => ul.append(el('li', null, t)));
    caja.append(ul);
  };
  lista('Lo que está bien', r.aciertos);
  lista('Para mejorar', r.mejoras);
  caja.append(el('p', 'dz-ia-res__modelo', 'Devolución generada por IA (' + r.modelo + '). Puede equivocarse: la última palabra la tiene el docente.'));
  cont.append(caja);
}

async function evaluarIA() {
  if (!fotoActual) { toast('Primero sacá la foto de la construcción (paso 3).'); return; }
  const clave = $('dzClave').value.trim();
  if (!clave) { toast('Pegá tu clave de API para usar la evaluación automática.'); $('dzClave').focus(); return; }
  const boton = $('dzEvaluarIA');
  const estado = $('dzEstadoIA');
  boton.disabled = true;
  estado.textContent = 'La IA está mirando la foto… (puede tardar medio minuto)';
  const miTurno = turno, miFoto = fotoActual;
  try {
    const r = await evaluarConIA({
      apiKey: clave,
      modelo: $('dzModelo').value,
      foto: fotoActual.url,
      referencia: await imagenReferenciaIA(),
      guia: actual,
      local: ultimoLocal,
    });
    if (miTurno !== turno || miFoto !== fotoActual) return;
    ultimaIA = r;
    pintarResultadoIA(r);
    estado.textContent = '';
    if (ultimoLocal && !ultimoLocal.error) $('dzAnotar').disabled = false;
  } catch (e) {
    console.error(e);
    estado.textContent = '';
    const cont = $('dzResultadoIA');
    cont.innerHTML = '';
    cont.append(el('div', 'alerta alerta--error', e.message || 'No se pudo completar la evaluación con IA.'));
  } finally {
    boton.disabled = false;
  }
}

function guardarClaveSiCorresponde() {
  try {
    if ($('dzRecordar').checked && $('dzClave').value.trim()) localStorage.setItem(CLAVE_API, $('dzClave').value.trim());
    else localStorage.removeItem(CLAVE_API);
  } catch (e) { /* almacenamiento bloqueado */ }
}

// ============================================================
// Inicio
// ============================================================
function init() {
  cargarGuias();
  pintarTarjetas();
  pintarTabla();

  const sel = $('dzModelo');
  MODELOS_IA.forEach((m) => {
    const o = el('option', null, m.nombre);
    o.value = m.id;
    sel.append(o);
  });
  try {
    const guardada = localStorage.getItem(CLAVE_API);
    if (guardada) { $('dzClave').value = guardada; $('dzRecordar').checked = true; }
    const modelo = localStorage.getItem(CLAVE_MODELO);
    if (modelo && MODELOS_IA.some(m => m.id === modelo)) sel.value = modelo;
  } catch (e) { /* almacenamiento bloqueado */ }
  sel.addEventListener('change', () => { try { localStorage.setItem(CLAVE_MODELO, sel.value); } catch (e) { /* nada */ } });
  $('dzClave').addEventListener('change', guardarClaveSiCorresponde);
  $('dzRecordar').addEventListener('change', guardarClaveSiCorresponde);

  $('dzImprimir').addEventListener('click', () => {
    if (!$('areaImpresion').firstChild) { toast('La hoja todavía se está armando.'); return; }
    window.print();
  });
  $('dzResaltar').addEventListener('change', () => armarHoja(turno));
  window.addEventListener('resize', ajustarVistaHoja);

  $('dzBtnCamara').addEventListener('click', encenderCamara);
  $('dzBtnCambiar').addEventListener('click', () => { camaraFrontal = !camaraFrontal; encenderCamara(); });
  $('dzBtnOtra').addEventListener('click', encenderCamara);
  $('dzBtnFoto').addEventListener('click', () => {
    const v = $('dzVideo');
    if (!v.videoWidth) { toast('La cámara todavía no está lista.'); return; }
    usarFoto(v);
  });
  $('dzBtnSubir').addEventListener('click', () => $('dzArchivo').click());
  $('dzArchivo').addEventListener('change', async (e) => {
    const archivo = e.target.files[0];
    e.target.value = '';
    if (!archivo) return;
    const url = URL.createObjectURL(archivo);
    try { usarFoto(await cargarImagen(url)); }
    catch (err) { toast('No se pudo abrir esa imagen.'); }
    finally { URL.revokeObjectURL(url); }
  });
  window.addEventListener('pagehide', apagarCamara);

  $('dzAnotar').addEventListener('click', anotarResultado);
  $('dzEvaluarIA').addEventListener('click', evaluarIA);
  $('dzCopiarConsigna').addEventListener('click', () => copiar($('cajaPrompt').textContent, 'Consigna copiada: pegala en tu IA y adjuntá la imagen comparativa.'));
  $('dzDescargarComparativa').addEventListener('click', async () => {
    if (!fotoActual) { toast('Primero sacá la foto de la construcción (paso 3).'); return; }
    try { descargar(await imagenComparativa(), 'comparativa-' + actual.id + '.jpg'); }
    catch (e) { console.error(e); toast('No se pudo armar la imagen comparativa.'); }
  });

  const pedido = new URLSearchParams(location.search).get('d');
  elegir(guias.some(g => g.id === pedido) ? pedido : guias[0].id);
}

init();
