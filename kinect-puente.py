#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Puente local para el Kinect v1 (Xbox 360) → página «Escaneo 3D con Kinect».

Lee la cámara de profundidad del Kinect con libusb (con el mismo driver WinUSB que
instala Zadig en Windows; en Linux y macOS no hace falta driver) y le manda los cuadros
a la página del navegador por un WebSocket en localhost. Sirve cuando el navegador no
puede hacer las transferencias isócronas por su cuenta (Chrome en Windows).

Lo más fácil: doble clic en «conectar-kinect.bat» (Windows) o «conectar-kinect.sh» (Linux/macOS),
que instala lo que falte y arranca este programa.

A mano:
    python kinect-puente.py
    (necesita Python 3.8 o más nuevo; las librerías libusb y websockets se instalan solas la
     primera vez). Dejá la ventana abierta: la página detecta el puente y se conecta sola. El
     Kinect se puede enchufar antes o después: el puente lo busca, y si se desenchufa lo reconecta.
Opciones:
    --puerto 9876   puerto del WebSocket (el de la página)
    --fps 15        cuadros por segundo que se mandan al navegador
    --demo          sin Kinect: manda un cuadro sintético, para probar la conexión
    --detalle       muestra estadísticas del flujo USB cada segundo
    --abrir URL     abre esa página en el navegador al arrancar

