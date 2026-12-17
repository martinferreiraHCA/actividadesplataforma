// Escaneo 3D con Kinect — la página. Conecta el Kinect (o la pieza de demostración),
// muestra la profundidad en vivo con la caja de escaneo dibujada encima, junta las tomas
// girando la pieza y arma el modelo purgado con el núcleo de cálculo.

import * as THREE from 'three';
import { OrbitControls } from './lego/vendor/OrbitControls.js';
import * as N from './escaneo3d-nucleo.js';
import { KinectV1, estadoWebUSB, sistemaOperativo, explicarError, GUIAS, MODELOS } from './kinect-usb.js';
import { PuenteKinect, hayPuente, vigilarPuente, permisoRedLocal } from './kinect-puente-cliente.js';

const $ = id => document.getElementById(id);

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('toast--visible');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => t.classList.remove('toast--visible'), 4000);
}
const respirar = () => new Promise(r => setTimeout(r, 0));

const estado = {
  fuente: null,          // KinectV1 o SimuladorKinect
  tipo: null,            // 'kinect' | 'demo'
  ultimoMm: null,        // último mapa en mm
  crudo16: new Uint16Array(N.INTR.ancho * N.INTR.alto),
  plano: null,
  auto: null,            // resultado de marcoAutomatico
  desplazamiento: [0, 0],// corrimiento manual del eje (mm)
  marco: null,
  tomas: [],             // [{ z, angulo, nombre }]
  capturando: null,      // { faltan, cuadros }
  malla: null,
  puntos: null,
  ajuste: null,          // resultado de ajustarEje
  reemplazar: null,      // índice de la toma que se está repitiendo
  libre: null,           // escaneo a mano alzada: { worker, activo, pausa, ocupado, segmentos, ... }
  ultimoChequeo: 0,
  dibujoPendiente: false
};

// ============================================================
// Simulador (pieza de demostración, sin Kinect)
// ============================================================

class SimuladorKinect {
  constructor() { this.corriendo = false; this.semilla = 1; this.anguloLibre = 0; }
  get modelo() { return 'Pieza de demostración (sin Kinect)'; }
  async iniciarProfundidad(onCuadro) {
    this.corriendo = true;
    const paso = () => {
      if (!this.corriendo) return;
      // en modo libre la «cámara» da la vuelta sola: girar la pieza delante de una cámara fija es lo mismo
      if (estado.libre && estado.libre.activo && !estado.libre.pausa) this.anguloLibre = (this.anguloLibre + 1.2) % 360;
      const angulo = (estado.libre && estado.libre.activo) ? this.anguloLibre : (+$('optAngulo').value || 0);
      const mm = N.sintetizarToma(angulo, { semilla: this.semilla++ });
      onCuadro({ mm });
      this.timer = setTimeout(paso, 120);
    };
    paso();
  }
  async detener() { this.corriendo = false; clearTimeout(this.timer); }
  async cerrar() { await this.detener(); }
}

// ============================================================
// Estado de conexión y guía de drivers
// ============================================================

function mostrarEstado(clase, titulo, detalle) {
  const caja = $('estadoKinect');
  caja.className = 'kin-estado' + (clase ? ' kin-estado--' + clase : '');
  $('estadoTitulo').textContent = titulo;
  $('estadoDetalle').textContent = detalle || '';
}

function armarGuia(preferido) {
  const tabs = $('guiaTabs');
  tabs.innerHTML = '';
  const claves = Object.keys(GUIAS);
  const so = claves.includes(preferido) ? preferido : 'windows';
  for (const k of claves) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'kin-guia__tab' + (k === so ? ' kin-guia__tab--activa' : '');
    b.textContent = GUIAS[k].nombre;
    b.addEventListener('click', () => { armarGuia(k); });
    tabs.appendChild(b);
  }
  const g = GUIAS[so];
  const cont = $('guiaContenido');
  let html = '<ol class="kin-guia__pasos">';
  g.pasos.forEach((p, i) => {
    html += `<li>${p}`;
    if (g.comandos && i === 1) html += `<pre class="kin-guia__pre">${g.comandos.replace(/</g, '&lt;')}</pre><button class="btn kin-guia__copiar" type="button" id="btnCopiarComandos">📋 Copiar los comandos</button>`;
    html += '</li>';
  });
  html += '</ol>';
  if (g.nota) html += `<p class="kin-nota">${g.nota}</p>`;
  cont.innerHTML = html;
  const copiar = $('btnCopiarComandos');
  if (copiar) copiar.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(g.comandos); toast('Comandos copiados: pegalos en la terminal'); }
    catch (e) { toast('No pude copiar; seleccionalos con el mouse'); }
  });
}

function informarError(err, fase) {
  console.error(err);
  if ((err.fase || fase) === 'puente') {
    mostrarEstado('error', 'No se pudo conectar con el puente local', err.message + '. Fijate que kinect-puente.py esté corriendo en esta computadora y diga «Puente listo». Los pasos están en la guía de abajo.');
    $('guiaPuente').open = true;
    toast('El puente local no responde');
    return;
  }
  const ex = explicarError(err.original || err, err.fase || fase);
  mostrarEstado('error', ex.titulo, ex.detalle);
  if (ex.guia === 'puente') { $('guiaPuente').open = true; $('guiaPuente').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  if (ex.guia === 'drivers' || ex.guia === 'fuente') {
    $('guiaDrivers').open = true;
    $('guiaDrivers').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  toast(ex.titulo);
}

// ============================================================
// Conexión
// ============================================================

async function usarFuente(fuente, tipo) {
  if (estado.fuente) await desconectar();
  estado.fuente = fuente;
  estado.tipo = tipo;
  fuente.onError = (e) => {
    if (tipo === 'puente') { desconectar().then(() => mostrarEstado(null, 'Se cerró el puente local', 'Volvé a abrir «conectar-kinect»: la página se reconecta sola.')); return; }
    informarError(e, 'flujo'); desconectar();
  };
  await fuente.iniciarProfundidad(recibirCuadro);
  $('btnConectar').style.display = tipo === 'kinect' ? 'none' : '';
  $('btnDesconectar').style.display = '';
  $('btnDemo').style.display = tipo === 'demo' ? 'none' : '';
  $('seccionEncuadre').style.display = '';
  actualizarModo();
  if (tipo === 'demo') {
    mostrarEstado('demo', 'Pieza de demostración', 'Una caja con una esfera y una manija, dibujada con el mismo ruido que el sensor real. Sirve para probar todo el flujo sin el Kinect.');
  } else if (tipo === 'puente') {
    mostrarEstado('conectado', 'Puente local conectado', 'Esperando los cuadros de kinect-puente.py…');
  } else {
    mostrarEstado('conectado', 'Kinect conectado: ' + fuente.modelo, 'Esperando el primer cuadro de profundidad… (' + (fuente.descripcion || '') + ')');
    setTimeout(() => {
      if (estado.fuente !== fuente || estado.ultimoMm) return;
      const est = fuente.estadisticas || {};
      $('estadoDetalle').textContent = `Todavía no llegó ningún cuadro (${est.paquetes || 0} paquetes, ${est.errores || 0} errores de transferencia; ${fuente.descripcion}). Si sigue así: desenchufá y volvé a enchufar el Kinect, probá un puerto USB 2.0 directo sin hub, y en Windows confirmá que el driver elegido en Zadig sea WinUSB.`;
    }, 6000);
  }
  $('seccionEncuadre').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function conectarKinect(dispositivo) {
  const k = new KinectV1();
  try {
    mostrarEstado(null, 'Conectando…', 'Abriendo el Kinect y arrancando la cámara de profundidad.');
    await k.abrir(dispositivo);
    await usarFuente(k, 'kinect');
  } catch (e) {
    try { await k.cerrar(); } catch (e2) { /* nada */ }
    informarError(e, 'abrir');
  }
}

async function desconectar() {
  const f = estado.fuente;
  estado.fuente = null;
  estado.capturando = null;
  if (f) { try { await f.cerrar(); } catch (e) { /* nada */ } }
  $('btnConectar').style.display = '';
  $('btnDesconectar').style.display = 'none';
  $('btnDemo').style.display = '';
  mostrarEstado(null, 'Sin Kinect conectado', 'Abrí «conectar-kinect» en esta computadora: la página se conecta sola.');
  if (estado.libre && estado.libre.activo) libreSemaforo('pausa', 'Se cortó la imagen del Kinect: el escaneo queda guardado y sigue solo cuando vuelva');
}

// ---- flujo sin cortes: vigilancia de la imagen, pantalla despierta y aviso antes de cerrar ----
let bloqueoPantalla = null;
async function pedirPantallaDespierta() {
  try { if (navigator.wakeLock && !bloqueoPantalla) { bloqueoPantalla = await navigator.wakeLock.request('screen'); bloqueoPantalla.addEventListener('release', () => { bloqueoPantalla = null; }); } } catch (e) { /* no disponible */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && estado.libre && estado.libre.activo) pedirPantallaDespierta(); });
window.addEventListener('beforeunload', (e) => { if (estado.libre && estado.libre.activo && estado.libre.integrados > 5) { e.preventDefault(); e.returnValue = ''; } });
setInterval(() => {
  const L = estado.libre;
  if (!L || !L.activo || L.pausa || document.hidden) return;
  const sinImagen = performance.now() - (estado.tUltimoCuadro || 0);
  if (estado.fuente && sinImagen > 2500 && !L.avisoSinImagen) { L.avisoSinImagen = true; libreSemaforo('pausa', 'No llegan cuadros del Kinect: el escaneo espera y sigue solo (revisá el cable y la fuente)'); }
  else if (sinImagen < 1000) L.avisoSinImagen = false;
}, 1000);

// Si Chrome bloquea el acceso a programas locales, se avisa cómo destrabarlo (o usar la página que abre el conector)
async function avisarBloqueoLocal() {
  const perm = await permisoRedLocal();
  if (perm !== 'denied') return false;
  mostrarEstado('error', 'Chrome está bloqueando la conexión con el conector', 'Usá la página que abre el conector (http://127.0.0.1:9875/escaneo3d.html), que no necesita permiso. O destrabá esta: clic en el ícono a la izquierda de la dirección → Configuración del sitio → «Acceso a la red local / apps en este dispositivo» → Permitir, y recargá.');
  return true;
}
permisoRedLocal().then(p => { if (p === 'denied') avisarBloqueoLocal(); else if (p === 'prompt' && !estado.fuente) $('estadoDetalle').textContent += ' Si Chrome pregunta si esta página puede conectarse a apps de este dispositivo, apretá «Permitir».'; });
$('btnConectar').addEventListener('click', async () => {
  estado.sinAuto = false;
  if (await hayPuente()) { await conectarPuente(false); return; }
  if (await avisarBloqueoLocal()) return;
  if (sistemaOperativo() === 'windows') {
    mostrarEstado(null, 'Falta abrir el conector del Kinect', 'En Windows el Kinect se conecta con un programita. Descargá «conectar-kinect.bat» (abajo), hacele doble clic y esta página se conecta sola.');
    $('guiaPuente').open = true; $('guiaPuente').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    return;
  }
  const w = estadoWebUSB();
  if (!w.disponible) { mostrarEstado('error', 'Este navegador no puede conectar el Kinect', w.razon); $('guiaDrivers').open = true; return; }
  let dispositivo;
  try { dispositivo = await KinectV1.pedirPermiso(); }
  catch (e) { informarError(e, 'pedir'); return; }
  await conectarKinect(dispositivo);
});
$('btnDesconectar').addEventListener('click', () => { estado.sinAuto = true; desconectar(); });
async function conectarPuente(silencioso) {
  const puente = new PuenteKinect();
  puente.onEstado = (est, msg) => {
    if (estado.fuente !== puente) return;
    if (est === 'transmitiendo') mostrarEstado('conectado', 'Kinect conectado', msg + ' · por el puente local');
    else mostrarEstado(null, 'Puente conectado: buscando el Kinect…', msg + ' Apenas aparezca, la imagen llega sola.');
  };
  try { await usarFuente(puente, 'puente'); return true; }
  catch (e) { estado.fuente = null; if (!silencioso) informarError(e, 'puente'); return false; }
}
$('btnPuente').addEventListener('click', () => conectarPuente(false));
// El puente se detecta solo: basta con abrir «conectar-kinect» en la computadora.
// La desconexión manual pausa la detección hasta que se vuelva a apretar «Conectar».
vigilarPuente({ libre: () => !estado.fuente && !estado.sinAuto, conectar: async () => { if (await conectarPuente(true)) toast('Puente local detectado: Kinect conectando solo'); } });

$('btnDiagnostico').addEventListener('click', async () => {
  // Con el conector abierto (o en Windows) el diagnóstico es el estado del puente: el navegador no puede abrir el USB
  const conPuente = await hayPuente();
  if (conPuente || sistemaOperativo() === 'windows') {
    const zona = $('zonaDiagnostico'); zona.style.display = '';
    const f = estado.tipo === 'puente' ? estado.fuente : null;
    const lineas = [
      'Conector (puente local) en esta computadora: ' + (conPuente ? 'ABIERTO' : 'NO RESPONDE'),
      conPuente ? 'Estado del Kinect según el conector: ' + (f && f.estadoPuente ? f.estadoPuente + ' — ' + f.mensajePuente : 'la página todavía no está conectada al conector (apretá «Conectar Kinect»)') : 'Qué hacer: descargá «conectar-kinect.bat» del Paso 1, doble clic, y dejá la ventana negra abierta.',
      f ? `Cuadros recibidos: ${f.estadisticas.cuadros} · incompletos: ${f.estadisticas.incompletos}` : '',
      conPuente && f && f.estadoPuente === 'buscando' ? 'El conector está abierto pero no ve el Kinect: revisá la fuente de 12 V y el USB; si el mensaje habla del driver, cerrá la ventana negra y volvé a abrir «conectar-kinect.bat» para que lo instale.' : '',
      '', navigator.userAgent
    ].filter(l => l !== '');
    $('diagnosticoTexto').value = lineas.join('\n');
    $('diagnosticoEstado').textContent = conPuente ? 'Diagnóstico del conector.' : 'El conector no está abierto.';
    if (!conPuente) { $('guiaPuente').open = true; }
    return;
  }
  const w = estadoWebUSB();
  if (!w.disponible) { mostrarEstado('error', 'Este navegador no puede conectar el Kinect', w.razon); return; }
  if (estado.fuente) await desconectar();
  let dispositivo;
  try {
    const lista = await KinectV1.autorizados();
    dispositivo = lista[0] || await KinectV1.pedirPermiso();
  } catch (e) { informarError(e, 'pedir'); return; }
  const zona = $('zonaDiagnostico'); zona.style.display = '';
  const texto = $('diagnosticoTexto'); texto.value = '';
  const k = new KinectV1();
  try {
    $('diagnosticoEstado').textContent = 'Abriendo el Kinect…';
    await k.abrir(dispositivo);
    texto.value = await k.diagnosticar(m => { $('diagnosticoEstado').textContent = m; });
    $('diagnosticoEstado').textContent = 'Listo. Copiá el informe y mandalo.';
  } catch (e) {
    texto.value = 'No se pudo completar el diagnóstico (' + (e.fase || '') + '): ' + e.message + '\n' + navigator.userAgent;
    $('diagnosticoEstado').textContent = 'Falló antes de poder probar las lecturas.';
  } finally {
    try { await k.cerrar(); } catch (e) { /* nada */ }
  }
});
$('btnCopiarDiagnostico').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('diagnosticoTexto').value); toast('Informe copiado'); }
  catch (e) { $('diagnosticoTexto').select(); toast('Seleccionado: copialo con Ctrl+C'); }
});
$('btnDemo').addEventListener('click', async () => {
  $('optAngulo').value = 0;
  await usarFuente(new SimuladorKinect(), 'demo');
});

