# Instala el driver WinUSB para la camara del Kinect v1 (lo mismo que hace Zadig), sin pasos manuales.
# Lo llama conectar-kinect.bat. Con -Verificar solo informa: 0 = listo, 2 = falta el driver, 3 = no hay Kinect.
param([switch]$Verificar)
$ErrorActionPreference = 'Stop'
$ids = @('USB\VID_045E&PID_02AE', 'USB\VID_045E&PID_02BF')

function Camara {
  Get-PnpDevice -PresentOnly -ErrorAction SilentlyContinue | Where-Object { $i = $_.InstanceId; ($ids | Where-Object { $i -like "$_*" }) -and $i -notlike '*&MI_*' } | Select-Object -First 1
}
function TieneWinUsb($d) {
  try { ((Get-PnpDeviceProperty -InstanceId $d.InstanceId -KeyName 'DEVPKEY_Device_Service' -ErrorAction Stop).Data) -match '^(WinUSB|libusbK|libusb0)$' } catch { $false }
}

$cam = Camara
if (-not $cam) { Write-Host ' No veo la camara del Kinect: enchufalo con su fuente de 12 V.'; exit 3 }
if (TieneWinUsb $cam) { Write-Host ' Driver del Kinect: listo.'; exit 0 }
if ($Verificar) { exit 2 }

$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $admin) {
  Write-Host ' Hay que instalar el driver del Kinect: Windows va a pedir permiso de administrador (una sola vez).'
  $p = Start-Process powershell -Verb RunAs -Wait -PassThru -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSCommandPath`"")
  exit $p.ExitCode
}

try {
  $dir = Join-Path $env:TEMP 'kinect-winusb'
  Remove-Item $dir -Recurse -Force -ErrorAction SilentlyContinue
  New-Item -ItemType Directory -Path $dir | Out-Null
  $inf = @"
[Version]
Signature   = "`$Windows NT`$"
Class       = USBDevice
ClassGuid   = {88BAE032-5A81-49f0-BC3D-A4FF138216D6}
Provider    = %Proveedor%
CatalogFile = kinect-winusb.cat
DriverVer   = 01/01/2024,1.0.0.0

[Manufacturer]
%Proveedor% = Kinect,NTamd64,NTx86,NTarm64

[Kinect.NTamd64]
%Nombre% = USB_Install, USB\VID_045E&PID_02AE
%Nombre% = USB_Install, USB\VID_045E&PID_02BF
[Kinect.NTx86]
%Nombre% = USB_Install, USB\VID_045E&PID_02AE
%Nombre% = USB_Install, USB\VID_045E&PID_02BF
[Kinect.NTarm64]
%Nombre% = USB_Install, USB\VID_045E&PID_02AE
%Nombre% = USB_Install, USB\VID_045E&PID_02BF

[USB_Install]
Include = winusb.inf
Needs   = WINUSB.NT

[USB_Install.Services]
Include = winusb.inf
Needs   = WINUSB.NT.Services

[USB_Install.HW]
AddReg = Interfaz

[Interfaz]
HKR,,DeviceInterfaceGUIDs,0x10000,"{7C0D2A1E-3B5F-4E8A-9D61-2F4B8A6C1E35}"

[Strings]
Proveedor = "Generador de Actividades"
Nombre    = "Kinect - camara de profundidad (WinUSB)"
"@
  Set-Content -Path (Join-Path $dir 'kinect-winusb.inf') -Value $inf -Encoding ASCII
  # catalogo firmado con un certificado propio de esta computadora (asi trabaja Zadig)
  New-FileCatalog -Path $dir -CatalogFilePath (Join-Path $dir 'kinect-winusb.cat') -CatalogVersion 2.0 | Out-Null
  $cert = New-SelfSignedCertificate -Type CodeSigningCert -Subject 'CN=Kinect WinUSB (local)' -CertStoreLocation 'Cert:\LocalMachine\My' -NotAfter (Get-Date).AddYears(10)
  foreach ($almacen in 'Root', 'TrustedPublisher') {
    $s = New-Object System.Security.Cryptography.X509Certificates.X509Store($almacen, 'LocalMachine'); $s.Open('ReadWrite'); $s.Add($cert); $s.Close()
  }
  Set-AuthenticodeSignature -FilePath (Join-Path $dir 'kinect-winusb.cat') -Certificate $cert | Out-Null
  & pnputil /add-driver (Join-Path $dir 'kinect-winusb.inf') /install
  Start-Sleep -Seconds 3
  $cam = Camara
  if ($cam -and (TieneWinUsb $cam)) { Write-Host ' Driver del Kinect instalado.'; exit 0 }
  # el Kinect puede tener otro driver preferido (SDK de Microsoft): forzar el nuestro sobre el dispositivo
  if ($cam) { & pnputil /remove-device $cam.InstanceId | Out-Null; & pnputil /scan-devices | Out-Null; Start-Sleep -Seconds 4 }
  $cam = Camara
  if ($cam -and (TieneWinUsb $cam)) { Write-Host ' Driver del Kinect instalado.'; exit 0 }
  throw 'Windows no tomo el driver'
} catch {
  Write-Host (' No pude instalar el driver solo: ' + $_.Exception.Message)
  exit 4
}
