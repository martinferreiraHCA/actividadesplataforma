// Cliente del puente local (kinect-puente.py): los cuadros del Kinect llegan por WebSocket desde
// un programa en Python que lee el sensor con libusb en esta misma computadora. Mismo contrato
// que KinectV1: iniciarProfundidad(onCuadro) entrega { crudo11: Uint8Array(422400), tiempo }.

export class PuenteKinect {
  constructor(url = 'ws://127.0.0.1:9876') {
    this.url = url; this.ws = null; this.corriendo = false;
    this.modelo = 'Kinect por el puente local';
    this.estadisticas = { cuadros: 0, incompletos: 0, perdidos: 0, errores: 0 };
    this.descripcion = url;
    this.onError = null;
    this.onEstado = null;   // (estado, mensaje): «buscando» mientras el puente espera el Kinect, «transmitiendo» cuando llega
    this.estadoPuente = null; this.mensajePuente = '';
  }
  iniciarProfundidad(onCuadro) {
    return new Promise((resolver, rechazar) => {
      let abierto = false;
      let ws;
      try { ws = new WebSocket(this.url); } catch (e) { rechazar(Object.assign(new Error(e.message), { fase: 'puente' })); return; }
      ws.binaryType = 'arraybuffer';
      this.ws = ws;
      ws.onopen = () => { abierto = true; this.corriendo = true; resolver(); };
      ws.onmessage = (ev) => {
        if (typeof ev.data === 'string') {
          try {
            const est = JSON.parse(ev.data);
            if (est.modelo) this.modelo = est.modelo + ' (puente local)';
            if (est.estado) { this.estadoPuente = est.estado; this.mensajePuente = est.mensaje || ''; if (this.onEstado) this.onEstado(est.estado, est.mensaje || ''); }
          } catch (e) { /* nada */ }
          return;
        }
        const bytes = new Uint8Array(ev.data);
        if (bytes.length !== 422400) { this.estadisticas.incompletos++; return; }
        this.estadisticas.cuadros++;
        onCuadro({ crudo11: bytes, tiempo: performance.now() });
      };
      ws.onerror = () => { if (!abierto) rechazar(Object.assign(new Error('no responde nadie en ' + this.url), { fase: 'puente' })); };
      ws.onclose = () => {
        if (!abierto) { rechazar(Object.assign(new Error('no responde nadie en ' + this.url), { fase: 'puente' })); return; }
        if (this.corriendo) { this.corriendo = false; if (this.onError) this.onError(Object.assign(new Error('se cerró la conexión con el puente'), { fase: 'puente' })); }
      };
    });
  }
  async detener() { this.corriendo = false; }
  async cerrar() { this.corriendo = false; if (this.ws) { try { this.ws.close(); } catch (e) { /* nada */ } this.ws = null; } }
}

// ¿Hay un puente corriendo en esta computadora? Resuelve true/false sin tirar errores.
export function hayPuente(url = 'ws://127.0.0.1:9876', espera = 1200) {
  return new Promise((resolver) => {
    let ws, listo = false;
    const fin = (v) => { if (listo) return; listo = true; try { ws && ws.close(); } catch (e) { /* nada */ } resolver(v); };
    try { ws = new WebSocket(url); } catch (e) { resolver(false); return; }
    ws.onopen = () => fin(true); ws.onerror = () => fin(false); ws.onclose = () => fin(false);
    setTimeout(() => fin(false), espera);
  });
}

// Vigila el puente: cada «cada» ms, si la página no tiene fuente (libre() devuelve true) y el puente
// responde, llama a conectar(). Así alcanza con abrir el programa: la página se conecta sola, y se
// vuelve a conectar si el puente se cierra y se abre de nuevo. Devuelve una función para detenerlo.
export function vigilarPuente({ libre, conectar, cada = 2500 }) {
  let ocupado = false;
  const tic = async () => {
    if (ocupado || document.hidden || !libre()) return;
    ocupado = true;
    try { if (await hayPuente() && libre()) await conectar(); } catch (e) { /* se reintenta */ }
    ocupado = false;
  };
  const id = setInterval(tic, cada);
  tic();
  return () => clearInterval(id);
}

// Chrome puede bloquear que una página de internet hable con programas de esta computadora («acceso a la
// red local»). Devuelve 'granted', 'denied', 'prompt' o 'desconocido'. Abriendo la página desde el conector
// (http://127.0.0.1) no hace falta ningún permiso.
export async function permisoRedLocal() {
  if (['127.0.0.1', 'localhost', ''].includes(location.hostname)) return 'granted';
  if (!navigator.permissions) return 'desconocido';
  for (const name of ['loopback-network', 'local-network-access', 'local-network']) {
    try { const r = await navigator.permissions.query({ name }); return r.state; } catch (e) { /* ese nombre no existe en este navegador */ }
  }
  return 'desconocido';
}