// Plug and play: si ya se le dio permiso a un Kinect, se conecta solo al cargar y al enchufarlo.
(async function autoConectar() {
  const w = estadoWebUSB();
  armarGuia(sistemaOperativo());
  if (!w.disponible) {
    mostrarEstado(null, 'Este navegador no puede conectar el Kinect', w.razon + ' Podés probar igual con la pieza de demostración.');
    return;
  }
  const lista = await KinectV1.autorizados();
  if (lista.length) await conectarKinect(lista[0]);
  navigator.usb.addEventListener('connect', async (ev) => {
    if (estado.fuente || ev.device.vendorId !== 0x045e || !MODELOS[ev.device.productId]) return;
    toast('Kinect detectado: conectando…');
    await new Promise(r => setTimeout(r, 2000)); // recién enchufado: darle tiempo a que arranque
    if (!estado.fuente) await conectarKinect(ev.device);
  });
  navigator.usb.addEventListener('disconnect', async (ev) => {
    if (estado.tipo === 'kinect' && estado.fuente && estado.fuente.dispositivo === ev.device) {
      await desconectar();
      mostrarEstado('error', 'Se desenchufó el Kinect', 'Volvé a enchufarlo: se reconecta solo.');
    }
  });
})();

// ============================================================
// Cuadros en vivo
// ============================================================

let cuadrosRecibidos = 0, tiempoFps = performance.now(), fps = 0;

// Los cuadros llegan a 15–30 por segundo; la página procesa siempre SÓLO el último que llegó,
// una vez por cuadro de pantalla, y descarta los intermedios. Así nunca se acumula cola ni
// se atrasa la imagen aunque la computadora sea lenta.
let cuadroPendiente = null, procesoProgramado = false, ultimaMesaAuto = 0, dibujados = 0;

function recibirCuadro(cuadro) {
  cuadrosRecibidos++;
  if (cuadro.mm) cuadroPendiente = { mm: cuadro.mm };
  else cuadroPendiente = { crudo11: cuadro.crudo11.slice ? cuadro.crudo11.slice() : Uint8Array.from(cuadro.crudo11) };
  if (!procesoProgramado) { procesoProgramado = true; requestAnimationFrame(procesarCuadroPendiente); }
}

function procesarCuadroPendiente() {
  procesoProgramado = false;
  const cuadro = cuadroPendiente;
  cuadroPendiente = null;
  if (!cuadro) return;
  let mm;
  if (cuadro.mm) mm = cuadro.mm;
  else { N.desempaquetar11(cuadro.crudo11, estado.crudo16); mm = N.crudoAmapa(estado.crudo16); }
  estado.ultimoMm = mm;
  dibujados++;
  const ahora = performance.now();
  if (ahora - tiempoFps > 1000) {
    fps = cuadrosRecibidos * 1000 / (ahora - tiempoFps);
    const fpsDib = dibujados * 1000 / (ahora - tiempoFps);
    cuadrosRecibidos = 0; dibujados = 0; tiempoFps = ahora;
    if (estado.tipo === 'kinect' || estado.tipo === 'puente') {
      const est = estado.fuente.estadisticas || {};
      $('estadoDetalle').textContent = `${fps.toFixed(0)} cuadros/s del sensor · ${fpsDib.toFixed(0)} en pantalla · ${est.cuadros || 0} recibidos · ${est.incompletos || 0} incompletos · ${est.perdidos || 0} con paquetes perdidos · ${est.errores || 0} errores de transferencia`;
    }
  }
  estado.tUltimoCuadro = ahora;
  if (estado.libreArmado && $('optModo').value === 'libre' && !(estado.libre && estado.libre.activo)) libreIniciar({ silencioso: true });
  if (estado.libre && estado.libre.activo) { alimentarLibre(mm); }
  else if (!estado.plano && ahora - ultimaMesaAuto > 1500) { ultimaMesaAuto = ahora; detectarMesa(true); }
  if (estado.capturando) {
    const c = estado.capturando;
    c.cuadros.push(Float32Array.from(mm));
    $('estadoCaptura').textContent = `capturando ${c.cuadros.length}/${c.total}…`;
    if (c.cuadros.length >= c.total) { estado.capturando = null; terminarCaptura(c); }
  }
  dibujarVista();
  if (ahora - estado.ultimoChequeo > 1500 && !estado.capturando && !(estado.libre && estado.libre.activo)) { estado.ultimoChequeo = ahora; chequearEscena(); }
}

// ============================================================
// Escaneo libre (a mano alzada): el worker sigue la cámara y funde los cuadros
// ============================================================

function libreSemaforo(clase, texto) {
  $('libreSemaforo').className = 'kin-libre__semaforo' + (clase ? ' kin-libre__semaforo--' + clase : '');
  $('libreEstado').textContent = texto;
}

function libreBotones() {
  const L = estado.libre;
  const activo = !!(L && L.activo);
  $('btnLibreIniciar').disabled = activo;
  $('btnLibrePausar').disabled = !activo;
  $('btnLibrePausar').textContent = L && L.pausa ? '▶ Reanudar' : '⏸ Pausar';
  $('btnLibreReiniciar').disabled = !activo;
  $('btnLibreTerminar').disabled = !activo || !(L.integrados > 0);
}

// «Empezar» nunca rebota: si todavía no hay imagen o el centro está muy cerca, el escaneo queda armado
// y arranca solo en cuanto se pueda (lo reintenta cada cuadro).
async function libreIniciar(opciones = {}) {
  if (!estado.fuente || !estado.ultimoMm) {
    estado.libreArmado = true;
    libreSemaforo('aviso', 'Listo para empezar: arranca solo en cuanto llegue la imagen del Kinect');
    if (!opciones.silencioso) toast('Queda armado: empieza solo cuando llegue la imagen del Kinect');
    return;
  }
  if (estado.libre && estado.libre.worker) estado.libre.worker.terminate();
  let distancia = +$('libDistancia').value;
  if (!distancia) {
    // profundidad mediana alrededor del centro de la imagen
    const z = estado.ultimoMm, W = N.INTR.ancho, vals = [];
    for (let v = 200; v < 280; v += 4) for (let u = 280; u < 360; u += 4) { const d = z[v * W + u]; if (d > 0) vals.push(d); }
    vals.sort((a, b) => a - b);
    distancia = vals.length ? vals[vals.length >> 1] : 800;
    if (distancia < 450 || !vals.length) {
      estado.libreArmado = true;
      libreSemaforo('aviso', vals.length ? 'Muy cerca: alejate a 60–90 cm y empieza solo' : 'No veo nada en el centro: apuntá a la persona o al objeto y empieza solo');
      return;
    }
  }
  estado.libreArmado = false;
  const voxelPedido = opciones.voxel || +$('libVoxel').value || 5;
  const worker = new Worker('./escaneo3d-libre.js', { type: 'module' });
  estado.libre = { worker, activo: true, pausa: false, ocupado: false, segmentos: [], integrados: 0, perdidos: 0, cuadros: 0, distancia };
  worker.onmessage = (ev) => {
    const m = ev.data;
    const L = estado.libre;
    if (!L || L.worker !== worker) return;
    if (m.tipo === 'listo') { libreSemaforo('aviso', 'Buscando la primera vista…'); return; }
    if (m.tipo === 'estado') {
      L.ocupado = false;
      L.integrados = m.integrados; L.perdidos = m.perdidos; L.cuadros = m.cuadros; L.segmentos = m.segmentos; L.reencontrados = m.reencontrados || 0;
      dibujarLibre(m);
      if (!estado.fuente) { libreSemaforo('pausa', 'Se cortó la imagen del Kinect: el escaneo queda guardado y sigue solo cuando vuelva'); libreBotones(); return; }
      const c = m.calidad;
      const modoAnterior = L.modo; L.modo = m.modo;
      if (c.primero) libreSemaforo('ok', 'Primera vista tomada: empezá a moverte despacio');
      else if (m.modo === 'perdido') libreSemaforo('perdido', `Perdí la posición: seguí escaneando igual, lo que ves se guarda aparte (${m.sub ? m.sub.integrados : 0} vistas del tramo) y se une al modelo en cuanto encuentre cualquier parte ya escaneada (buscando, ${m.intentos} cuadros)`);
      else if (m.modo === 'verificando') libreSemaforo('aviso', 'Posición reencontrada: confirmando y uniendo el tramo… no te muevas');
      else if (m.modo === 'inestable') libreSemaforo('aviso', 'Se movió muy rápido: frená un momento (recuperando)');
      else if (c.ok && m.giro > 6) libreSemaforo('aviso', 'Vas rápido: más despacio para no perder el seguimiento');
      else if (c.ok) libreSemaforo(c.inliers < 1000 ? 'aviso' : 'ok', c.inliers < 1000 ? 'Siguiendo, pero con pocos puntos: acercate o apuntá mejor' : 'Siguiendo · ' + m.integrados + ' vistas fundidas');
      else libreSemaforo('perdido', 'Se movió muy rápido: frená un momento');
      if (modoAnterior === 'verificando' && m.modo === 'seguimiento') toast(m.fundidos > (L.fundidos || 0) ? '✔ Posición recuperada y tramo unido al modelo: seguí escaneando' : '✔ Posición recuperada: seguí escaneando');
      else if (modoAnterior !== 'perdido' && m.modo === 'perdido') toast('Perdí la posición: no hace falta tocar nada, seguí escaneando; lo que veas se guarda y se une solo al recuperarla');
      L.fundidos = m.fundidos || 0; L.descartados = m.descartados || 0;
      $('libreContadores').textContent = `${m.integrados} vistas fundidas · ${m.perdidos} sin posición · ${m.reencontrados || 0} recuperaciones automáticas (${m.fundidos || 0} tramos unidos${m.descartados ? ', ' + m.descartados + ' descartados' : ''}) · ${m.claves || 0} vistas clave · alrededor cubierto: ${L.gradosCubiertos || 0}° de 360° · vóxel ${L.voxel || ''} mm`;
      libreBotones();
      return;
    }
    if (m.tipo === 'malla') { libreMostrarMalla(m); return; }
    if (m.tipo === 'progreso') { progreso(m.texto + '…'); return; }
    if (m.tipo === 'error') {
      // un cuadro que falla no frena el escaneo: se descarta y se sigue con el próximo
      L.ocupado = false; L.errores = (L.errores || 0) + 1;
      console.warn('escaneo libre:', m.mensaje);
      if (L.errores === 1 || L.errores % 30 === 0) libreSemaforo('aviso', 'Un cuadro dio error y se salteó (' + m.mensaje + '); el escaneo sigue');
      if (L.esperandoMalla) { L.esperandoMalla = false; L.pausa = false; progreso('No se pudo armar el modelo (' + m.mensaje + '). El escaneo sigue: probá de nuevo con menos detalle en el refinado.'); libreBotones(); }
    }
  };
  // si el worker se cae (por ejemplo, sin memoria para el volumen), se vuelve a armar solo con menos detalle
  worker.onerror = (ev) => {
    const L = estado.libre;
    if (!L || L.worker !== worker) return;
    if (ev && ev.preventDefault) ev.preventDefault();
    const teniaModelo = L.integrados > 0;
    const nuevoVoxel = Math.min(10, Math.round(voxelPedido * 1.5 * 2) / 2);
    worker.terminate(); estado.libre = null;
    toast(teniaModelo ? 'El motor del escaneo se reinició: hay que volver a pasar por la pieza' : 'Poca memoria para ese detalle: sigo con vóxel de ' + nuevoVoxel + ' mm');
    if (nuevoVoxel > voxelPedido) libreIniciar({ voxel: nuevoVoxel, silencioso: true }); else { estado.libreArmado = true; }
  };
  worker.postMessage({ tipo: 'iniciar', opciones: { lado: +$('libLado').value || 500, voxel: voxelPedido, distancia, esc: +$('libEsc').value === 2 ? 2 : 4, bilateral: $('libBilateral').checked } });
  estado.libre.voxel = voxelPedido;
  pedirPantallaDespierta();
  libreSemaforo('aviso', 'Preparando el volumen…');
  libreBotones();
  if (!opciones.silencioso) toast('Escaneo libre en marcha: mové el Kinect alrededor');
}

