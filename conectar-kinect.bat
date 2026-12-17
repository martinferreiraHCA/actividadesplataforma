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

rem --- 3. Driver del Kinect (WinUSB): se instala solo la primera vez ---
set "DRV=https://martinferreirahca.github.io/actividadesplataforma/kinect-driver.ps1"
if not exist "kinect-driver.ps1" curl -L -s -o "kinect-driver.ps1" "%DRV%"
if exist "kinect-driver.ps1" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "kinect-driver.ps1"
  if errorlevel 4 (
    echo.
    echo  El driver no se pudo instalar solo. Plan B, una sola vez:
    echo   1. Se abre la pagina de Zadig: descargalo y abrilo.
    echo   2. Menu Options - List All Devices. Elegi "Xbox NUI Camera".
    echo   3. Elegi el driver WinUSB y apreta Replace Driver.
    echo  Despues volve a hacer doble clic en este archivo.
    start "" "https://zadig.akeo.ie/"
    pause
  )
)

rem --- 4. Arrancar (instala solo las librerias que falten y abre la pagina) ---
echo  Enchufa el Kinect con su fuente de 12 V. Deja esta ventana abierta mientras escaneas.
echo.
%PY% "kinect-puente.py" --abrir "%PAGINA%" %*
echo.
echo  El puente se cerro. Si fue un error, lee el mensaje de arriba.
pause
