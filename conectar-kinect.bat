@echo off
setlocal EnableExtensions
title Kinect - conector
cd /d "%~dp0"
set "BASE=https://martinferreirahca.github.io/actividadesplataforma"
set "LOG=%~dp0kinect-conector.log"
echo ==== conector %date% %time% ==== > "%LOG%"
echo.
echo  === Conectar el Kinect a la pagina ===
echo  (si algo falla, el detalle queda en kinect-conector.log, en esta carpeta)
echo.

rem --- 1. Python (se descarta el falso "python" de la Tienda de Windows) ---
set "PY="
call :probar "py -3"
call :probar "python"
call :probar "python3"
for %%V in (313 312 311 310 39 38) do call :probar_ruta "%LocalAppData%\Programs\Python\Python%%V\python.exe"
for %%V in (313 312 311 310) do call :probar_ruta "%ProgramFiles%\Python%%V\python.exe"
if not defined PY call :instalar_python
if not defined PY (
  echo  No pude conseguir Python. Se abre la pagina de descarga: instalalo
  echo  tildando "Add python.exe to PATH" y volve a hacer doble clic aca.
  echo sin python >> "%LOG%"
  start "" "https://www.python.org/downloads/"
  pause
  exit /b 1
)
echo  Python: listo.
echo python: %PY% >> "%LOG%"

rem --- 2. Ultima version del puente y del instalador del driver (siempre se actualizan) ---
call :bajar kinect-puente.py
call :bajar kinect-driver.ps1
if not exist "kinect-puente.py" (
  echo  No pude descargar el puente. Revisa la conexion a internet y volve a intentar.
  pause
  exit /b 1
)

rem --- 3. Driver del Kinect (WinUSB): se instala solo la primera vez ---
if exist "kinect-driver.ps1" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "kinect-driver.ps1"
  if errorlevel 4 call :plan_zadig
)

rem --- 4. Arrancar: instala lo que falte, abre la pagina y busca el Kinect ---
echo  Deja esta ventana abierta mientras escaneas. La pagina se abre sola.
echo.
%PY% -u "kinect-puente.py" %*
echo.
echo  El conector se cerro. Si fue un error, mandame el archivo kinect-conector.log
pause
exit /b 0

:probar
if defined PY exit /b 0
%~1 -c "import sys;sys.exit(0 if sys.version_info[:2]>=(3,8) else 1)" >nul 2>nul
if not errorlevel 1 set "PY=%~1"
exit /b 0

:probar_ruta
if defined PY exit /b 0
if not exist "%~1" exit /b 0
"%~1" -c "import sys;sys.exit(0 if sys.version_info[:2]>=(3,8) else 1)" >nul 2>nul
if not errorlevel 1 set PY="%~1"
exit /b 0

:instalar_python
echo  No encuentro Python: lo descargo e instalo (1 o 2 minutos, una sola vez)...
set "INST=%TEMP%\python-kinect-setup.exe"
curl -L -s -o "%INST%" "https://www.python.org/ftp/python/3.12.10/python-3.12.10-amd64.exe" 2>> "%LOG%"
if not exist "%INST%" powershell -NoProfile -Command "Invoke-WebRequest -UseBasicParsing -Uri 'https://www.python.org/ftp/python/3.12.10/python-3.12.10-amd64.exe' -OutFile '%INST%'" 2>> "%LOG%"
if exist "%INST%" "%INST%" /quiet InstallAllUsers=0 PrependPath=1 Include_launcher=1 Include_test=0
call :probar_ruta "%LocalAppData%\Programs\Python\Python312\python.exe"
call :probar "py -3"
exit /b 0

:bajar
curl -L -s -f -o "%~1.nuevo" "%BASE%/%~1" 2>> "%LOG%"
if not exist "%~1.nuevo" powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing -Uri '%BASE%/%~1' -OutFile '%~1.nuevo' } catch {}" 2>> "%LOG%"
for %%F in ("%~1.nuevo") do if exist "%%~F" if %%~zF GTR 500 move /y "%%~F" "%~1" >nul
if exist "%~1.nuevo" del "%~1.nuevo" >nul 2>nul
if exist "%~1" (echo descarga %~1: ok >> "%LOG%") else (echo descarga %~1: FALLO >> "%LOG%")
exit /b 0

:plan_zadig
echo.
echo  El driver no se pudo instalar solo. Plan B (una sola vez): se descarga y abre Zadig.
echo   1. Menu Options, tilda "List All Devices".
echo   2. En la lista elegi "Xbox NUI Camera".
echo   3. A la derecha de la flecha elegi "WinUSB" y apreta "Replace Driver".
echo  Cuando termine, cerra Zadig y apreta una tecla aca.
echo driver: plan zadig >> "%LOG%"
curl -L -s -o "%TEMP%\zadig.exe" "https://github.com/pbatard/libwdi/releases/download/v1.5.1/zadig-2.9.exe" 2>> "%LOG%"
if exist "%TEMP%\zadig.exe" (start "" "%TEMP%\zadig.exe") else (start "" "https://zadig.akeo.ie/")
pause
exit /b 0