function alimentarLibre(mm) {
  const L = estado.libre;
  if (!L || !L.activo || L.pausa) return;
  const ahora = performance.now();
  if (L.ocupado) {
    // si el worker no contesta hace rato (y no está armando el modelo), se libera para no trabar el flujo
    if (!L.esperandoMalla && ahora - (L.tEnvio || ahora) > 12000) { L.ocupado = false; libreSemaforo('aviso', 'El motor tardó demasiado en un cuadro: sigo con el siguiente'); }
    else return;
  }
  L.ocupado = true; L.tEnvio = ahora;
  const copia = Float32Array.from(mm);
  L.worker.postMessage({ tipo: 'cuadro', z: copia }, [copia.buffer]);
}

function dibujarLibre(m) {
  const lienzo = $('lienzoLibre');
  const ctx = lienzo.getContext('2d');
  if (!dibujarLibre._tmp) { dibujarLibre._tmp = document.createElement('canvas'); dibujarLibre._tmp.width = m.ancho; dibujarLibre._tmp.height = m.alto; }
  const tmp = dibujarLibre._tmp;
  tmp.getContext('2d').putImageData(new ImageData(m.imagen, m.ancho, m.alto), 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(tmp, 0, 0, lienzo.width, lienzo.height);
  const grados = dibujarCobertura(ctx, m, lienzo.width, lienzo.height);
  if (estado.libre) { estado.libre.ultimoEstado = m; estado.libre.gradosCubiertos = grados; }
}

function librePausar() {
  const L = estado.libre; if (!L || !L.activo) return;
  L.pausa = !L.pausa;
  libreSemaforo(L.pausa ? 'pausa' : 'aviso', L.pausa ? 'En pausa: el modelo se conserva; reanudá desde la misma posición' : 'Reanudando…');
  libreBotones();
}

function libreReiniciar() {
  const L = estado.libre; if (!L || !L.worker) return;
  L.worker.postMessage({ tipo: 'reiniciar' });
  L.integrados = 0; L.perdidos = 0; L.cuadros = 0; L.pausa = false; L.ocupado = false;
  libreSemaforo('aviso', 'De nuevo: apuntá a la cabeza y quedate quieto un segundo');
  libreBotones();
}

// Opciones de posprocesado de la malla (comunes a los dos modos)
function opcionesPosprocesado() {
  const red = $('optReducir').value;
  return {
    suavizado: +$('optSuavizado').value || 0,
    suavizadoTipo: $('optSuavizadoTipo').value,
    reducir: red.startsWith('q') ? 0 : (+red || 0),
    objetivoTriangulos: red.startsWith('q') ? +red.slice(1) : 0,
    agujeros: $('optAgujeros').checked ? 60 : 0,
    escala: (+$('optEscala').value || 100) / 100
  };
}

function libreTerminar() {
  const L = estado.libre; if (!L || !L.activo) return;
  L.pausa = true; L.esperandoMalla = true;
  libreSemaforo('pausa', 'Armando el modelo… después podés seguir escaneando y volver a generarlo');
  progreso('Extrayendo la superficie del escaneo libre…');
  $('seccionModelo').style.display = '';
  L.worker.postMessage({ tipo: 'malla', opciones: opcionesMallaLibre() });
}

function opcionesMallaLibre(extra = {}) {
  return {
    relleno: $('optRelleno').value, mayorComponente: $('optMayor').checked,
    refinar: +$('libRefinar').value || 0, rondas: (+$('libRefinar').value || 0) <= 1 ? 2 : 1,
    ...opcionesPosprocesado(), ...extra
  };
}

// ============================================================
// Busto / placa de cara
// ============================================================
function opcionesBusto() {
  const tipo = $('bustoTipo').value;
  return {
    tipo, giroY: +$('bustoGiro').value || 0, corte: (+$('bustoCorte').value || 0) / 100, fondo: (+$('bustoFondo').value || 55) / 100,
    pedestal: tipo === 'placa' ? 'no' : $('bustoPedestal').value, pedestalAlto: +$('bustoPedestalAlto').value || 12,
    alturaObjetivo: +$('bustoAltura').value || 0, suavizadoAdaptativo: +$('bustoAdaptativo').value || 0,
    realce: +$('bustoRealce').value || 0, simetria: +$('bustoSimetria').value || 0
  };
}

function aplicarBusto(malla) {
  const op = opcionesBusto();
  const r = N.armarBusto(malla, op);
  if (!r.malla.idx.length) { toast('El corte dejó el modelo vacío: bajá el corte o el fondo'); return; }
  estado.malla = r.malla; estado.puntos = null;
  if (!vista3d) vista3d = iniciarVista3D();
  vista3d.mostrar(r.malla, op.tipo === 'filtros' ? r.info.medidas.min[1] : 0);
  const med = r.info.medidas, cierre = N.esCerrada(r.malla);
  $('statsModelo').innerHTML = [
    `${med.triangulos.toLocaleString('es')} triángulos`,
    `${med.ancho.toFixed(0)} × ${med.profundo.toFixed(0)} × ${med.alto.toFixed(0)} mm (ancho × fondo × alto)`,
    `${med.volumenCm3.toFixed(1)} cm³ · ${med.areaCm2.toFixed(0)} cm² de superficie`,
    cierre.cerrada ? 'malla cerrada ✔' : (r.info.abiertos ? 'base abierta (hueco) ✔' : `${cierre.aristasAbiertas} aristas abiertas`),
    op.tipo === 'filtros' ? 'modelo completo con filtros de rasgos' : op.tipo === 'placa' ? 'placa de cara con fondo plano' : `busto${r.info.pedestal ? ' con pedestal' : ''}, base plana en Z = 0`,
    r.info.realce ? `realce de rasgos ×${r.info.realce}` : null,
    r.info.planoSimetria !== undefined ? `simetrizado (asimetría media antes: ${r.info.asimetria.toFixed(1)} mm)` : null,
    r.info.escala !== 1 ? `escalado al ${(r.info.escala * 100).toFixed(0)} %` : 'tamaño real'
  ].filter(Boolean).map(t => `<span class="inf-stat">${t}</span>`).join('');
  $('infoBusto').textContent = op.tipo === 'filtros' ? 'Listo: filtros de rasgos aplicados al modelo completo.' : `Listo: ${op.tipo === 'placa' ? 'placa' : 'busto'} de ${med.alto.toFixed(0)} mm de alto. Descargá el STL.`;
  $('btnBustoDeshacer').disabled = false;
  progreso('Listo: ' + (op.tipo === 'filtros' ? 'filtros de rasgos aplicados' : (op.tipo === 'placa' ? 'placa de cara' : 'busto') + ' para imprimir') + '.');
}

function generarBusto() {
  if (!estado.mallaOriginal) { toast('Primero generá el modelo'); return; }
  const ahuecar = $('bustoAhuecar').checked ? +$('bustoPared').value || 0 : 0;
  if (ahuecar > 0) {
    const L = estado.libre;
    if (L && L.worker && L.integrados > 0) {
      estado.bustoPendiente = true;
      progreso('Ahuecando el modelo y armando el busto…');
      L.worker.postMessage({ tipo: 'malla', opciones: opcionesMallaLibre({ ahuecar }) });
      return;
    }
    if (estado.campo && estado.vol) {
      progreso('Ahuecando el modelo…');
      const F = N.ahuecarCampo(estado.campo, estado.vol, ahuecar);
      let m = N.extraerMalla(F, estado.vol);
      if (m.idx.length && $('optMayor').checked) m = N.mayorComponente(m);
      m = N.posprocesarMalla(m, estado.opcionesMesa || opcionesPosprocesado(), estado.vol.voxel, {});
      aplicarBusto(m);
      return;
    }
    toast('Para ahuecar hace falta el volumen del escaneo: generá el modelo de nuevo en esta sesión');
  }
  aplicarBusto(estado.mallaOriginal);
}

function deshacerBusto() {
  if (!estado.mallaOriginal) return;
  estado.malla = estado.mallaOriginal;
  const med = N.medidasMalla(estado.malla);
  if (!vista3d) vista3d = iniciarVista3D();
  vista3d.mostrar(estado.malla, med.min[1]);
  $('btnBustoDeshacer').disabled = true; $('infoBusto').textContent = 'Modelo completo restaurado.';
}

$('btnBusto').addEventListener('click', generarBusto);
$('btnBustoDeshacer').addEventListener('click', deshacerBusto);
$('bustoTipo').addEventListener('change', () => { $('zonaFondo').style.display = $('bustoTipo').value === 'placa' ? '' : 'none'; });
$('zonaFondo').style.display = 'none';
$('bustoGiro').addEventListener('input', () => { $('valBustoGiro').textContent = $('bustoGiro').value + '°'; });
$('bustoCorte').addEventListener('input', () => { $('valBustoCorte').textContent = $('bustoCorte').value + ' % de la altura'; });
$('bustoFondo').addEventListener('input', () => { $('valBustoFondo').textContent = $('bustoFondo').value + ' % de la profundidad'; });

function libreMostrarMalla(m) {
  const L = estado.libre;
  L.esperandoMalla = false; L.ocupado = false;
  const malla = { pos: m.pos, idx: m.idx };
  if (!malla.idx.length) { progreso('No se formó ninguna superficie: el volumen quedó vacío. Empezá de nuevo apuntando a la cabeza a 70–90 cm.'); L.pausa = false; libreBotones(); return; }
  estado.malla = malla;
  estado.puntos = null;
  if (estado.bustoPendiente) { estado.bustoPendiente = false; estado.mallaOriginal = malla; aplicarBusto(malla); return; }
  estado.mallaOriginal = malla; $('btnBustoDeshacer').disabled = true; $('infoBusto').textContent = '';
  const med = N.medidasMalla(malla);
  const cierre = N.esCerrada(malla);
  $('statsModelo').innerHTML = [
    `${med.triangulos.toLocaleString('es')} triángulos`,
    `${med.ancho.toFixed(0)} × ${med.profundo.toFixed(0)} × ${med.alto.toFixed(0)} mm (ancho × fondo × alto)`,
    `${med.volumenCm3.toFixed(1)} cm³ · ${med.areaCm2.toFixed(0)} cm² de superficie`,
    cierre.cerrada ? 'malla cerrada ✔' : `${cierre.aristasAbiertas} aristas abiertas`,
    m.info.agujerosRellenados ? `${m.info.agujerosRellenados} agujero(s) chico(s) cerrados` : null,
    m.info.componentes > 1 ? `${m.info.componentes - 1} pedazos sueltos descartados` : 'una sola pieza',
    m.info.refinado ? `refinado en ${m.info.rondas} ronda(s): ${m.info.vistas} vistas a resolución completa, ${m.info.ajustadas} poses reajustadas, vóxel ${m.info.voxelFino.toFixed(2)} mm` : null,
    `${m.integrados} vistas fundidas · vóxel ${m.voxel.toFixed(2)} mm`
  ].filter(Boolean).map(s => `<span class="inf-stat">${s}</span>`).join('');
  const consejos = [];
  if (L.gradosCubiertos !== undefined && L.gradosCubiertos < 300) consejos.push(`Recorriste ${L.gradosCubiertos}° de los 360° alrededor: lo que no se miró se rellenó a ciegas. Para la próxima, seguí el anillo de la vista previa hasta que quede verde entero, incluida la franja de arriba (mirando un poco desde arriba de la cabeza).`);
  if (!cierre.cerrada) consejos.push('La malla quedó abierta donde el modelo toca el borde del volumen (por ejemplo, el cuello o los hombros): es normal en una cabeza. Si querés una base plana, dejá que el cuello salga por abajo del volumen.');
  if (L.perdidos > L.integrados * 0.5) consejos.push('Se descartaron muchos cuadros por movimiento rápido: la próxima vez movete más despacio y en un arco continuo.');
  if (L.reencontrados) consejos.push(`El seguimiento se perdió y se recuperó solo ${L.reencontrados} vez/veces${L.fundidos ? ` (${L.fundidos} tramo(s) escaneados mientras tanto se unieron al modelo)` : ''}: revisá que no haya quedado un «escalón» en la unión; si lo hay, reiniciá y movete más despacio en esa zona.`);
  if (L.descartados) consejos.push(`${L.descartados} tramo(s) escaneados sin posición no se pudieron unir (el tramo también perdió el seguimiento): esa zona hay que volver a pasarla.`);
  if (m.info.componentes > 3) consejos.push('Quedaron pedazos sueltos (fondo, hombros, pelo): probá con un volumen más chico o «Empezar de nuevo» más cerca de la cabeza.');
  consejos.push('Zonas huecas o rugosas: volvé a escanear pasando dos veces por ahí, o subí el suavizado.');
  $('informeEscaneo').innerHTML = `<p class="kin-bloque__titulo">📋 Informe del escaneo libre</p><ul>${consejos.map(c => `<li>${c}</li>`).join('')}</ul>`;
  progreso('Listo: modelo del escaneo libre.');
  $('zonaResultado').style.display = '';
  if (!vista3d) vista3d = iniciarVista3D();
  vista3d.mostrar(malla, med.min[1]);
  $('zonaResultado').scrollIntoView({ behavior: 'smooth', block: 'start' });
  L.pausa = false;
  libreBotones();
}

function libreDetener() {
  const L = estado.libre;
  if (!L) return;
  if (L.worker) L.worker.terminate();
  estado.libre = null;
  libreSemaforo(null, 'Sin empezar');
  libreBotones();
}

$('btnLibreIniciar').addEventListener('click', libreIniciar);
$('btnLibrePausar').addEventListener('click', librePausar);
$('btnLibreReiniciar').addEventListener('click', libreReiniciar);
$('btnLibreTerminar').addEventListener('click', libreTerminar);

// ============================================================
// Asistente: chequeo de la escena en vivo
// ============================================================

function chequearEscena() {
  const z = estado.ultimoMm;
  if (!z) return;
  const { zmin, zmax } = leerRango();
  const ev = N.evaluarEscena(z, estado.plano, estado.marco, leerCaja(), { corte: leerCorte(), zmin, zmax });
  const lista = $('listaChequeo');
  lista.innerHTML = '';
  const avisos = new Set(['huecos', 'centrado', 'inclinacion', 'mesa']);
  let malos = 0;
  for (const it of ev.items) {
    const li = document.createElement('li');
    let clase = 'kin-chequeo__item';
    if (it.ok === true) clase += ' kin-chequeo__item--ok';
    else if (it.ok === false) { clase += avisos.has(it.clave) && it.clave !== 'mesa' ? ' kin-chequeo__item--aviso' : ' kin-chequeo__item--mal'; malos++; }
    li.className = clase;
    li.innerHTML = `${it.texto}${it.consejo && it.ok === false ? `<span class="kin-chequeo__consejo">${it.consejo}</span>` : ''}`;
    lista.appendChild(li);
  }
  $('chequeoEstado').textContent = ev.listo ? (malos ? '· listo, con mejoras posibles' : '· todo en orden') : '· revisá lo marcado antes de capturar';
  $('chequeoEstado').style.color = ev.listo ? '#2e9e5b' : '#d9534f';
}

// ============================================================
// Mesa, marco y caja
// ============================================================

function leerRango() { return { zmin: +$('optZmin').value, zmax: +$('optZmax').value }; }
function leerCaja() { return { ancho: +$('optAncho').value || 240, alto: +$('optAlto').value || 200, profundo: +$('optProfundo').value || 240 }; }
function leerCorte() { return +$('optCorte').value || 0; }

function detectarMesa(silencioso) {
  const z = estado.ultimoMm;
  if (!z) { if (!silencioso) toast('Todavía no llegó ningún cuadro'); return; }
  const { zmin, zmax } = leerRango();
  const W = N.INTR.ancho, H = N.INTR.alto;
  const regiones = {
    abajo: { x0: 0, y0: H / 2, x1: W, y1: H },
    toda: { x0: 0, y0: 0, x1: W, y1: H },
    centro: { x0: W / 4, y0: H / 4, x1: 3 * W / 4, y1: 3 * H / 4 }
  };
  const region = regiones[$('optRegionMesa').value] || regiones.abajo;
  const pts = N.puntosDeMapa(z, { paso: 4, zmin, zmax, region });
  const plano = N.detectarPlano(pts, { umbral: 8 });
  if (!plano) { if (!silencioso) toast('No encontré una superficie plana: acercá el Kinect a la mesa o cambiá el rango'); $('notaMesa').textContent = 'No se encontró la mesa en esa zona.'; return; }
  estado.plano = plano;
  estado.desplazamiento = [0, 0];
  estado.ajuste = null;
  recentrar(silencioso);
  const inclinacion = Math.acos(Math.min(1, Math.abs(plano.n[1]))) * 180 / Math.PI;
  $('notaMesa').textContent = `Mesa detectada: ${Math.round(plano.inliers / plano.total * 100)}% de los puntos de la zona son planos; el Kinect está inclinado ${inclinacion.toFixed(0)}° respecto de la mesa.`;
  if (!silencioso) toast('Mesa detectada');
}

function recentrar(silencioso) {
  if (!estado.plano || !estado.ultimoMm) return;
  const { zmin, zmax } = leerRango();
  const auto = N.marcoAutomatico(estado.ultimoMm, estado.plano, { corte: leerCorte(), zmin, zmax, desplazamiento: estado.desplazamiento });
  if (!auto) { if (!silencioso) toast('No veo nada sobre la mesa dentro del rango: apoyá la pieza o ampliá la distancia'); return; }
  estado.auto = auto;
  actualizarMarco();
}

function actualizarMarco() {
  if (!estado.plano || !estado.auto) return;
  const d = estado.desplazamiento;
  estado.marco = N.armarMarco(estado.plano, estado.auto.centro, [estado.auto.auto[0] + d[0], estado.auto.auto[1] + d[1]]);
  $('valEje').textContent = `${d[0] >= 0 ? '+' : ''}${d[0]} mm, ${d[1] >= 0 ? '+' : ''}${d[1]} mm`;
}

$('btnDetectarMesa').addEventListener('click', () => detectarMesa(false));
$('btnRecentrar').addEventListener('click', () => { estado.desplazamiento = [0, 0]; estado.ajuste = null; recentrar(false); });
document.querySelectorAll('[data-mover]').forEach(b => b.addEventListener('click', () => {
  const [dx, dz] = b.dataset.mover.split(',').map(Number);
  estado.desplazamiento = [estado.desplazamiento[0] + dx, estado.desplazamiento[1] + dz];
  estado.ajuste = null;
  actualizarMarco();
  dibujarVista();
}));
for (const id of ['optZmin', 'optZmax']) {
  $(id).addEventListener('input', () => {
    if (+$('optZmax').value <= +$('optZmin').value + 50) { if (id === 'optZmin') $('optZmax').value = +$('optZmin').value + 50; else $('optZmin').value = +$('optZmax').value - 50; }
    $('valZmin').textContent = $('optZmin').value + ' mm';
    $('valZmax').textContent = $('optZmax').value + ' mm';
    dibujarVista();
  });
}
for (const id of ['optAncho', 'optAlto', 'optProfundo', 'optCorte']) $(id).addEventListener('input', () => { if (id === 'optCorte') actualizarMarco(); dibujarVista(); });
for (const id of ['hudVolumen', 'hudGuia', 'hudEscala', 'libVoxel']) $(id).addEventListener('change', () => dibujarVista());

// ============================================================
// Vista en vivo
// ============================================================

const lienzoVista = $('lienzoVista');
const ctxVista = lienzoVista.getContext('2d');
let imagenVista = null;

function colorProfundidad(mm, zmin, zmax, salida) {
  // gradiente cálido→frío según la distancia
  const t = Math.max(0, Math.min(1, (mm - zmin) / (zmax - zmin)));
  salida[0] = 235 - 160 * t; salida[1] = 200 - 120 * t; salida[2] = 90 + 130 * t;
}

function dibujarVista() {
  const z = estado.ultimoMm;
  if (!z) return;
  const W = N.INTR.ancho, H = N.INTR.alto;
  if (!imagenVista) imagenVista = ctxVista.createImageData(W, H);
  const px = imagenVista.data;
  const { zmin, zmax } = leerRango();
  const caja = leerCaja();
  const corte = leerCorte();
  const modo = $('optModo').value;
  const libreActivo = !!(estado.libre && estado.libre.activo);
  const modoLibre = modo === 'libre';
  // la clasificación (mesa / caja / fuera) se calcula a media resolución: 4 veces más rápido
  const clases = estado.marco && !modoLibre ? N.clasificarPixeles(z, estado.marco, caja, { corte, zmin, zmax, paso: 2 }) : null;
  const c = [0, 0, 0];
  for (let i = 0; i < z.length; i++) {
    const d = z[i];
    const o = i * 4;
    if (!(d > 0)) { px[o] = 40; px[o + 1] = 40; px[o + 2] = 40; px[o + 3] = 255; continue; }
    colorProfundidad(d, zmin, zmax, c);
    let cl;
    if (clases) { const fila = (i / W) | 0; cl = clases[(fila & ~1) * W + ((i - fila * W) & ~1)]; }
    else cl = d < zmin || d > zmax ? 1 : (modoLibre ? 4 : 3);
    if (cl === 4) { px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; }
    else if (cl === 2) { px[o] = c[0] * 0.35 + 60; px[o + 1] = c[1] * 0.35 + 160; px[o + 2] = c[2] * 0.35 + 70; }
    else if (cl === 3) { px[o] = Math.min(255, c[0] * 0.3 + 200); px[o + 1] = c[1] * 0.3 + 90; px[o + 2] = c[2] * 0.3 + 20; }
    else { px[o] = c[0] * 0.25 + 30; px[o + 1] = c[1] * 0.25 + 50; px[o + 2] = c[2] * 0.25 + 90; }
    px[o + 3] = 255;
  }
  ctxVista.putImageData(imagenVista, 0, 0);
  if (modoLibre) {
    dibujarHudLibre(z, W, H, libreActivo);
  } else if (estado.marco) { if ($('optGuiasBase').checked) {
    // guías de la base giratoria (caja, círculo del plato y eje): sólo si se piden
    const p = N.proyectarCaja(estado.marco, caja);
    ctxVista.lineWidth = 2;
    ctxVista.strokeStyle = 'rgba(255,255,255,0.9)';
    ctxVista.beginPath();
    for (const [a, b] of p.segmentos) { ctxVista.moveTo(a[0], a[1]); ctxVista.lineTo(b[0], b[1]); }
    ctxVista.stroke();
    if (modo === 'volumen' && p.circulo.length > 2) {
      ctxVista.strokeStyle = 'rgba(255,255,255,0.75)';
      ctxVista.setLineDash([6, 4]);
      ctxVista.beginPath();
      p.circulo.forEach((q, i) => i ? ctxVista.lineTo(q[0], q[1]) : ctxVista.moveTo(q[0], q[1]));
      ctxVista.stroke();
      ctxVista.setLineDash([]);
    }
    if (modo === 'volumen' && p.eje) {
      ctxVista.strokeStyle = '#ffdd55';
      ctxVista.beginPath(); ctxVista.moveTo(p.eje[0][0], p.eje[0][1]); ctxVista.lineTo(p.eje[1][0], p.eje[1][1]); ctxVista.stroke();
      ctxVista.fillStyle = '#ffdd55';
      ctxVista.beginPath(); ctxVista.arc(p.eje[0][0], p.eje[0][1], 5, 0, Math.PI * 2); ctxVista.fill();
    }
  } } else {
    ctxVista.fillStyle = 'rgba(0,0,0,0.55)';
    ctxVista.fillRect(0, H - 34, W, 34);
    ctxVista.fillStyle = '#fff';
    ctxVista.font = '15px "Space Grotesk", sans-serif';
    ctxVista.fillText('Buscando la mesa… si no aparece, apretá «Detectar la mesa».', 12, H - 12);
  }
}

// ------------------------------------------------------------
// Asistente visual de apunte (modo a mano): distancia en la mira con rango ideal,
// guía del tamaño de una cabeza a esa distancia, barra de escala y el volumen.
// ------------------------------------------------------------

function rangoIdeal() {
  const voxel = +$('libVoxel').value || 5;
  if (voxel <= 2) return [520, 680];
  if (voxel <= 3) return [560, 800];
  if (voxel <= 5) return [600, 1000];
  return [700, 1300];
}

function dibujarHudLibre(z, W, H, libreActivo) {
  const ctx = ctxVista;
  const cx = W / 2, cy = H / 2;
  // distancia en la mira: mediana de un bloque de 15×15
  const vals = [];
  for (let v = cy - 7; v <= cy + 7; v++) for (let u = cx - 7; u <= cx + 7; u++) { const d = z[v * W + u]; if (d > 0) vals.push(d); }
  vals.sort((a, b) => a - b);
  const d = vals.length > 20 ? vals[vals.length >> 1] : 0;
  const [dMin, dMax] = rangoIdeal();
  let color = '#ffdd55', texto = 'sin dato en la mira';
  if (d) {
    if (d < 480) { color = '#ff5a5a'; texto = `${(d / 10).toFixed(0)} cm — demasiado cerca, alejate`; }
    else if (d < dMin) { color = '#ffb347'; texto = `${(d / 10).toFixed(0)} cm — un poco cerca (ideal ${dMin / 10}–${dMax / 10} cm)`; }
    else if (d <= dMax) { color = '#5ee27a'; texto = `${(d / 10).toFixed(0)} cm — bien`; }
    else { color = '#ffb347'; texto = `${(d / 10).toFixed(0)} cm — acercate (ideal ${dMin / 10}–${dMax / 10} cm)`; }
  }
  const dRef = d || (dMin + dMax) / 2;
  const pxPorMm = N.INTR.fx / dRef;
  // volumen
  if (libreActivo && $('hudVolumen').checked) {
    const segs = estado.libre.segmentos || [];
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (const [a, b] of segs) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke(); ctx.setLineDash([]);
  }
  // guía de cabeza: óvalo de 15 × 22 cm a la distancia de la mira
  if ($('hudGuia').checked) {
    const rx = 75 * pxPorMm, ry = 110 * pxPorMm;
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = '12px "JetBrains Mono", monospace';
    ctx.fillText('cabeza', cx - 22, cy - ry - 6);
  }
  // escala de 10 cm
  if ($('hudEscala').checked) {
    const largo = 100 * pxPorMm;
    ctx.lineWidth = 3; ctx.strokeStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(14, H - 48); ctx.lineTo(14 + largo, H - 48); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, H - 54); ctx.lineTo(14, H - 42); ctx.moveTo(14 + largo, H - 54); ctx.lineTo(14 + largo, H - 42); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '12px "JetBrains Mono", monospace'; ctx.fillText('10 cm a esa distancia', 14, H - 58);
  }
  // mira
  ctx.lineWidth = 2; ctx.strokeStyle = color;
  ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 22, cy); ctx.lineTo(cx + 22, cy); ctx.moveTo(cx, cy - 22); ctx.lineTo(cx, cy + 22); ctx.stroke();
  // cartel de distancia
  ctx.font = 'bold 16px "Space Grotesk", sans-serif';
  const ancho = ctx.measureText(texto).width + 20;
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(cx - ancho / 2, cy + 28, ancho, 26);
  ctx.fillStyle = color; ctx.fillText(texto, cx - ancho / 2 + 10, cy + 46);
  // aviso inferior
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, H - 30, W, 30);
  ctx.fillStyle = '#fff'; ctx.font = '14px "Space Grotesk", sans-serif';
  if (!libreActivo) ctx.fillText('Encuadrá la cabeza en el óvalo, con la mira en la nariz, y apretá «Empezar».', 12, H - 10);
  else {
    const L = estado.libre;
    const c = L && L.ultimoEstado && L.ultimoEstado.calidad;
    ctx.fillText(c && !c.ok ? 'Frená: volvé despacio a la última posición buena hasta que el semáforo dé verde.' : 'Movete despacio en arco, manteniendo la mira sobre la cabeza y la distancia en verde.', 12, H - 10);
  }
}