Protocolo con la página: al conectarse y cada vez que cambia se manda un texto JSON con el estado
(estado: «buscando» o «transmitiendo», mensaje, modelo); después,
cada cuadro es un mensaje binario de 422400 bytes (640×480 píxeles de 11 bits
empaquetados, tal como salen del sensor). La página los desempaqueta.
"""

import argparse
import asyncio
import ctypes
import json
import math
import struct
import sys
import threading
import time
import os

VERSION = "3"
SITIO = "https://martinferreirahca.github.io/actividadesplataforma/"
AQUI = os.path.dirname(os.path.abspath(__file__))


class _Registro:
    """Copia todo lo que se imprime a kinect-conector.log, para poder pedir ayuda."""
    def __init__(self, flujo):
        self.flujo = flujo
        try:
            self.archivo = open(os.path.join(AQUI, "kinect-conector.log"), "a", encoding="utf-8")
        except Exception:
            self.archivo = None
    def write(self, t):
        try:
            self.flujo.write(t)
        except Exception:
            pass
        if self.archivo:
            try:
                self.archivo.write(t); self.archivo.flush()
            except Exception:
                pass
    def flush(self):
        try:
            self.flujo.flush()
        except Exception:
            pass


ANCHO, ALTO = 640, 480
BYTES_CUADRO = ANCHO * ALTO * 11 // 8  # 422400
VENDOR = 0x045E
MODELOS = {0x02AE: "Kinect para Xbox 360 (modelo 1414)", 0x02BF: "Kinect para Xbox 360 (1473) / Kinect for Windows v1"}
EP_PROFUNDIDAD = 0x82
TAM_PAQUETE = 1920
PAQUETES_POR_TRANSFERENCIA = 16
TRANSFERENCIAS = 16


class ErrorKinect(Exception):
    pass


# ------------------------------------------------------------
# El Kinect por libusb
# ------------------------------------------------------------

class Kinect:
    def __init__(self, detalle=False):
        import libusb as usb  # pip install libusb
        self.usb = usb
        self.detalle = detalle
        self.ctx = ctypes.POINTER(usb.context)()
        if usb.init(ctypes.byref(self.ctx)) != 0:
            raise ErrorKinect("no se pudo iniciar libusb")
        self.h = None
        self.tag = 1
        self.corriendo = False
        self.crudo = bytearray(BYTES_CUADRO)
        self.pos = 0
        self.en_curso = False
        self.seq = 0
        self.cuadro_listo = None       # bytes del último cuadro completo
        self.n_cuadro = 0
        self.stats = {"cuadros": 0, "incompletos": 0, "perdidos": 0, "paquetes": 0, "errores": 0}
        self._transfers = []
        self._buffers = []
        self._cb = None
        self._hilo = None
        self.modelo = None

    # --- apertura ---
    def abrir(self):
        usb = self.usb
        for pid, nombre in MODELOS.items():
            h = usb.open_device_with_vid_pid(self.ctx, VENDOR, pid)
            if h:
                self.h = h
                self.modelo = nombre
                break
        if not self.h:
            raise ErrorKinect("no encontré ningún Kinect. ¿Está enchufado con su fuente de 12 V? "
                              "En Windows tiene que tener el driver WinUSB (Zadig); en Linux, permisos udev y gspca_kinect descargado.")
        try:
            usb.set_auto_detach_kernel_driver(self.h, 1)
        except Exception:
            pass
        r = usb.claim_interface(self.h, 0)
        if r != 0:
            raise ErrorKinect("no pude reclamar la interfaz de la cámara (%s). ¿Otro programa usa el Kinect? "
                              "En Linux: sudo modprobe -r gspca_kinect" % self._err(r))
        usb.set_interface_alt_setting(self.h, 0, 0)
        try:
            usb.clear_halt(self.h, EP_PROFUNDIDAD)
        except Exception:
            pass
        print("Kinect abierto:", self.modelo)

    def _err(self, r):
        try:
            return self.usb.error_name(r).decode() if isinstance(self.usb.error_name(r), bytes) else str(self.usb.error_name(r))
        except Exception:
            return str(r)

    # --- comandos de control (protocolo de libfreenect) ---
    def _comando(self, cmd, palabras):
        usb = self.usb
        cuerpo = struct.pack("<HHHH", 0x4D47, len(palabras), cmd, self.tag) + b"".join(struct.pack("<H", w) for w in palabras)
        buf = (ctypes.c_ubyte * len(cuerpo)).from_buffer_copy(cuerpo)
        r = usb.control_transfer(self.h, 0x40, 0, 0, 0, buf, len(cuerpo), 1000)
        if r < 0:
            raise ErrorKinect("el Kinect rechazó un comando (%s). ¿Tiene la fuente de 12 V conectada?" % self._err(r))
        resp = (ctypes.c_ubyte * 0x200)()
        datos = None
        for _ in range(60):
            n = usb.control_transfer(self.h, 0xC0, 0, 0, 0, resp, 0x200, 1000)
            if n < 0:
                raise ErrorKinect("sin respuesta del Kinect (%s)" % self._err(n))
            if 0 < n != 0x200:
                datos = bytes(resp[:n])
                break
            time.sleep(0.002)
        if datos is None or len(datos) < 8:
            raise ErrorKinect("el Kinect no respondió al comando 0x%02x" % cmd)
        magic, largo, rcmd, rtag = struct.unpack("<HHHH", datos[:8])
        if magic != 0x4252 or rcmd != cmd or rtag != self.tag:
            raise ErrorKinect("respuesta inválida del Kinect")
        self.tag = (self.tag + 1) & 0xFFFF
        return [struct.unpack("<H", datos[i:i + 2])[0] for i in range(8, len(datos) - 1, 2)]

    def _registro(self, reg, valor):
        return self._comando(0x03, [reg, valor])

    # --- flujo de profundidad ---
    def iniciar(self):
        usb = self.usb
        self.corriendo = True
        self._cb = usb.transfer_cb_fn(self._callback)
        for _ in range(TRANSFERENCIAS):
            largo = PAQUETES_POR_TRANSFERENCIA * TAM_PAQUETE
            buf = (ctypes.c_ubyte * largo)()
            t = usb.alloc_transfer(PAQUETES_POR_TRANSFERENCIA)
            usb.fill_iso_transfer(t, self.h, EP_PROFUNDIDAD, buf, largo, PAQUETES_POR_TRANSFERENCIA, self._cb, None, 0)
            # largo de cada paquete (set_iso_packet_lengths del paquete de Python no llega al arreglo)
            descs = ctypes.cast(ctypes.addressof(t.contents.iso_packet_desc), ctypes.POINTER(usb.iso_packet_descriptor))
            for i in range(PAQUETES_POR_TRANSFERENCIA):
                descs[i].length = TAM_PAQUETE
            r = usb.submit_transfer(t)
            if r != 0:
                raise ErrorKinect("no pude encolar la lectura isócrona (%s). En Windows hace falta el driver WinUSB y Windows 8.1 o más nuevo." % self._err(r))
            self._transfers.append(t)
            self._buffers.append(buf)
        self._hilo = threading.Thread(target=self._bucle_eventos, daemon=True)
        self._hilo.start()
        time.sleep(0.05)
        self._registro(0x105, 0x00)  # sin ciclado del proyector
        self._registro(0x06, 0x00)   # reiniciar
        self._registro(0x12, 0x03)   # 11 bits empaquetados
        self._registro(0x13, 0x01)   # 640×480
        self._registro(0x14, 0x1E)   # 30 fps
        self._registro(0x16, 0x00)
        self._registro(0x06, 0x02)   # arrancar
        self._registro(0x17, 0x00)
        print("Flujo de profundidad arrancado.")

    def _bucle_eventos(self):
        usb = self.usb
        tv = usb.timeval(0, 100000)
        while self.corriendo:
            usb.handle_events_timeout_completed(self.ctx, ctypes.byref(tv), None)

    def _callback(self, transfer_p):
        usb = self.usb
        t = transfer_p.contents
        if not self.corriendo:
            return
        if t.status == usb.LIBUSB_TRANSFER_COMPLETED:
            descs = ctypes.cast(ctypes.addressof(t.iso_packet_desc), ctypes.POINTER(usb.iso_packet_descriptor))
            base = ctypes.cast(t.buffer, ctypes.POINTER(ctypes.c_ubyte))
            off = 0
            for i in range(t.num_iso_packets):
                d = descs[i]
                if d.status == usb.LIBUSB_TRANSFER_COMPLETED and d.actual_length >= 12:
                    self._paquete(ctypes.string_at(ctypes.addressof(base.contents) + off, d.actual_length))
                off += d.length
        else:
            self.stats["errores"] += 1
        if self.corriendo:
            usb.submit_transfer(transfer_p)

    def _paquete(self, p):
        self.stats["paquetes"] += 1
        if p[0] != 0x52 or p[1] != 0x42:  # 'R','B'
            return
        tipo = p[3] & 0x0F
        seq = p[5]
        datos = p[12:]
        if tipo == 1:
            self.pos = 0
            self.en_curso = True
            self.seq = seq
        elif not self.en_curso:
            return
        elif seq != self.seq:
            self.en_curso = False
            self.stats["perdidos"] += 1
            return
        if self.pos + len(datos) > BYTES_CUADRO:
            self.en_curso = False
            self.stats["incompletos"] += 1
            return
        self.crudo[self.pos:self.pos + len(datos)] = datos
        self.pos += len(datos)
        self.seq = (seq + 1) & 0xFF
        if tipo == 5:
            self.en_curso = False
            if self.pos == BYTES_CUADRO:
                self.cuadro_listo = bytes(self.crudo)
                self.n_cuadro += 1
                self.stats["cuadros"] += 1
            else:
                self.stats["incompletos"] += 1

    def cerrar(self):
        usb = self.usb
        self.corriendo = False
        try:
            if self.h:
                self._registro(0x06, 0x00)
        except Exception:
            pass
        for t in self._transfers:
            try:
                usb.cancel_transfer(t)
            except Exception:
                pass
        if self._hilo:
            self._hilo.join(timeout=1)
        if self.h:
            try:
                usb.release_interface(self.h, 0)
            except Exception:
                pass
            usb.close(self.h)
        usb.exit(self.ctx)


# ------------------------------------------------------------
# Fuente de demostración (sin Kinect)
# ------------------------------------------------------------

class Demo:
    """Manda un plano inclinado con una «pieza» encima, en el mismo formato del sensor."""
    modelo = "Cuadro de demostración del puente (sin Kinect)"
    stats = {"cuadros": 0, "incompletos": 0, "perdidos": 0, "paquetes": 0, "errores": 0}

    def __init__(self):
        self.n_cuadro = 0
        self.cuadro_listo = None
        self._base = self._armar()

    @staticmethod
    def _mm_a_crudo(mm):
        if mm <= 0:
            return 2047
        return max(0, min(2047, int(round((3.3309495161 - 1000.0 / mm) / 0.0030711016))))

    def _armar(self):
        valores = []
        for v in range(ALTO):
            for u in range(ANCHO):
                mm = 700 + (ALTO - v) * 1.2  # mesa inclinada
                if abs(u - 320) < 60 and abs(v - 300) < 50:
                    mm = 780 - (50 - abs(v - 300)) * 0.5  # una caja en el medio
                valores.append(self._mm_a_crudo(mm))
        # empaquetar a 11 bits, big-endian
        salida = bytearray()
        acum, bits = 0, 0
        for x in valores:
            acum = (acum << 11) | x
            bits += 11
            while bits >= 8:
                bits -= 8
                salida.append((acum >> bits) & 0xFF)
            acum &= (1 << bits) - 1
        return bytes(salida)

    def abrir(self):
        print("Modo demostración: sin Kinect.")

    def iniciar(self):
        pass

    def tic(self):
        self.cuadro_listo = self._base
        self.n_cuadro += 1
        self.stats["cuadros"] += 1

    def cerrar(self):
        pass


# ------------------------------------------------------------
# Servidor WebSocket
# ------------------------------------------------------------

class Gestor:
    """Mantiene el Kinect abierto solo: lo busca hasta que aparece, y si se desenchufa o el flujo se
    corta lo vuelve a abrir. La página se entera por los mensajes de estado."""

    def __init__(self, demo=False, detalle=False):
        self.demo = demo
        self.detalle = detalle
        self.fuente = None
        self.estado = "buscando"
        self.mensaje = "Buscando el Kinect…"
        self.version = 0          # cambia cada vez que cambia el estado (para avisar a la página)
        self.vivo = True
        self._hilo = threading.Thread(target=self._bucle, daemon=True)

    def iniciar(self):
        self._hilo.start()

    def _poner(self, estado, mensaje):
        if estado != self.estado or mensaje != self.mensaje:
            self.estado, self.mensaje = estado, mensaje
            self.version += 1
            print("[%s] %s" % (estado, mensaje))

    def _abrir(self):
        if self.demo:
            f = Demo()
            f.abrir()
            f.iniciar()
            return f
        f = Kinect(detalle=self.detalle)
        try:
            f.abrir()
            f.iniciar()
        except Exception:
            try:
                f.cerrar()
            except Exception:
                pass
            raise
        return f

    def _bucle(self):
        ultimo_n, t_ultimo = -1, time.time()
        while self.vivo:
            if self.fuente is None:
                try:
                    f = self._abrir()
                    self.fuente = f
                    ultimo_n, t_ultimo = -1, time.time()
                    self._poner("transmitiendo", "Kinect conectado: %s" % (f.modelo or "Kinect"))
                except ErrorKinect as e:
                    self._poner("buscando", str(e))
                    time.sleep(2)
                except Exception as e:  # libusb sin driver, permisos, etc.
                    self._poner("buscando", "no pude abrir el Kinect (%s)" % e)
                    time.sleep(2)
                continue
            # vigilancia: si dejan de llegar cuadros, se reabre
            f = self.fuente
            if f.n_cuadro != ultimo_n:
                ultimo_n, t_ultimo = f.n_cuadro, time.time()
            elif not self.demo and time.time() - t_ultimo > 5:
                self._poner("buscando", "se cortó el flujo del Kinect (¿se desenchufó?): reconectando…")
                self.fuente = None
                try:
                    f.cerrar()
                except Exception:
                    pass
                time.sleep(1)
                continue
            time.sleep(0.5)

    def cerrar(self):
        self.vivo = False
        f, self.fuente = self.fuente, None
        if f:
            try:
                f.cerrar()
            except Exception:
                pass


async def servir(gestor, puerto, fps, detalle):
    import websockets  # pip install websockets
    clientes = set()

    def estado_json():
        f = gestor.fuente
        return json.dumps({"tipo": "estado", "estado": gestor.estado, "mensaje": gestor.mensaje,
                           "modelo": f.modelo if f else None, "ancho": ANCHO, "alto": ALTO, "formato": "11bits"})

    async def cliente(ws):
        clientes.add(ws)
        try:
            await ws.send(estado_json())
            async for _ in ws:
                pass
        except Exception:
            pass
        finally:
            clientes.discard(ws)

    async def a_todos(datos):
        for ws in list(clientes):
            try:
                await ws.send(datos)
            except Exception:
                clientes.discard(ws)

    async def emitir():
        ultimo, version = -1, -1
        periodo = 1.0 / max(1, fps)
        t_stats = time.time()
        while True:
            if gestor.version != version:
                version = gestor.version
                ultimo = -1
                await a_todos(estado_json())
            f = gestor.fuente
            if f is not None:
                if isinstance(f, Demo):
                    f.tic()
                if f.cuadro_listo is not None and f.n_cuadro != ultimo and clientes:
                    ultimo = f.n_cuadro
                    await a_todos(f.cuadro_listo)
                if detalle and time.time() - t_stats > 1:
                    t_stats = time.time()
                    print("estado:", f.stats, "clientes:", len(clientes))
            await asyncio.sleep(periodo)

    async with websockets.serve(cliente, "127.0.0.1", puerto, max_size=None):
        print("Puente listo en ws://127.0.0.1:%d. Dejá esta ventana abierta: la página se conecta sola. Ctrl+C para cerrar." % puerto)
        await emitir()


def asegurar_librerias(demo):
    """Instala solo lo que falte (libusb y websockets) con pip."""
    import importlib
    import subprocess
    faltan = []
    for nombre in (["websockets"] if demo else ["libusb", "websockets"]):
        try:
            importlib.import_module(nombre)
        except ImportError:
            faltan.append(nombre)
    if not faltan:
        return
    print("Instalando lo que falta (una sola vez): %s…" % ", ".join(faltan))
    for extra in ([], ["--user"], ["--user", "--break-system-packages"]):
        r = subprocess.call([sys.executable, "-m", "pip", "install", "--quiet", "--disable-pip-version-check"] + extra + faltan)
        if r == 0:
            importlib.invalidate_caches()
            return
    print("No pude instalar %s. Probá a mano:  pip install %s" % (", ".join(faltan), " ".join(faltan)))
    sys.exit(1)


def servir_pagina(puerto_web):
    """Sirve la página desde esta computadora (http://127.0.0.1:puerto): así el navegador no bloquea la
    conexión con el puente. Los archivos se toman de esta carpeta si están, y si no del sitio publicado
    (con copia local para poder trabajar sin internet)."""
    import http.server
    import mimetypes
    import urllib.request
    cache = os.path.join(AQUI, "kinect-pagina")
    tipos = {".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html; charset=utf-8",
             ".json": "application/json", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".py": "text/plain; charset=utf-8"}

    class Manejador(http.server.BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def do_GET(self):
            ruta = self.path.split("?")[0].split("#")[0].lstrip("/") or "escaneo3d.html"
            partes = [x for x in ruta.split("/") if x not in ("", ".", "..")]
            ruta = "/".join(partes)
            datos = None
            local = os.path.join(AQUI, *partes)
            en_cache = os.path.join(cache, *partes)
            if os.path.isfile(local) and os.path.isfile(os.path.join(AQUI, "escaneo3d.html")):
                datos = open(local, "rb").read()   # carpeta con el sitio completo (copia del repositorio)
            else:
                try:
                    with urllib.request.urlopen(SITIO + ruta, timeout=8) as r:
                        datos = r.read()
                    os.makedirs(os.path.dirname(en_cache), exist_ok=True)
                    with open(en_cache, "wb") as f:
                        f.write(datos)
                except Exception:
                    if os.path.isfile(en_cache):
                        datos = open(en_cache, "rb").read()
            if datos is None:
                self.send_response(404); self.end_headers(); return
            ext = os.path.splitext(ruta)[1].lower()
            self.send_response(200)
            self.send_header("Content-Type", tipos.get(ext) or mimetypes.guess_type(ruta)[0] or "application/octet-stream")
            self.send_header("Content-Length", str(len(datos)))
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            try:
                self.wfile.write(datos)
            except Exception:
                pass

    try:
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", puerto_web), Manejador)
    except OSError:
        return False
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return True


def main():
    sys.stdout = _Registro(sys.stdout)
    sys.stderr = _Registro(sys.stderr)
    ap = argparse.ArgumentParser(description="Puente local Kinect v1 → navegador")
    ap.add_argument("--puerto", type=int, default=9876)
    ap.add_argument("--puerto-web", type=int, default=9875)
    ap.add_argument("--fps", type=int, default=15)
    ap.add_argument("--demo", action="store_true")
    ap.add_argument("--detalle", action="store_true")
    ap.add_argument("--abrir", metavar="URL", help="abre esa página en vez de la copia local")
    ap.add_argument("--sin-pagina", action="store_true", help="no abre el navegador")
    a, sobrantes = ap.parse_known_args()   # opciones desconocidas (de un lanzador más nuevo o más viejo) no frenan
    print("=== Puente del Kinect, versión %s · Python %s · %s ===" % (VERSION, sys.version.split()[0], sys.platform))
    if sobrantes:
        print("(opciones ignoradas: %s)" % " ".join(sobrantes))
    asegurar_librerias(a.demo)
    gestor = Gestor(demo=a.demo, detalle=a.detalle)
    gestor.iniciar()
    if not a.sin_pagina:
        url = a.abrir
        if not url or "github.io" in url:
            url = "http://127.0.0.1:%d/escaneo3d.html" % a.puerto_web if servir_pagina(a.puerto_web) else (a.abrir or SITIO + "escaneo3d.html")
        print("Abriendo la página: %s" % url)
        try:
            import webbrowser
            webbrowser.open(url)
        except Exception:
            print("No pude abrir el navegador: abrí esa dirección a mano en Chrome o Edge.")
    try:
        asyncio.run(servir(gestor, a.puerto, a.fps, a.detalle))
    except KeyboardInterrupt:
        pass
    except OSError as e:
        print("ERROR: no pude abrir el puerto %d (%s). Ya hay otro conector abierto: usá esa ventana, o cerrala y volvé a abrir este." % (a.puerto, e))
        sys.exit(3)
    except Exception as e:
        import traceback
        print("ERROR inesperado: %s" % e)
        traceback.print_exc()
        sys.exit(4)
    finally:
        gestor.cerrar()
        print("Puente cerrado.")


if __name__ == "__main__":
    main()
