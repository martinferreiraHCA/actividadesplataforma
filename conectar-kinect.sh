#!/bin/sh
# Conectar el Kinect a la página: instala lo que falte y arranca el puente local.
cd "$(dirname "$0")" || exit 1
PAGINA="https://martinferreirahca.github.io/actividadesplataforma/escaneo3d.html"
PUENTE="https://martinferreirahca.github.io/actividadesplataforma/kinect-puente.py"
PY=$(command -v python3 || command -v python)
if [ -z "$PY" ]; then
  echo "No encuentro Python 3. Instalalo (Linux: sudo apt install python3 python3-pip · macOS: brew install python) y volvé a correr esto."
  exit 1
fi
# siempre la última versión del puente (si no hay internet, queda la que había)
(curl -L -s -f -o kinect-puente.py.nuevo "$PUENTE" || wget -q -O kinect-puente.py.nuevo "$PUENTE") 2>/dev/null
[ -s kinect-puente.py.nuevo ] && mv -f kinect-puente.py.nuevo kinect-puente.py
rm -f kinect-puente.py.nuevo
[ -f kinect-puente.py ] || { echo "No pude descargar kinect-puente.py: bajalo de la página y guardalo en esta carpeta."; exit 1; }
# Linux: el módulo del kernel gspca_kinect toma la cámara; se descarga si está cargado
if [ "$(uname)" = "Linux" ] && lsmod 2>/dev/null | grep -q gspca_kinect; then
  echo "Descargando el módulo gspca_kinect (pide la contraseña)…"
  sudo modprobe -r gspca_kinect
fi
echo "Enchufá el Kinect con su fuente de 12 V. Dejá esta ventana abierta mientras escaneás."
exec "$PY" -u kinect-puente.py "$@"