// anillo de cobertura sobre la vista previa del modelo
function dibujarCobertura(ctx, m, ancho, alto) {
  if (!m.cobertura) return;
  const R = 34, cx = ancho - R - 12, cy = alto - R - 12;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(cx, cy, R + 8, 0, Math.PI * 2); ctx.fill();
  const radios = [[R - 20, R - 13], [R - 11, R - 4], [R - 2, R + 5]]; // abajo, al nivel, arriba
  for (let f = 0; f < 3; f++) for (let s = 0; s < 36; s++) {
    const a0 = (s - 0.5) * Math.PI / 18 - Math.PI / 2, a1 = (s + 0.5) * Math.PI / 18 - Math.PI / 2;
    ctx.beginPath(); ctx.arc(cx, cy, radios[f][1], a0, a1); ctx.arc(cx, cy, radios[f][0], a1, a0, true); ctx.closePath();
    ctx.fillStyle = m.cobertura[f * 36 + s] ? 'rgba(94,226,122,0.9)' : 'rgba(255,255,255,0.15)';
    ctx.fill();
  }
  const a = m.acimut - Math.PI / 2;
  ctx.strokeStyle = '#ffdd55'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (R + 6), cy + Math.sin(a) * (R + 6)); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '10px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
  ctx.fillText('👁', cx, cy + 4);
  ctx.restore();
  let cubiertos = 0; for (let s = 0; s < 36; s++) if (m.cobertura[36 + s] || m.cobertura[s] || m.cobertura[72 + s]) cubiertos++;
  return cubiertos * 10;
}

