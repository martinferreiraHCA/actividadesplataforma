@echo off
chcp 65001 >nul
title Kinect - puente local
setlocal
cd /d "%~dp0"
set "PAGINA=https://martinferreirahca.github.io/actividadesplataforma/escaneo3d.html"
set "PUENTE=https://martinferreirahca.github.io/actividadesplataforma/kinect-puente.py"
echo.
echo  === Conectar el Kinect a la pagina ===
echo.

rem --- 1. Python ---
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY ( where python >nul 2>nul && set "PY=python" )
if not defined PY (
  echo  No encuentro Python. Intento instalarlo con winget...
  winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
  where py >nul 2>nul && set "PY=py -3"
)
if not defined PY (
  echo.
  echo  No pude instalar Python solo. Se abre la pagina de descarga:
  echo  instalalo tildando "Add python.exe to PATH" y volve a hacer doble clic aca.
  start "" "https://www.python.org/downloads/"
  pause
  exit /b 1
)

rem --- 2. El puente (se descarga si no esta al lado de este archivo) ---
if not exist "kinect-puente.py" (
  echo  Descargando el puente...
  curl -L -s -o "kinect-puente.py" "%PUENTE%"
  if not exist "kinect-puente.py" powershell -NoProfile -Command "Invoke-WebRequest -Uri '%PUENTE%' -OutFile 'kinect-puente.py'"
)
if not exist "kinect-puente.py" (
  echo  No pude descargar kinect-puente.py. Bajalo de la pagina y guardalo en esta misma carpeta.
  pause
  exit /b 1
)

rem --- 3. Arrancar (instala solo las librerias que falten y abre la pagina) ---
echo  Enchufa el Kinect con su fuente de 12 V. Deja esta ventana abierta mientras escaneas.
echo.
%PY% "kinect-puente.py" --abrir "%PAGINA%" %*
echo.
echo  El puente se cerro. Si fue un error, lee el mensaje de arriba.
pause