// ============================================================
// Capturas
// ============================================================

function actualizarModo() {
  const modo = $('optModo').value;
  const relieve = modo === 'relieve', libre = modo === 'libre';
  $('notaModo').style.display = relieve || libre ? 'none' : '';
  $('notaRelieve').style.display = relieve ? '' : 'none';
  $('ayudaLibre').style.display = libre ? '' : 'none';
  $('zonaLibre').style.display = libre ? '' : 'none';
  $('barraLibre').style.display = libre ? '' : 'none';
  $('barraTomas').style.display = libre ? 'none' : '';
  $('chequeoBloque').style.display = libre ? 'none' : '';
  $('hudOpciones').style.display = libre ? '' : 'none';
  $('opcionesVolumen').style.display = modo === 'volumen' ? '' : 'none';
  $('btnDetectarMesa').style.display = libre ? 'none' : '';
  $('seccionCapturas').style.display = libre ? 'none' : '';
  $('spanAngulo').style.display = modo === 'volumen' ? '' : 'none';
  $('estadoCaptura').textContent = '';
  if (!libre && estado.libre) libreDetener();
  if (estado.ultimoMm) dibujarVista();
  actualizarPlan();
  libreBotones();
}

// ============================================================
// Presets: la mejor configuración para cada tipo de escaneo
// ============================================================

const PRESETS = {
  ultra: { modo: 'libre', libLado: 300, libVoxel: 3, libEsc: 4, libBilateral: true, libDistancia: 0, libRefinar: 1, optSuavizado: 2, optSuavizadoTipo: 'bilateral', optRelleno: 'solido', optReducir: 'q200000', optAgujeros: true,
    nota: 'Ultra fino: seguimiento ágil (160×120, vóxeles de 3 mm, para poder moverse rápido) y, al terminar, refinado final a 1 mm: las vistas guardadas a resolución completa se reajustan contra el modelo y se vuelven a fundir en un volumen fino sólo alrededor de la pieza. Filtro adaptativo del sensor, fusión ponderada por ángulo y distancia, suavizado bilateral que conserva los rasgos y malla optimizada por QEM a 200 mil triángulos. Kinect a 50–60 cm, movimientos muy lentos (2–4 cuadros por segundo). Pensado para caras, manos, piezas con detalle fino.' },
  cara: { modo: 'libre', libLado: 300, libVoxel: 3, libEsc: 4, libBilateral: true, libDistancia: 0, libRefinar: 1.5, optSuavizado: 1, optSuavizadoTipo: 'bilateral', optRelleno: 'solido', optReducir: 0, optAgujeros: true,
    nota: 'Cara y gestos, máximo detalle: seguimiento ágil de 3 mm y refinado final a 1,5 mm con las vistas guardadas a resolución completa, más filtro de ruido. El Kinect mide más fino cuanto más cerca: trabajá a 55–65 cm (no menos de 50). La persona sostiene la expresión sin moverse; recorré despacio de oreja a oreja pasando por arriba y por debajo del mentón. Al terminar tarda un minuto en refinar.' },
  cabeza: { modo: 'libre', libLado: 400, libVoxel: 3, libEsc: 4, libBilateral: true, libDistancia: 0, libRefinar: 1.5, optSuavizado: 2, optRelleno: 'solido', optReducir: 0, optSuavizadoTipo: 'bilateral', optAgujeros: true,
    nota: 'Cabeza o busto a mano: la persona quieta, vos girás alrededor a 60–80 cm. Volumen de 40 cm, detalle de 3 mm y filtro de ruido; suavizado leve para no perder la nariz y los labios. Para cabeza y hombros subí el volumen a 50 cm.' },
  cuerpo: { modo: 'libre', libLado: 800, libVoxel: 6, libEsc: 4, libBilateral: false, libDistancia: 0, libRefinar: 0, optSuavizado: 5, optRelleno: 'solido', optReducir: 2, optSuavizadoTipo: 'bilateral', optAgujeros: true,
    nota: 'Medio cuerpo a mano: la persona sentada y quieta, vos a 1 m dando la vuelta. Volumen de 80 cm y 6 mm de detalle para que el seguimiento sea ágil.' },
  grande: { modo: 'libre', libLado: 1000, libVoxel: 8, libEsc: 4, libBilateral: false, libDistancia: 0, libRefinar: 0, optSuavizado: 5, optRelleno: 'solido', optReducir: 2, optSuavizadoTipo: 'bilateral', optAgujeros: true,
    nota: 'Objeto grande a mano (silla, escultura, maqueta): volumen de 1 m y 8 mm de detalle. Dá la vuelta completa a 1–1,2 m, despacio.' },
  chica: { modo: 'volumen', optAncho: 160, optProfundo: 160, optAlto: 160, optCorte: 4, optZmin: 450, optZmax: 1000, optPaso: 30, optCuadros: 20, optVoxel: 2, optSuavizado: 5, optRelleno: 'solido', optReducir: 0, optSuavizadoTipo: 'bilateral', optAgujeros: true,
    nota: 'Pieza chica (5–15 cm) sobre base giratoria: acercá el Kinect al mínimo (60 cm), caja de 16 cm, una toma cada 30° con 20 cuadros para bajar el ruido, y detalle de 2 mm.' },
  mediana: { modo: 'volumen', optAncho: 400, optProfundo: 400, optAlto: 350, optCorte: 4, optZmin: 500, optZmax: 1300, optPaso: 45, optCuadros: 10, optVoxel: 3, optSuavizado: 5, optRelleno: 'solido', optReducir: 0, optSuavizadoTipo: 'bilateral', optAgujeros: true,
    nota: 'Pieza mediana (15–40 cm) sobre base giratoria, a 70–100 cm: caja de 40 cm, una toma cada 45° con 10 cuadros, detalle de 3 mm.' },
  relieve: { modo: 'relieve', optAncho: 300, optProfundo: 300, optAlto: 120, optCorte: 3, optZmin: 450, optZmax: 1000, optCuadros: 20, optVoxel: 2, optSuavizado: 2, optRelleno: 'solido', optReducir: 0, optSuavizadoTipo: 'bilateral', optAgujeros: true,
    nota: 'Relieve o placa: el Kinect mirando desde arriba a 60–80 cm, una sola toma de 20 cuadros, detalle de 2 mm y suavizado leve para no perder los bordes.' },
  personalizado: { nota: 'Personalizado: los ajustes quedan como los dejaste (modo, caja, paso, cuadros y resolución).' }
};

function aplicarPreset(nombre) {
  const p = PRESETS[nombre]; if (!p) return;
  for (const [id, valor] of Object.entries(p)) {
    if (id === 'modo' || id === 'nota') continue;
    const el = $(id); if (!el) continue;
    if (el.type === 'checkbox') el.checked = !!valor; else el.value = String(valor);
    if (id === 'optZmin') $('valZmin').textContent = valor + ' mm';
    if (id === 'optZmax') $('valZmax').textContent = valor + ' mm';
  }
  if (p.modo) $('optModo').value = p.modo;
  $('presetNota').textContent = p.nota || '';
  actualizarModo();
  if (estado.plano && estado.ultimoMm && p.modo !== 'libre') { estado.desplazamiento = [0, 0]; recentrar(true); }
  dibujarVista();
}
document.querySelectorAll('input[name="preset"]').forEach(r => r.addEventListener('change', () => aplicarPreset(r.value)));
$('optModo').addEventListener('change', () => { const r = document.querySelector('input[name="preset"][value="personalizado"]'); if (r) r.checked = true; $('presetNota').textContent = PRESETS.personalizado.nota; });
$('btnGenerarBarra').addEventListener('click', () => { $('seccionModelo').style.display = ''; generar(); });
$('btnRepetirUltima').addEventListener('click', () => { if (!estado.tomas.length) { toast('Todavía no hay tomas'); return; } repetirToma(estado.tomas.length - 1); });
$('btnBorrarUltima').addEventListener('click', () => { if (!estado.tomas.length) { toast('No hay tomas para borrar'); return; } estado.tomas.pop(); estado.ajuste = null; dibujarCapturas(); actualizarPlan(); toast('Última toma borrada'); });
$('optModo').addEventListener('change', actualizarModo);

async function capturar() {
  if (!estado.fuente || !estado.ultimoMm) { toast('Primero conectá el Kinect o la pieza de demostración'); return; }
  if (!estado.marco) { toast('Antes hay que detectar la mesa'); return; }
  if (estado.capturando) return;
  const total = +$('optCuadros').value || 1;
  if ($('optCuenta').checked) {
    for (let n = 3; n > 0; n--) {
      $('cuentaRegresiva').textContent = n;
      await new Promise(r => setTimeout(r, 1000));
      if (!estado.fuente) { $('cuentaRegresiva').textContent = ''; return; }
    }
    $('cuentaRegresiva').textContent = '';
  }
  estado.capturando = { total, cuadros: [], angulo: +$('optAngulo').value || 0 };
  $('estadoCaptura').textContent = 'capturando…';
}

function evaluarTomaUI(toma, cuadros) {
  const { zmin, zmax } = leerRango();
  toma.calidad = N.evaluarToma(toma.z, estado.marco, leerCaja(), { corte: leerCorte(), zmin, zmax, cuadros });
}

function terminarCaptura(c) {
  const z = N.medianaDeCuadros(c.cuadros);
  const toma = { z, angulo: c.angulo };
  evaluarTomaUI(toma, c.cuadros);
  let numero;
  if (estado.reemplazar !== null && estado.tomas[estado.reemplazar]) {
    estado.tomas[estado.reemplazar] = toma;
    numero = estado.reemplazar + 1;
    estado.reemplazar = null;
  } else {
    estado.tomas.push(toma);
    numero = estado.tomas.length;
  }
  estado.ajuste = null;
  $('estadoCaptura').textContent = `toma ${numero} lista (${c.angulo}°): ${toma.calidad.nivel}`;
  dibujarCapturas();
  $('seccionModelo').style.display = '';
  const plan = actualizarPlan();
  if (toma.calidad.nivel === 'mala') toast(`Toma ${numero} floja: ${toma.calidad.consejos[0]}`);
  else if ($('optModo').value === 'volumen' && plan && plan.siguiente !== null) toast(`Toma ${numero} guardada. Girá la pieza hasta ${plan.siguiente}° y capturá la siguiente.`);
  else if ($('optModo').value === 'volumen') toast(`Toma ${numero} guardada. Ya están todas las del plan: podés generar el modelo.`);
  else toast(`Toma ${numero} guardada.`);
}

function repetirToma(i) {
  const t = estado.tomas[i];
  if (!t) return;
  if (!estado.fuente) { toast('Conectá el Kinect para repetir la toma'); return; }
  estado.reemplazar = i;
  $('optAngulo').value = t.angulo;
  toast(`Girá la pieza hasta ${t.angulo}° y quedate quieto: se repite la toma ${i + 1}`);
  $('lienzoVista').scrollIntoView({ behavior: 'smooth', block: 'center' });
  capturar();
}

// ============================================================
// Asistente: plan de tomas (rosa de ángulos)
// ============================================================

function actualizarPlan() {
  const relieve = $('optModo').value !== 'volumen';
  $('planTomas').style.display = relieve ? 'none' : '';
  if (relieve) return null;
  const paso = +$('optPaso').value || 45;
  const plan = N.planDeTomas(estado.tomas, paso);
  const angulo = +$('optAngulo').value || 0;
  const svg = $('rosaAngulos');
  const R = 78;
  const puntos = plan.plan.map(e => {
    const a = (e.angulo - 90) * Math.PI / 180; // 0° abajo (mirando al Kinect) → lo dibujamos con 0° hacia el ojo
    const x = R * Math.sin(e.angulo * Math.PI / 180), y = R * Math.cos(e.angulo * Math.PI / 180);
    const t = e.toma !== null ? estado.tomas[e.toma] : null;
    const color = !t ? '#c9c9c4' : t.calidad ? ({ buena: '#2e9e5b', regular: '#e6a700', mala: '#d9534f' })[t.calidad.nivel] : '#2e9e5b';
    const actual = ((angulo % 360) + 360) % 360 === e.angulo;
    return `<g class="kin-rosa__punto" data-angulo="${e.angulo}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${actual ? 11 : 8}" fill="${color}" stroke="${actual ? '#ffdd55' : 'rgba(0,0,0,0.25)'}" stroke-width="${actual ? 3 : 1.5}"/><text x="${(x * 1.3).toFixed(1)}" y="${(y * 1.3 + 4).toFixed(1)}" text-anchor="middle" font-size="11" fill="currentColor">${e.angulo}°</text></g>`;
  });
  svg.innerHTML = `
    <circle cx="0" cy="0" r="${R}" fill="none" stroke="rgba(0,0,0,0.2)" stroke-dasharray="4 4"/>
    <rect x="-22" y="-16" width="44" height="26" rx="6" fill="rgba(198,90,53,0.18)" stroke="rgba(0,0,0,0.3)"/>
    <text x="0" y="3" text-anchor="middle" font-size="9" fill="currentColor">PIEZA</text>
    <text x="0" y="16" text-anchor="middle" font-size="7" fill="currentColor" opacity="0.7">vista desde arriba</text>
    <text x="0" y="122" text-anchor="middle" font-size="16">👁</text>
    <text x="0" y="-114" text-anchor="middle" font-size="8" fill="currentColor" opacity="0.6">atrás</text>
    ${puntos.join('')}`;
  svg.querySelectorAll('.kin-rosa__punto').forEach(g => g.addEventListener('click', () => {
    $('optAngulo').value = g.dataset.angulo;
    actualizarPlan();
  }));
  const paso_ = plan.completas + 1;
  if (plan.siguiente === null) {
    $('planPaso').textContent = `${plan.total} de ${plan.total} tomas listas`;
    const flojas = estado.tomas.filter(t => t.calidad && t.calidad.nivel === 'mala').length;
    $('planInstruccion').textContent = flojas ? `Hay ${flojas} toma${flojas > 1 ? 's' : ''} floja${flojas > 1 ? 's' : ''}: repetila${flojas > 1 ? 's' : ''} desde su tarjeta o generá el modelo igual y mirá el informe.` : 'Están todas las tomas del plan. Generá el modelo 3D, y si el informe marca un lado poco visto, sumá una toma ahí.';
  } else {
    $('planPaso').textContent = `Toma ${Math.min(paso_, plan.total)} de ${plan.total} · a ${plan.siguiente}°`;
    if (plan.completas === 0) $('planInstruccion').textContent = 'Apoyá la pieza centrada en la base, con la marca de 0° mirando al Kinect, y capturá. No muevas el Kinect en todo el escaneo.';
    else $('planInstruccion').textContent = `Girá la base hasta la marca de ${plan.siguiente}° (${plan.siguiente / paso} marca${plan.siguiente / paso > 1 ? 's' : ''} de ${paso}° desde el inicio, siempre para el mismo lado), esperá a que la pieza quede quieta y capturá.`;
    if (((angulo % 360) + 360) % 360 !== plan.siguiente && estado.reemplazar === null) $('optAngulo').value = plan.siguiente;
  }
  return plan;
}
$('optPaso').addEventListener('change', actualizarPlan);
$('optAngulo').addEventListener('input', actualizarPlan);
$('btnCapturar').addEventListener('click', capturar);

function miniatura(z, lienzo) {
  const W = N.INTR.ancho, H = N.INTR.alto, w = 160, h = 120;
  lienzo.width = w; lienzo.height = h;
  const ctx = lienzo.getContext('2d');
  const img = ctx.createImageData(w, h);
  const { zmin, zmax } = leerRango();
  const c = [0, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = z[Math.floor(y * H / h) * W + Math.floor(x * W / w)];
    const o = (y * w + x) * 4;
    if (!(d > 0)) { img.data[o] = 40; img.data[o + 1] = 40; img.data[o + 2] = 40; }
    else { colorProfundidad(d, zmin, zmax, c); img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; }
    img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

function dibujarCapturas() {
  const lista = $('listaCapturas');
  lista.innerHTML = '';
  if (!estado.tomas.length) {
    lista.innerHTML = '<div class="kin-captura kin-captura--vacia">Todavía no hay tomas. Acomodá la pieza y apretá «Capturar esta toma».</div>';
    return;
  }
  estado.tomas.forEach((t, i) => {
    const card = document.createElement('div');
    card.className = 'kin-captura';
    const cv = document.createElement('canvas');
    miniatura(t.z, cv);
    card.appendChild(cv);
    const pie = document.createElement('div');
    pie.className = 'kin-captura__pie';
    pie.innerHTML = `<span>#${i + 1}</span><input type="number" step="1" value="${t.angulo}" aria-label="Ángulo de la toma ${i + 1}"><span>°</span><button class="kin-captura__borrar" type="button" title="Borrar esta toma">✕</button>`;
    pie.querySelector('input').addEventListener('change', (e) => { t.angulo = +e.target.value || 0; estado.ajuste = null; actualizarPlan(); });
    pie.querySelector('button').addEventListener('click', () => { estado.tomas.splice(i, 1); estado.ajuste = null; dibujarCapturas(); actualizarPlan(); });
    card.appendChild(pie);
    if (!t.calidad && estado.marco) evaluarTomaUI(t);
    if (t.calidad) {
      card.classList.add('kin-captura--' + t.calidad.nivel);
      const cal = document.createElement('div');
      cal.className = 'kin-captura__calidad';
      cal.innerHTML = `<span class="kin-captura__sello"></span><span>${t.calidad.nivel} · ${t.calidad.puntaje}/100</span><button class="kin-captura__repetir" type="button">↻ repetir</button>`;
      cal.querySelector('button').addEventListener('click', () => repetirToma(i));
      card.appendChild(cal);
      if (t.calidad.nivel !== 'buena') {
        const p = document.createElement('p');
        p.className = 'kin-captura__consejos';
        p.textContent = t.calidad.consejos[0];
        card.appendChild(p);
      }
    }
    lista.appendChild(card);
  });
}
dibujarCapturas();
aplicarPreset('cabeza');
$('optGuiasBase').addEventListener('change', () => dibujarVista());

$('btnBorrarTomas').addEventListener('click', () => {
  if (!estado.tomas.length) return;
  if (!confirm('¿Borrar todas las tomas?')) return;
  estado.tomas = []; estado.ajuste = null; dibujarCapturas(); actualizarPlan();
});

// Guardar / cargar tomas (mm en enteros de 16 bits, base64)
function aBase64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
function deBase64(b64) { const s = atob(b64); const u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); return u8; }

$('btnGuardarTomas').addEventListener('click', () => {
  if (!estado.tomas.length) { toast('No hay tomas para guardar'); return; }
  const tomas = estado.tomas.map(t => {
    const u16 = new Uint16Array(t.z.length);
    for (let i = 0; i < u16.length; i++) u16[i] = Math.round(t.z[i]);
    return { angulo: t.angulo, z: aBase64(new Uint8Array(u16.buffer)) };
  });
  const datos = {
    formato: 'escaneo-kinect', version: 1, fecha: new Date().toISOString(),
    ancho: N.INTR.ancho, alto: N.INTR.alto, unidad: 'mm',
    plano: estado.plano, centro: estado.auto ? estado.auto.centro : null, auto: estado.auto ? estado.auto.auto : null,
    desplazamiento: estado.desplazamiento, rango: leerRango(), caja: leerCaja(), corte: leerCorte(), modo: $('optModo').value,
    tomas
  };
  descargar(new Blob([JSON.stringify(datos)], { type: 'application/json' }), 'escaneo-kinect-tomas.json');
  toast('Tomas guardadas');
});
$('btnCargarTomas').addEventListener('click', () => $('inputTomas').click());
$('inputTomas').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const datos = JSON.parse(await f.text());
    if (datos.formato !== 'escaneo-kinect') throw new Error('no es un archivo de tomas de esta página');
    estado.tomas = datos.tomas.map(t => {
      const u8 = deBase64(t.z);
      const u16 = new Uint16Array(u8.buffer, u8.byteOffset, u8.byteLength / 2);
      return { z: Float32Array.from(u16), angulo: +t.angulo || 0 };
    });
    if (datos.rango) { $('optZmin').value = datos.rango.zmin; $('optZmax').value = datos.rango.zmax; $('valZmin').textContent = datos.rango.zmin + ' mm'; $('valZmax').textContent = datos.rango.zmax + ' mm'; }
    if (datos.caja) { $('optAncho').value = datos.caja.ancho; $('optAlto').value = datos.caja.alto; $('optProfundo').value = datos.caja.profundo; }
    if (datos.corte !== undefined) $('optCorte').value = datos.corte;
    if (datos.modo) { $('optModo').value = datos.modo; actualizarModo(); }
    if (datos.plano && datos.centro && datos.auto) {
      estado.plano = datos.plano;
      estado.auto = { centro: datos.centro, auto: datos.auto };
      estado.desplazamiento = datos.desplazamiento || [0, 0];
      actualizarMarco();
    }
    estado.ajuste = null;
    if (!estado.ultimoMm && estado.tomas.length) { estado.ultimoMm = estado.tomas[0].z; $('seccionEncuadre').style.display = ''; dibujarVista(); }
    $('seccionCapturas').style.display = '';
    $('seccionModelo').style.display = '';
    dibujarCapturas();
    actualizarPlan();
    toast(`${estado.tomas.length} tomas cargadas`);
  } catch (err) {
    toast('No pude leer el archivo: ' + err.message);
  }
  e.target.value = '';
});

// ============================================================
// Generar el modelo
// ============================================================

function progreso(msg) { const p = $('progreso'); p.style.display = ''; p.textContent = msg; }

async function generar() {
  if ($('optModo').value === 'libre') { if (estado.libre && estado.libre.activo) libreTerminar(); else toast('En el modo a mano alzada, primero «Empezar el escaneo libre»'); return; }
  if (!estado.tomas.length) { toast('Primero capturá al menos una toma'); return; }
  if (!estado.marco) { toast('Falta detectar la mesa (o cargar un archivo de tomas con la mesa guardada)'); return; }
  const btn = $('btnGenerar');
  btn.disabled = true;
  try {
    const { zmin, zmax } = leerRango();
    const caja = leerCaja();
    const corte = leerCorte();
    const modo = $('optModo').value;
    const filtros = { mediana: $('optMediana').checked ? 3 : 0, huecos: $('optHuecos').checked ? 2 : 0, voladores: $('optVoladores').checked ? 30 : 0 };
    progreso('Purgando los mapas de profundidad…');
    await respirar();
    const tomas = estado.tomas.map(t => ({ z: N.filtrarMapa(t.z, filtros), angulo: t.angulo }));
    let marco = estado.marco;
    let sentido = 1;
    if ($('optAjustarEje').checked && tomas.length >= 2 && estado.auto) {
      progreso('Afinando el eje de giro con las tomas…');
      await respirar();
      const d = estado.desplazamiento;
      const aj = N.ajustarEje(tomas, estado.plano, estado.auto.centro, {
        caja, corte, zmin, zmax, desplazamiento: [estado.auto.auto[0] + d[0], estado.auto.auto[1] + d[1]]
      }, progreso);
      if (aj) {
        estado.ajuste = aj;
        marco = N.armarMarco(estado.plano, estado.auto.centro, aj.desplazamiento);
        sentido = aj.sentido;
        progreso(`Eje afinado: ${aj.ajuste[0] >= 0 ? '+' : ''}${aj.ajuste[0].toFixed(1)} mm, ${aj.ajuste[1] >= 0 ? '+' : ''}${aj.ajuste[1].toFixed(1)} mm · giro ${aj.sentido === 1 ? 'antihorario' : 'horario'} visto desde arriba${aj.enElBorde ? ' (llegó al límite de la búsqueda: revisá el eje a mano)' : ''}`);
        await respirar();
      } else {
        progreso('Para afinar el eje hacen falta dos tomas separadas al menos 60°; se usa el eje tal como está.');
        await respirar();
      }
    }
    const opciones = {
      modo, caja, corte, sentido, zmin, zmax,
      voxel: +$('optVoxel').value || 3,
      huecosVacios: $('optHuecosVacios').checked,
      relleno: $('optRelleno').value,
      mayorComponente: $('optMayor').checked,
      ...opcionesPosprocesado()
    };
    const t0 = performance.now();
    const res = N.reconstruir(tomas, marco, opciones, progreso);
    if (!res.malla.idx.length) {
      progreso('No quedó nada dentro de la caja de escaneo. Revisá que la pieza esté dentro de la caja (naranja en la vista) y por encima del corte.');
      return;
    }
    estado.malla = res.malla;
    estado.mallaOriginal = res.malla; estado.vol = res.vol; estado.campo = res.campo; estado.opcionesMesa = opciones;
    $('btnBustoDeshacer').disabled = true; $('infoBusto').textContent = '';
    // nube de puntos de todas las tomas, ya en el marco de la pieza (para el PLY)
    const partes = tomas.map(t => N.aMarcoPieza(N.puntosDeMapa(t.z, { paso: 2, zmin, zmax }), marco, t.angulo, sentido));
    let total = 0; for (const p of partes) total += p.length;
    const hx = caja.ancho / 2, hz = caja.profundo / 2;
    const sel = [];
    for (const p of partes) for (let i = 0; i < p.length; i += 3) {
      if (p[i + 1] >= corte && p[i + 1] <= caja.alto && Math.abs(p[i]) <= hx && Math.abs(p[i + 2]) <= hz) sel.push(p[i] * opciones.escala, p[i + 1] * opciones.escala, p[i + 2] * opciones.escala);
    }
    estado.puntos = Float32Array.from(sel);
    const med = N.medidasMalla(res.malla);
    const cierre = N.esCerrada(res.malla);
    $('statsModelo').innerHTML = [
      `${med.triangulos.toLocaleString('es')} triángulos`,
      `${med.ancho.toFixed(0)} × ${med.profundo.toFixed(0)} × ${med.alto.toFixed(0)} mm (ancho × fondo × alto)`,
      `${med.volumenCm3.toFixed(1)} cm³ · ${med.areaCm2.toFixed(0)} cm² de superficie`,
      cierre.cerrada ? 'malla cerrada ✔' : `${cierre.aristasAbiertas} aristas abiertas`,
      res.info.agujerosRellenados ? `${res.info.agujerosRellenados} agujero(s) chico(s) cerrados` : null,
      res.info.componentes > 1 ? `${res.info.componentes - 1} pedazos sueltos descartados` : 'una sola pieza',
      `${tomas.length} toma${tomas.length > 1 ? 's' : ''} · vóxel ${res.vol.voxel.toFixed(1)} mm`
    ].filter(Boolean).map(s => `<span class="inf-stat">${s}</span>`).join('');
    progreso(`Listo en ${((performance.now() - t0) / 1000).toFixed(1)} s.`);
    armarInforme(res, tomas, med, cierre, modo);
    $('zonaResultado').style.display = '';
    if (!vista3d) vista3d = iniciarVista3D();
    vista3d.mostrar(res.malla, corte * opciones.escala);
    $('zonaResultado').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (e) {
    console.error(e);
    progreso('Falló la generación: ' + e.message);
    toast('No pude generar el modelo');
  } finally {
    btn.disabled = false;
  }
}
$('btnGenerar').addEventListener('click', generar);

// ============================================================
// Asistente: informe del escaneo
// ============================================================

function armarInforme(res, tomas, med, cierre, modo) {
  const consejos = [];
  let cobertura = null;
  if (modo === 'volumen') {
    cobertura = N.analizarCobertura(res.vol, res.campo, { altoPieza: med.max[1] });
    consejos.push(...cobertura.consejos);
  }
  const flojas = estado.tomas.map((t, i) => ({ t, i })).filter(x => x.t.calidad && x.t.calidad.nivel !== 'buena');
  for (const { t, i } of flojas) consejos.push(`Toma ${i + 1} (${t.angulo}°) salió ${t.calidad.nivel}: ${t.calidad.consejos[0]} Podés repetirla desde su tarjeta.`);
  if (estado.ajuste && estado.ajuste.enElBorde) consejos.push('El afinado del eje llegó al límite de la búsqueda: el eje inicial estaba muy corrido. Centrá la pieza en la base y ajustá el eje con las flechas antes de volver a capturar.');
  if (res.info.componentes > 3) consejos.push(`Se descartaron ${res.info.componentes - 1} pedazos sueltos: suele ser ruido o la base giratoria asomando por encima del corte. Subí el «corte» unos milímetros o activá «Quitar puntos voladores».`);
  if (!cierre.cerrada) consejos.push(`La malla tiene ${cierre.aristasAbiertas} aristas abiertas: la pieza toca el borde de la caja. Agrandá la caja y volvé a generar.`);
  if (modo === 'volumen' && tomas.length < 6) consejos.push(`Con ${tomas.length} toma${tomas.length > 1 ? 's' : ''} el modelo se rellena a ciegas por los lados que no se vieron: para una pieza completa hacé 8 tomas cada 45° (o 12 cada 30°).`);
  if (modo === 'relieve' && tomas.length === 1) consejos.push('En modo relieve todo lo que quedó detrás de la superficie vista se rellenó hasta la mesa. Si la pieza tiene partes que sobresalen hacia los lados, pasá al modo «Girando la pieza».');
  if (res.vol.voxel > 3.5 && med.ancho < 120) consejos.push('La pieza es chica para esta resolución: probá «Fina (2 mm)» para recuperar detalle.');
  const vista = cobertura ? Math.round((1 - cobertura.fraccionNoVista) * 100) : null;
  let html = `<p class="kin-bloque__titulo">📋 Informe del escaneo</p>`;
  if (vista !== null) html += `<p style="margin:0;font-size:0.88rem">Superficie vista por el sensor: <strong>${vista}%</strong>${vista < 100 ? ' (el resto se rellenó a ciegas)' : ''}.</p><div class="kin-barra"><span style="width:${vista}%"></span></div>`;
  if (consejos.length) html += `<p style="margin:0.4rem 0 0;font-size:0.88rem"><strong>Para mejorar el modelo:</strong></p><ul>${consejos.map(c => `<li>${c}</li>`).join('')}</ul>`;
  else html += `<p class="kin-informe__ok" style="margin:0.4rem 0 0">Buen escaneo: todas las tomas en verde y la pieza cubierta desde todos los lados.</p>`;
  $('informeEscaneo').innerHTML = html;
}

// ============================================================
// Vista 3D
// ============================================================

let vista3d = null;

function iniciarVista3D() {
  const lienzo = $('lienzo3d');
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const escena = new THREE.Scene();
  escena.background = new THREE.Color(0xf4f4f0);
  const camara = new THREE.PerspectiveCamera(40, 1, 1, 10000);
  const controles = new OrbitControls(camara, lienzo);
  controles.enableDamping = true;
  escena.add(new THREE.HemisphereLight(0xffffff, 0x888877, 1.1));
  const sol = new THREE.DirectionalLight(0xffffff, 1.4);
  sol.position.set(1, 2, 1.5);
  escena.add(sol);
  const contra = new THREE.DirectionalLight(0xffffff, 0.5);
  contra.position.set(-1.5, 1, -1);
  escena.add(contra);
  const grupo = new THREE.Group();
  escena.add(grupo);
  function medir() {
    const w = lienzo.clientWidth || 600, h = lienzo.clientHeight || 420;
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
  }
  medir();
  window.addEventListener('resize', medir);
  (function animar() { requestAnimationFrame(animar); controles.update(); renderer.render(escena, camara); })();
  // medición sobre el modelo: distancia, ángulo, círculo por 3 puntos, perímetro a una altura, planitud
  const medicion = { activa: false, puntos: [], objetos: [], malla: null, datos: null };
  const rayo = new THREE.Raycaster();
  let bajada = null;
  const rojo = 0xff3e00;
  const marcar = (p) => {
    const tam = medicion.malla.geometry.boundingBox.getSize(new THREE.Vector3()).length() / 140;
    const esfera = new THREE.Mesh(new THREE.SphereGeometry(tam, 12, 12), new THREE.MeshBasicMaterial({ color: rojo }));
    esfera.position.copy(p); grupo.add(esfera); medicion.objetos.push(esfera);
  };
  const linea = (pts, cerrar = false) => {
    const geo = new THREE.BufferGeometry().setFromPoints(pts.map(q => q instanceof THREE.Vector3 ? q : new THREE.Vector3(q[0], q[1], q[2])));
    const obj = cerrar ? new THREE.LineLoop(geo, new THREE.LineBasicMaterial({ color: rojo })) : new THREE.Line(geo, new THREE.LineBasicMaterial({ color: rojo }));
    grupo.add(obj); medicion.objetos.push(obj);
  };
  const limpiar = () => { medicion.puntos = []; medicion.objetos.forEach(o => grupo.remove(o)); medicion.objetos = []; };
  const mm = (v) => `${v.toFixed(1)} mm (${(v / 10).toFixed(2)} cm)`;
  lienzo.addEventListener('pointerdown', (e) => { bajada = [e.clientX, e.clientY]; });
  lienzo.addEventListener('pointerup', (e) => {
    if (!medicion.activa || !bajada || !medicion.malla) return;
    if (Math.hypot(e.clientX - bajada[0], e.clientY - bajada[1]) > 4) return; // fue un giro, no un clic
    const r = lienzo.getBoundingClientRect();
    const nd = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayo.setFromCamera(nd, camara);
    const hits = rayo.intersectObject(medicion.malla);
    if (!hits.length) return;
    const p = hits[0].point.clone();
    const modo = $('optMedida').value;
    const necesarios = { distancia: 2, angulo: 3, circulo: 3, perimetro: 1, plano: 1 }[modo] || 2;
    if (medicion.puntos.length >= necesarios) limpiar();
    medicion.puntos.push(p);
    marcar(p);
    const n = medicion.puntos.length;
    if (n < necesarios) { $('medidaTexto').textContent = `Punto ${n} de ${necesarios}: hacé clic en el siguiente`; return; }
    const P = medicion.puntos;
    if (modo === 'distancia') {
      linea([P[0], P[1]]);
      const d = P[0].distanceTo(P[1]);
      $('medidaTexto').textContent = `${mm(d)} entre los dos puntos · Δx ${Math.abs(P[1].x - P[0].x).toFixed(1)} · Δalto ${Math.abs(P[1].y - P[0].y).toFixed(1)} · Δfondo ${Math.abs(P[1].z - P[0].z).toFixed(1)} mm`;
    } else if (modo === 'angulo') {
      linea([P[0], P[1], P[2]]);
      const a = P[0].clone().sub(P[1]).normalize(), b = P[2].clone().sub(P[1]).normalize();
      const ang = Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) * 180 / Math.PI;
      $('medidaTexto').textContent = `Ángulo en el segundo punto: ${ang.toFixed(1)}° · lados ${mm(P[0].distanceTo(P[1]))} y ${mm(P[2].distanceTo(P[1]))}`;
    } else if (modo === 'circulo') {
      const c = N.circuloPorTresPuntos([P[0].x, P[0].y, P[0].z], [P[1].x, P[1].y, P[1].z], [P[2].x, P[2].y, P[2].z]);
      if (!c) { $('medidaTexto').textContent = 'Los tres puntos están alineados: no definen un círculo'; return; }
      // dibujar el círculo en su plano
      const nrm = new THREE.Vector3(...c.normal), u = new THREE.Vector3().subVectors(P[0], new THREE.Vector3(...c.centro)).normalize(), v = new THREE.Vector3().crossVectors(nrm, u);
      const pts = []; for (let i = 0; i < 72; i++) { const t = i / 72 * Math.PI * 2; pts.push(new THREE.Vector3(...c.centro).addScaledVector(u, c.radio * Math.cos(t)).addScaledVector(v, c.radio * Math.sin(t))); }
      linea(pts, true); marcar(new THREE.Vector3(...c.centro));
      $('medidaTexto').textContent = `Círculo por los 3 puntos: radio ${mm(c.radio)} · diámetro ${mm(2 * c.radio)} · circunferencia ${mm(2 * Math.PI * c.radio)}`;
    } else if (modo === 'perimetro') {
      const corte = N.cortarConPlano(medicion.datos, [p.x, p.y, p.z], [0, 1, 0]);
      if (!corte.lazos.length) { $('medidaTexto').textContent = 'No hay contorno a esa altura'; return; }
      // el lazo más cercano al clic (y el mayor, si es otro)
      let mejor = -1, dm = Infinity;
      corte.lazos.forEach((lz, i) => { for (const q of lz) { const d = Math.hypot(q[0] - p.x, q[1] - p.y, q[2] - p.z); if (d < dm) { dm = d; mejor = i; } } });
      linea(corte.lazos[mejor], true);
      let txt = `Perímetro a ${p.y.toFixed(1)} mm de alto: ${mm(corte.perimetros[mejor])}`;
      if (corte.mayor !== mejor) txt += ` · el contorno mayor a esa altura mide ${mm(corte.perimetros[corte.mayor])}`;
      $('medidaTexto').textContent = txt;
    } else if (modo === 'plano') {
      const pl = N.planoLocal(medicion.datos, [p.x, p.y, p.z], 15);
      if (!pl) { $('medidaTexto').textContent = 'Pocos puntos alrededor: probá en otro lugar'; return; }
      const nrm = new THREE.Vector3(...pl.normal); const u = new THREE.Vector3(1, 0, 0); if (Math.abs(u.dot(nrm)) > 0.9) u.set(0, 1, 0); u.cross(nrm).normalize(); const v = new THREE.Vector3().crossVectors(nrm, u);
      const pts = []; for (let i = 0; i < 48; i++) { const t = i / 48 * Math.PI * 2; pts.push(new THREE.Vector3(...pl.punto).addScaledVector(u, 15 * Math.cos(t)).addScaledVector(v, 15 * Math.sin(t))); }
      linea(pts, true); linea([new THREE.Vector3(...pl.punto), new THREE.Vector3(...pl.punto).addScaledVector(nrm, 20)]);
      const inclinacion = Math.acos(Math.abs(nrm.y)) * 180 / Math.PI;
      $('medidaTexto').textContent = `Planitud en 15 mm alrededor: desvío RMS ${pl.rms.toFixed(2)} mm (${pl.puntos} vértices) · la superficie está inclinada ${inclinacion.toFixed(1)}° respecto de la horizontal`;
    }
  });
  return {
    medir(activar) {
      medicion.activa = activar;
      lienzo.style.cursor = activar ? 'crosshair' : '';
      if (activar) $('medidaTexto').textContent = 'Hacé clic en el modelo (elegí qué medir en la lista)';
    },
    borrarMedidas() { limpiar(); $('medidaTexto').textContent = ''; },
    mostrar(malla, base) {
      while (grupo.children.length) grupo.remove(grupo.children[0]);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(malla.pos), 3));
      geo.setIndex(new THREE.BufferAttribute(Uint32Array.from(malla.idx), 1));
      geo.computeVertexNormals();
      const objeto = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xd8a24a, metalness: 0.05, roughness: 0.65, side: THREE.DoubleSide }));
      grupo.add(objeto);
      geo.computeBoundingBox();
      medicion.malla = objeto; medicion.datos = malla; medicion.puntos = []; medicion.objetos = []; $('medidaTexto').textContent = '';
      const caja = geo.boundingBox;
      const tam = caja.getSize(new THREE.Vector3());
      const r = tam.length() / 2 || 1;
      const grilla = new THREE.GridHelper(Math.ceil(r * 3 / 50) * 50, Math.ceil(r * 3 / 50), 0x999999, 0xcccccc);
      grilla.position.y = base;
      grupo.add(grilla);
      const centro = caja.getCenter(new THREE.Vector3());
      controles.target.copy(centro);
      camara.position.set(centro.x + r * 1.4, centro.y + r * 1.2, centro.z - r * 1.8);
      camara.near = r / 100; camara.far = r * 40;
      camara.updateProjectionMatrix();
      medir();
    }
  };
}

// ============================================================
// Descargas
// ============================================================

function descargar(blob, nombre) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
$('btnMedir').addEventListener('click', () => {
  if (!vista3d) return;
  const activo = $('btnMedir').classList.toggle('btn--primary');
  vista3d.medir(activo);
  toast(activo ? 'Modo medición: hacé clic en el modelo (arrastrá para girar); elegí qué medir en la lista' : 'Medición desactivada');
});
$('btnMedirBorrar').addEventListener('click', () => { if (vista3d) vista3d.borrarMedidas(); });
$('optMedida').addEventListener('change', () => { if (vista3d) vista3d.borrarMedidas(); if (!$('btnMedir').classList.contains('btn--primary')) $('btnMedir').click(); });
$('btnSTL').addEventListener('click', () => {
  if (!estado.malla) return;
  descargar(new Blob([N.aSTL(estado.malla)], { type: 'model/stl' }), 'escaneo-kinect.stl');
  toast('STL descargado: llevalo al slicer o a Tinkercad');
});
$('btnOBJ').addEventListener('click', () => {
  if (!estado.malla) return;
  descargar(new Blob([N.aOBJ(estado.malla, 'escaneo-kinect')], { type: 'model/obj' }), 'escaneo-kinect.obj');
  toast('OBJ descargado');
});
$('btnPLY').addEventListener('click', () => {
  if (!estado.puntos) { toast('El escaneo libre no guarda nube de puntos: usá el STL o el OBJ'); return; }
  descargar(new Blob([N.aPLY(estado.puntos)], { type: 'application/octet-stream' }), 'escaneo-kinect-puntos.ply');
  toast('Nube de puntos descargada (abrila en MeshLab o CloudCompare)');
});

window.addEventListener('beforeunload', () => { if (estado.fuente) estado.fuente.cerrar(); });
