# Generador de Actividades Educativas — HCA

Aplicación web estática que permite a docentes crear cuestionarios y actividades, y descargar los archivos listos para importar en **Schoology**, **Moodle** y **Google Classroom**.

Funciona 100% en el navegador, sin backend, sin instalación.

## ¿Cómo se usa?

### Los 3 pasos

1. **Elegí el tipo de actividad** en la landing page.
2. **Generá un prompt** con los parámetros de tu evaluación (tema, nivel, cantidad, tipos de pregunta). Copiá ese prompt y pegalo en ChatGPT, Claude, Gemini o la IA que uses.
3. **Pegá la respuesta de la IA** en el editor, revisá las preguntas, sumá imágenes si querés, y **descargá** el archivo en el formato que necesites.

### Formatos de descarga

| Formato | Destino | Extensión |
|---------|---------|-----------|
| Common Cartridge + QTI 1.2 | Schoology, Moodle | `.imscc` |
| GIFT | Moodle | `.gift.txt` |
| Moodle XML | Moodle | `.xml` |
| Apps Script | Google Classroom (via Google Forms) | `.gs` |
| JSON | Borrador para reeditar | `.json` |

## Formato estándar de preguntas

El formato que usa la app como intermediario entre la IA y el generador:

```markdown
# Cuestionario: Título
# Nivel: 9° EBI

## P1 :: opcion_multiple :: 1pt
¿Texto de la pregunta?
- [ ] Opción incorrecta
- [x] Opción correcta
- [ ] Otra incorrecta
- [ ] Otra incorrecta
> Retro: Retroalimentación opcional.

## P2 :: verdadero_falso :: 1pt
Afirmación.
**Respuesta:** Verdadero
> Retro: Explicación.

## P3 :: respuesta_corta :: 1pt
¿Pregunta?
**Respuestas aceptadas:** Respuesta 1 | Respuesta 2

## P4 :: numerica :: 1pt
¿Problema numérico?
**Respuesta:** 42 ± 0.5

## P5 :: emparejamiento :: 2pt
Asociá:
- Elemento A = Par A
- Elemento B = Par B

## P6 :: ensayo
Pregunta abierta.
```

### Tipos soportados

- `opcion_multiple` — una o varias correctas
- `verdadero_falso`
- `respuesta_corta`
- `numerica` (con tolerancia)
- `emparejamiento`
- `ensayo` (corrección manual)

## Cómo importar

### Schoology
1. Entrá a tu curso → **Add Materials** → **Import from File**.
2. Subí el archivo `.imscc`.
3. Las preguntas aparecen como un Assessment listo para asignar.

### Moodle
**Opción A (Common Cartridge):**
1. Administración del curso → **Restaurar** → subí el `.imscc`.

**Opción B (Moodle XML — recomendado):**
1. Banco de preguntas → **Importar** → formato **Moodle XML** → subí el `.xml`.

**Opción C (GIFT):**
1. Banco de preguntas → **Importar** → formato **GIFT** → subí el `.gift.txt`.

### Google Classroom
1. Descargá el archivo `.gs` (Apps Script).
2. Andá a [script.google.com](https://script.google.com), creá un proyecto nuevo.
3. Pegá el script, ejecutá la función `crearQuiz`.
4. El Google Form aparece en tu Drive — adjuntalo a tu clase.

## Diseño → Protocolos de práctico

`protocolos.html` arma el documento completo de una práctica de laboratorio y lo deja listo para
imprimir: **fundamento teórico, objetivos, materiales, sustancias y reactivos, normas de seguridad,
montaje experimental, procedimiento paso a paso, tablas de datos en blanco, cálculos, preguntas de
análisis, conclusiones y notas para el docente**. Cubre física y química de **7° a 3° de EMS**.

- **Dos versiones** del mismo protocolo: la del **estudiante** (espacios en blanco, cabezal para el
  equipo y los instrumentos sin el número de la lectura) y la del **docente** (todo a la vista, más
  cómo se lee cada instrumento).
- **Fórmulas en LaTeX** en el fundamento, el montaje, las preguntas y los cálculos: lo que va entre
  signos de peso se dibuja como matemática de verdad.
- **La escena de cada paso**: se marca qué instrumentos y qué frascos entran en juego y se dibujan
  al lado del paso, para que se vea cómo queda la mesada en ese momento.
- **Sustancias y reactivos** con su etiqueta —nombre, fórmula, concentración, cantidad— y el
  pictograma de peligro.
- **Notas para el docente** que salen sólo en su versión: qué preparar antes, en qué se traban los
  estudiantes, cómo adaptar la práctica si falta material, tiempos y qué mirar al corregir.
- **Nueve prácticos de ejemplo** completos: separación de mezclas (7°), evidencias de reacción
  química (9°), densidad de sólidos, ley de Hooke, ley de Ohm, calor específico, péndulo simple,
  velocidad de reacción (2° EMS) y titulación ácido-base.
- Se puede arrancar de una plantilla, del **prompt para IA** que arma la página, de **texto plano** o
  de un **.json** guardado. Salidas: PDF, JSON y texto.

### Fórmulas

Se escriben en LaTeX y las dibuja [KaTeX](https://katex.org) (MIT), vendorizado con sus fuentes
embebidas en base64 dentro de `katex.min.css`: la página no descarga nada y las fórmulas salen
igual en pantalla, al imprimir y en el PDF.

```markdown
Se calcula como $d = \frac{m}{V}$, donde…      ← en el medio del renglón

$$T = 2\pi\sqrt{\frac{L}{g}}$$                 ← centrada, en su propio bloque
```

El editor trae una barra con los símbolos que más se usan (fracción, raíz, Δ, π, ρ, Ω, vectores,
notación científica…) y ocho fórmulas de ejemplo listas para insertar. Si el LaTeX está mal escrito
se ve el código en rojo, no un hueco en blanco.

### Formato de texto de un protocolo

```markdown
# Protocolo: Determinación de la densidad de sólidos irregulares
# Asignatura: Física
# Nivel: 3° de Ciclo Básico
# Duración: 90 minutos

## Fundamento
La densidad es una propiedad característica de cada material…

## Objetivos
- Determinar experimentalmente la densidad de tres sólidos irregulares.

## Materiales
- 1 probeta de 100 mL
- 3 cuerpos sólidos irregulares :: que entren por la boca de la probeta

## Instrumentos
- probeta :: max=100, division=1, unidad=mL, lectura=64 :: para medir el volumen
- balanzaDigital :: max=500, division=0.1, unidad=g, lectura=126.4 :: para la masa

## Sustancias
- frasco :: nombre=Agua destilada, formula=H2O, cantidad=500 mL, color=#cfe6f5

## Seguridad
- Secá enseguida el agua que se derrame en la mesada.

## Montaje
Sobre la mesada, de izquierda a derecha: la balanza, la probeta y el vaso con agua…

## Procedimiento
1. Medir la masa :: Apoyá el cuerpo en el plato y esperá a que se estabilice. :: escena: i2
2. Cargar la probeta :: Llenala hasta 50 mL. :: escena: i1 s1 :: nota: apoyada, nunca en la mano.

## Tablas
### Masa y volumen de cada cuerpo
| Cuerpo | m (g) ± 0,1 | V (mL) ± 0,5 |
filas: 3

## Cálculos
- Densidad :: $d = \dfrac{m}{V}$ :: g/mL :: Dividí la masa entre el volumen.

## Preguntas
- ¿Los tres cuerpos tienen la misma densidad?

## Conclusiones
líneas: 8
Guía: ¿Qué medida aportó más incertidumbre al resultado?

## Notas para el docente
- Sólo salen en la versión del docente, nunca en la hoja del estudiante.
- Tiempos, qué preparar antes, en qué se traban y qué mirar al corregir.
```

Secciones reconocidas: `Fundamento`, `Objetivos`, `Materiales`, `Instrumentos`, `Sustancias`,
`Seguridad`, `Montaje`, `Procedimiento`, `Tablas`, `Cálculos`, `Preguntas`, `Conclusiones` y
`Notas para el docente` (con sus sinónimos habituales, con o sin tildes).

La **referencia completa del formato** —cada sección con su sintaxis exacta, todos los
identificadores de instrumento y todos sus parámetros— está dentro de la propia página: botón
«📖 Referencia del formato», que además se copia al portapapeles para pegarla en una IA. En el
código vive en `REFERENCIA_FORMATO`, dentro de `protocolos-texto.js`, y es la misma que se
incrusta en el prompt.

Dos detalles del formato que conviene tener presentes:

- Los parámetros de un instrumento se separan con comas, pero **un valor puede tener comas
  adentro**: el trozo que no trae `=` se pega al valor anterior. Por eso
  `concentracion=0,1 mol/L` y `rotulos=agua, HCl, control` funcionan.
- En el procedimiento, `escena: i1 s2` dice qué se dibuja al lado del paso: `i1` es el primer
  instrumento de la lista y `s2` la segunda sustancia.

## Diseño → Banco de instrumentos

`instrumentos.html` dibuja **33 instrumentos científicos en SVG**, parametrizables en alcance,
menor división, numeración, unidad, lectura y tamaño:

| Magnitud | Instrumentos |
|----------|--------------|
| Longitud y ángulo | regla, calibre con nonio (0,1 · 0,05 · 0,02 mm), micrómetro, transportador |
| Volumen | probeta, bureta, pipeta con propipeta, jeringa, vaso / Erlenmeyer / matraz aforado |
| Masa | balanza digital, balanza de tres brazos |
| Temperatura | termómetro, calorímetro |
| Fuerza | dinamómetro, plano inclinado, sistema de poleas |
| Tiempo | cronómetro |
| Electricidad | multímetro digital, instrumento de aguja, fuente regulable, circuito esquemático |
| Óptica | banco óptico con trazado de rayos |
| Electrónica | micro:bit con sensores conectables a los pines |
| Química | frasco con sustancia, mechero Bunsen, soporte universal armado, gradilla con tubos, filtración, destilación, agitador magnético, papel de pH |
| Sensores | Vernier Go Direct (30 modelos), sensor digital genérico (pH, lux, dB…) |

Cada instrumento se resume en una línea de texto que entiende el generador de protocolos:

```
probeta :: max=250, division=2, numerarCada=50, unidad=mL, lectura=150
calibre :: nonio=50, lectura=23.42
aguja :: simbolo=A, max=0.5, division=0.01, unidad=A, lectura=0.06
multimetro :: funcion=Vcc20, lectura=9.06
microbit :: pin0=ultrasonido, magnitud=Distancia, unidad=cm, lectura=34
goDirect :: modelo=pressure, lectura=101.3
frasco :: nombre=Ácido clorhídrico, formula=HCl, concentracion=0,1 mol/L, peligro=corrosivo
gradilla :: cantidad=4, rotulos=agua, HCl, NaOH, control, burbujas=2
circuito :: componente=lampara, conexion=serie, llave=cerrada, valorFuente=6 V
bancoOptico :: lente=convergente, focal=10, distanciaObjeto=25
```

### La línea de medición

Los instrumentos salen **sin** la línea roja que señala dónde leer: encontrar la medida en la
escala es parte del trabajo del estudiante. Se agrega cuando hace falta y se calibra a gusto —
puede apuntar a un punto distinto del que marca el instrumento, llevar su propio rótulo y correrse
unos milímetros para calzar exacta:

```
probeta :: max=100, division=1, unidad=mL, lectura=64, marcarLectura=si, marcaEn=30, marcaTexto=nivel inicial
```

### El multímetro

La llave selectora tiene las **26 posiciones** de un multímetro de laboratorio, y de ahí salen
solas la unidad, los decimales y el borne por el que entra la punta roja:

| Grupo | Posiciones |
|-------|------------|
| V⎓ | `Vcc200m` `Vcc2` `Vcc20` `Vcc200` `Vcc600` |
| V∼ | `Vca200` `Vca600` |
| A⎓ | `Acc200u` `Acc2m` `Acc20m` `Acc200m` `Acc10` |
| A∼ | `Aca200m` |
| Ω | `ohm200` `ohm2k` `ohm20k` `ohm200k` `ohm2M` |
| Pruebas | `cont` (continuidad) `diodo` `hfe` |
| Otras | `cap` `capu` `frec` `temp` — y `off` |

La página también genera **hojas de ejercicios de lectura de escalas**: cada instrumento sale con
una lectura al azar y sin el número, con renglones para la medida y su incertidumbre, y con la clave
de corrección aparte.

## Diseño → Escaneo 3D con Kinect

`escaneo3d.html` convierte un **Kinect de Xbox 360** (v1: modelos 1414, 1473 y Kinect for Windows v1) en un
escáner 3D de piezas, directo desde el navegador y sin instalar programas: la página habla con el sensor por
**WebUSB** con el mismo protocolo que libfreenect (`kinect-usb.js`), muestra la profundidad en vivo con la caja
de escaneo dibujada encima, y con las tomas que se hacen girando la pieza sobre una base arma un modelo
purgado listo para la impresora 3D.

- **Plug and play**: una vez que se le dio permiso, el Kinect se conecta solo al enchufarlo. Si la conexión
  falla, la página muestra la **guía para instalar el driver** del sistema en uso (Zadig + WinUSB en Windows;
  `gspca_kinect` en lista negra y regla udev en Linux; nada en macOS y ChromeOS).
- **Encuadre**: detección de la mesa (RANSAC de un plano), caja de escaneo, eje de giro y círculo de la base
  proyectados sobre la imagen; corte a la altura de la base giratoria.
- **Tomas**: cada toma promedia varios cuadros (mediana píxel a píxel) y se guarda con su ángulo; se pueden
  guardar y cargar en `.json` para generar el modelo en otra computadora.
- **Fusión y purgado** (`escaneo3d-nucleo.js`, sin dependencias): filtros de mediana, huecos y puntos
  voladores; fusión volumétrica (TSDF) de las tomas giradas o mapa de alturas para un relieve de una sola
  toma; **afinado automático del eje y del sentido de giro** comparando las tomas; extracción con surface
  nets; conservar sólo la pieza más grande, suavizado de Taubin, reducción de triángulos, base plana cerrada.
- **Escaneo a mano alzada** (`escaneo3d-libre.js`, en un Web Worker): KinectFusion simplificado. Con la pose
  anterior se raycastea el volumen TSDF (mapa de puntos y normales, que además es la vista previa en vivo), el
  cuadro nuevo se alinea por ICP punto-a-plano con asociación proyectiva a 160×120, y se integra con la pose
  obtenida. **Pérdida y recuperación automática del seguimiento**: máquina de estados (seguimiento, inestable,
  perdido, verificando), descarte de alineaciones físicamente imposibles entre cuadros, segundo intento de ICP
  con búsqueda amplia, vistas clave (pose + firma de profundidad 32×24) guardadas mientras se escanea y
  relocalización continua sin intervención del usuario: por cuadro, dentro de un presupuesto de tiempo, se
  prueban las vistas clave más parecidas por firma y luego todas las demás en rondas (también giradas ±22° y
  ±45° alrededor del centro), cada una con raycast desde su pose + corrección por centroide + ICP amplio, con
  verificación en dos cuadros antes de volver a integrar; el usuario sigue escaneando y se recupera en cuanto
  cualquier parte ya escaneada vuelve a verse. **Submodelos**: mientras está perdido, un segundo volumen (con su
  propio seguimiento y sus vistas clave) sigue integrando lo que se escanea; al confirmar la posición se calcula
  la transformación submodelo → principal con las poses del mismo cuadro en ambos y el TSDF se remuestrea
  (trilineal) dentro del principal, junto con sus vistas clave y su cobertura. Semáforo de seguimiento, pausa, reinicio y cierre
  con el mismo purgado y las mismas descargas.
  Resolución de seguimiento y vista previa a elección (160×120 o 320×240), vóxeles de 2 a 8 mm y filtro
  bilateral del mapa de profundidad para caras y detalles finos.
- **Calidad de reconstrucción**: fusión TSDF **ponderada** por ángulo de visión y distancia (`pesosDeMapa`),
  integración acotada al cono de visión del cuadro (permite vóxeles de 1,5 mm), filtro bilateral **adaptativo**
  a la distancia (el ruido del Kinect crece con z²), **suavizado bilateral de normales** (Zheng et al.) que
  conserva aristas y rasgos, **decimación por error cuadrático (QEM, Garland-Heckbert)** con conservación del
  borde y rechazo de vueltas de cara, relleno de agujeros chicos, y preset «Ultra fino».
- **Refinamiento final** (escaneo a mano alzada): durante el escaneo se guardan los mapas de profundidad a
  resolución completa (uno cada dos cuadros integrados, hasta 160, raleando la lista si se llena) con su
  pose; al terminar, cada vista se reajusta por ICP contra el modelo grueso, se arma un volumen fino sólo
  alrededor de la pieza (caja de la malla gruesa más margen; 1,5, 1 o 0,75 mm) y se vuelven a fundir todas
  las vistas con ponderación; con 2 rondas la segunda reajusta las poses contra el propio modelo fino. El
  seguimiento en vivo sigue siendo grueso y ágil; el detalle se gana al final. ICP multiescala (paso 4, 2, 1).
- **Velocidad y recuperación inmediata**: raycast con paso adaptativo (salta casi mu lejos de la superficie y
  tres pasos en zona nunca vista: la mitad del tiempo por cuadro), relocalización desde el primer cuadro
  fallido probando primero giros de ±20–60° alrededor de la última pose buena («me moví rápido cerca de donde
  estaba») y verificación de un solo cuadro cuando la pose reencontrada está cerca. Un salto de 25° se recupera
  en 2 cuadros y uno de 60° en 3; el seguimiento aguanta 9° (126 mm) por cuadro en la escena sintética.
- **Bustos y placas de cara** (`armarBusto`): giro del frente, corte horizontal con base plana (tapa
  triangulada por recorte de orejas, cóncava incluida), placa de cara con fondo plano, pedestal cilíndrico o
  cúbico, **ahuecado** con espesor de pared real (transformada de distancia euclídea 3D sobre el campo; la base
  queda abierta al cortar), escala a la altura final, apoyo en Z = 0, y **suavizado adaptativo al ruido**
  (fuerte donde las normales están desordenadas como en el pelo, casi nulo en piel y rasgos; movimiento sólo a lo
  largo de la normal).
- **Filtro de rasgos para caras** (`realzarRasgos`, `simetrizar`): realce de detalle por máscara de desenfoque
  en dos escalas sobre la malla (diferencia con el suavizado laplaciano de 1 y 8 pasadas, proyectada en la
  normal), sólo donde las normales vecinas son coherentes y con «coring» (el detalle menor a 0,3 mm es ruido y
  no se amplifica), tope de 1,5 mm; y simetrización con búsqueda automática del plano de simetría (mínima
  distancia media al espejo) y mezcla ajustable con el punto más cercano de la malla reflejada (grilla espacial).
- **Medición sobre el modelo**: distancia entre dos puntos (con Δ por eje), ángulo entre tres puntos, círculo
  por tres puntos (radio, diámetro, circunferencia: agujeros y curvaturas), perímetro del contorno horizontal a
  la altura del clic (corte de la malla con un plano, encadenado en lazos: contorno de una cabeza), planitud
  local (plano por mínimos cuadrados en 15 mm: desvío RMS e inclinación); área y volumen en las estadísticas.
- **Conexión fácil**: `conectar-kinect.bat` (Windows) y `conectar-kinect.sh` (Linux/macOS) consiguen Python si
  falta, bajan `kinect-puente.py`, instalan solas `libusb` y `websockets`, abren la página y arrancan el puente.
  El puente busca el Kinect hasta que aparece y lo reabre si se desenchufa o se corta el flujo, avisando el
  estado a la página; la página detecta el puente cada 2,5 s y se conecta y reconecta sola (`vigilarPuente`).
- **Asistente guiado**: chequeo en vivo de la escena (inclinación, mesa, distancia, tamaño, encaje en la
  caja, centrado, huecos) con el consejo para cada problema; rosa de ángulos con el plan de tomas y la
  instrucción de a qué marca girar; puntaje y consejo por toma con repetición individual; e informe del
  modelo con el porcentaje de superficie vista, el lado que quedó rellenado a ciegas y qué mejorar.
- **Salidas**: STL binario, OBJ y nube de puntos PLY, con Z hacia arriba y en milímetros.
- **Puente local** (`kinect-puente.py`): cuando el navegador puede abrir el Kinect pero no leer el
  flujo isócrono (Chrome en Windows), un programa en Python lee el sensor con libusb, sobre el mismo
  driver WinUSB, y le manda los cuadros a la página por WebSocket en localhost. `pip install libusb
  websockets` y `python kinect-puente.py`; `--demo` para probar sin Kinect.
- **Modo de demostración** con una pieza sintética (con el ruido del sensor) para practicar sin Kinect.

## Diseño → Arenero de realidad aumentada

`arenero.html` es la versión para el navegador del **Augmented Reality Sandbox** (AR Sandbox / SARndbox)
desarrollado originalmente por UC Davis – KeckCAVES (Oliver Kreylos): un Kinect mira una caja de arena
desde arriba y un proyector pinta sobre la arena un **mapa topográfico** en vivo (colores por altura, curvas
de nivel, sombreado) con **agua** que corre por los valles y llueve cuando se pone la mano encima.

- Misma conexión que el escaneo 3D (WebUSB directo, puente local `kinect-puente.py`, demostración).
- Región de la caja marcada sobre la imagen; base por plano automático o **calibración de la arena plana**
  (mediana de 30 cuadros, píxel a píxel); **filtro de estabilidad** como el del SARndbox (media y varianza con
  histéresis, para que el relieve solo cambie cuando la arena realmente se movió); las manos se detectan por
  altura y no cuentan como relieve.
- Agua: **aguas someras con inercia** (modelo de tuberías con momento, fricción y evaporación) sobre una grilla
  de 160×120; lluvia bajo la mano o sobre toda la caja; herramientas de agua con el puntero (agregar, quitar,
  nube de lluvia); nivel del mar y velocidad ajustables; relieve congelable.
- Mapa de colores: escala SARndbox, calor y grises, o **CPT personalizada** (pegando el texto de una tabla
  .cpt); sombreado por dirección de luz (acimut y elevación); curvas de nivel; leyenda de alturas.
- **Modo diferencia / DEM objetivo**: se guarda un relieve y luego se pinta en verde lo que coincide, rojo lo
  que sobra y azul lo que falta, con tolerancia ajustable (para "modelar hasta llegar al objetivo").
- **Ventana del proyector** (`arenero-proyector.html`) que recibe los cuadros por `postMessage` y aplica una
  homografía CSS con cuatro esquinas arrastrables (o con teclado), con grilla de calibración.

## Diseño → Pieza 3D con IA

`ia3d.html` es una herramienta de **diseño mediado por IA**: el docente narra la pieza (escribiendo o **por voz**,
con la Web Speech API), completa una ficha técnica y la página arma un **prompt técnico, extenso y sin
ambigüedades** que se copia y se pega en Claude, ChatGPT o Gemini. La IA devuelve un archivo **OpenSCAD paramétrico**
con formato Customizer, que se pega en la misma página y queda **totalmente editable**. La forma puede ser
cualquiera (irregular, orgánica, de revolución, perfil extruido, varias partes): el tamaño de la ficha es opcional
y de referencia, y el prompt prohíbe reducir formas irregulares a cajas, pidiendo contornos como listas de puntos
editables.

- `ia3d-prompt.js`: generador del prompt (reglas de fabricación por proceso: PLA, PETG, resina, láser, CNC;
  formato Customizer exigido; posiciones como vectores; textos con variables de contenido, tamaño, relieve,
  fuente, posición y rotación; epsilon, assert, echo; esqueleto obligatorio y lista de verificación) y analizador
  de ambigüedades de la narración; prompt de ajuste con el código actual y los errores del render.
- `ia3d-scad.js`: lector de variables OpenSCAD (grupos `/* [Grupo] */`, descripción, rangos `[min:paso:max]`,
  listas, vectores y listas de puntos para contornos irregulares), clasificación por rol (medida, posición,
  rotación, contorno, texto, fuente, calidad), reemplazo de valores sin
  tocar el resto del código, extracción del bloque de código de la respuesta, STL ASCII → binario.
- `ia3d-render-worker.js`: render en un worker con **OpenSCAD compilado a WebAssembly** (paquete
  `openscad-wasm-prebuilt` desde jsDelivr, ≈11 MB la primera vez) con las tipografías Liberation en `ia3d/fuentes/`.
- Vista previa 3D con three.js, medidas de la pieza, aristas, grilla; descarga de `.scad` y `.stl`; proyecto
  guardado en el navegador y exportable a `.json`.

## Diseño → Sombras recortadas (aula de Shadow Casters)

`sombras.html` es un **aula con código**, al estilo de micro:bit classroom, para el proyecto de sombras recortadas
([Shadow Scenes](https://k12maker.mit.edu/project/shadow-scenes), MIT K12 Maker): el docente abre el aula, los
estudiantes entran con el código y su nombre, cada uno diseña su silueta y el docente descarga los **SVG listos para
la Cricut** (o la láser), uno por uno o acomodados en un tapete de 12 × 12".

- **El aula** (`sombras-aula.js`): el navegador del docente hospeda el aula; los estudiantes se conectan directo
  por **WebRTC** (PeerJS vendorizado, `peerjs.min.js`, que usa el servidor público de señales de PeerJS sólo para
  presentarse; los diseños no pasan por ningún servidor). El aula y los diseños quedan en **IndexedDB** del docente
  y se reabren otro día con el mismo código; un estudiante que vuelve a entrar con el mismo nombre —desde cualquier
  computadora— recibe su diseño para **seguir editándolo**. Si el docente retoca un diseño, el estudiante lo recibe.
  Mensajes a todos. Sin conexión, el mismo flujo con archivos `.json` (guardar / importar), y exportación del aula
  entera. Si la red del colegio no llega al servidor público de señales, se puede levantar uno propio en cualquier
  computadora de la red (`npx peer --port 9000 --path /peer`) y declararlo en la página con
  `window.SOMBRAS_PEER = { host: 'IP-DE-ESA-COMPU', port: 9000, path: '/peer', secure: false }` antes de `sombras.js`.
- **El editor** (`sombras-editor.js`, `sombras-render.js`): capas de **imagen, texto y forma** sobre una pieza en
  milímetros. Imagen: quitar el fondo en automático (inundación desde los bordes), por color elegido con gotero o
  nada; silueta por alfa, por oscuridad (dibujos a lápiz o marcador) o por claridad; invertir, suavizar (cierre +
  apertura morfológica), engrosar/afinar y limpiar manchas, todo en mm. Texto con doce fuentes, espacio entre letras
  y líneas. Catorce formas, incluido un «puente» para unir piezas sueltas. Cada capa suma (figura) o resta (agujero).
  Mover, escalar y girar con el mouse, teclado, deshacer/rehacer, duplicar, arrastrar o pegar imágenes. Tipos de
  pieza: silueta suelta, con base, con marco o placa calada. Vistas «capas», «pieza» y «sombra» (proyección con luz).
- **Para cortar** (`sombras-vector.js`): marching squares sobre la pieza compuesta, simplificación Douglas-Peucker,
  suavizado de Chaikin y anidado de agujeros → SVG en mm con un `<path fill-rule="evenodd">` por pieza. Diagnóstico
  de piezas sueltas y detalles más finos que el mínimo del material. Vista previa sobre el tapete de 12 × 12" y
  **empaquetado** de varios diseños (estanterías, con giro) en un solo SVG. Descargas: SVG, PNG, tapete y `.zip`
  con todos los SVG del aula; espejado para vinilo termoadhesivo.
- **Cricut Explore Air 2**: la máquina sólo acepta trabajos desde Cricut Design Space (protocolo cerrado), así que la
  página deja el SVG listo y en Design Space sólo se hace Upload → Insert → Make It (pasos en la misma página).

## Diseño → Moldes de galletitas

`galletitas.html` convierte un dibujo vectorial en un **cortante de galletitas** para la impresora 3D. Se sube un
`.svg` (o un `.png` / `.jpg` de trazos nítidos), se elige la forma de la galletita y la página arma el molde en 3D y
descarga el `.stl` (o un `.3mf` de dos colores). Sirve para masa de galletitas, fondant, masa de sal, plastilina y
arcilla.

- **El dibujo**: un SVG con rellenos se usa con sus trazados exactos (`SVGLoader` de three.js); uno hecho sólo de
  líneas, o una imagen de píxeles, se calca (umbral claro/oscuro + marching squares de `sombras-vector.js`). Hay una
  grilla de dibujos listos para probar y una opción para calcar el SVG completo cuando le faltan partes (textos, trazos).
- **La forma**: **libre** (el filo recorre el contorno del dibujo; los agujeros se tapan y un cierre morfológico
  «suavizado» une las partes cercanas y rellena las hendijas), **redonda** o **cuadrada** con esquinas redondeadas
  (el dibujo entero va marcado en el medio, a un margen de la pared).
- **El cortante**: pared de corte (1 mm), altura (15 mm), pestaña de apoyo (4 × 1,6 mm) con labio interior cuando no
  hay marcador, y refuerzo al pie de la pared. Toda la geometría 2D (silueta, paredes, pestaña, marcador) se arma con
  offsets sobre un lienzo en milímetros (relleno + trazo redondeado = engordar / adelgazar) y se vuelve a vectorizar;
  cada región se extruye con three.js. Sale apoyado como se imprime: pestaña contra la cama, filo hacia arriba, sin soportes.
- **El marcador**: los contornos del dibujo como paredes finas («por líneas»), el dibujo tal cual («por zonas
  rellenas», con engrosado opcional para dibujos de líneas finas) o sin marcador. Cuelga de una placa que tapa el
  cortante; con el grosor de la masa y la profundidad de la marca se calcula hasta dónde baja. El modelo sale espejado
  para que el dibujo se lea derecho en la galletita; la vista 2D muestra la galletita como va a quedar.

## Diseño → Moldes para colar (desde un STL)

`moldes.html` convierte un modelo 3D (`.stl`, `.obj`, `.dxf`) en un **molde imprimible** para reproducirlo en otro
material, al estilo de [Meshcast](https://meshcast.app): **molde rígido de dos partes** (velas, resina, yeso) con plano
de junta ajustable, pernos de alineación, embudo de colada, respiradero y ranuras para gomas; **molde abierto** de una
pieza (bandejas, jabones con cara plana); **caja para silicona** (la caja impresa con el modelo adentro, para verter
silicona y obtener un molde flexible; calcula los ml de silicona); y **molde de prensa** (matriz con la cavidad +
pistón con el relieve) para arcilla, jabón en frío y bombas de baño. Un `.stl` por parte, apoyadas como se imprimen.

- **Núcleo** (`moldes-nucleo.js`, sin DOM; corre en `moldes-worker.js`): el modelo se orienta y escala, se
  **voxeliza** por paridad de cruces por columna y se le calcula una **distancia con signo** (exacta cerca de la
  superficie con distancia punto-triángulo, transformada euclídea de Felzenszwalb lejos). Los moldes son operaciones
  sobre campos de distancia: cajas, cilindros y planos como fórmulas; unir = mínimo, intersecar = máximo, restar =
  máximo con el opuesto. Cada parte se vuelve malla con los **surface nets** y la reducción QEM de
  `escaneo3d-nucleo.js`, y se posa en orientación de impresión (cara de junta abajo, pistón con la tapa abajo).
- **Página** (`moldes.js`): lectura del modelo con `modelo3d-leer.js`, ejemplos generados con three.js (vela gota,
  jabón corazón, estrella), opciones en milímetros, vista 3D de las partes una al lado de la otra con el modelo original,
  estadísticas (volumen de la cavidad, silicona necesaria, pernos) y descargas STL / ZIP.

## Diseño → Adornos de Navidad

`navidad.html` trae dos diseñadores de adornos para la impresora 3D, al estilo de los de [Meshcast](https://meshcast.app).

- **Globo redondo personalizado** (`navidad-nucleo.js`, en el Web Worker `navidad-worker.js`): cuerpo de revolución
  (bola, gota, cebolla, cono) cuyo perfil se precalcula como campo de distancia 2D; textura (costillas, espiral,
  facetas, hoyuelos) como modulación del campo; el nombre y el motivo se dibujan en un lienzo del frente «desenrollado»
  (u = arco, v = altura), se pasan a distancia 2D con la transformada euclídea y se envuelven sobre el globo en relieve
  o grabados; cuello para el capuchón metálico (tubo con taladro) o argolla (toro). Se parte en dos mitades por el plano
  x = 0 con agujeros para pernos de filamento; cada mitad sale posada con la cara de corte abajo. El nombre en relieve
  es una pieza aparte para el 3MF de dos colores. «Globo macizo entero» se exporta para la página de moldes.
- **Adorno plano con nombre** (`navidad.js`, sin worker): siluetas dibujadas en canvas (doce formas, reutilizadas como
  motivos del globo), vectorizadas con `sombras-vector.js`; borde = silueta menos silueta erosionada; nombre ajustado por
  búsqueda binaria del tamaño de letra dentro del interior fila por fila; patrón de fondo recortado al interior y al
  nombre; argolla, pie con ranura (pieza aparte) o bolsillo para imán (cuerpo en dos capas). Todo extruido con three.js.
- Exportación STL (unión) y 3MF multicolor con una parte por color; vista 3D del adorno armado o de las mitades como se
  imprimen.

## Ensamble con LEGO → Desafíos con cámara e IA

`lego-desafios.html` suma a las guías LEGO la **evaluación de lo construido**. Trae cuatro mecanismos de 10 minutos
para armar con vigas y pines del kit NXT (puente levadizo, grúa con pluma móvil, pinza extensible y limpiaparabrisas:
máquinas simples con bisagras) y tres desafíos con ladrillos clásicos (puente, grúa y avión); están en
`lego-desafios-datos.js` y también como plantillas del editor. y acepta la guía
que esté cargada en `lego.html`.

- **Hoja A4 de una página**: modelo terminado, lista de piezas con miniaturas, los pasos (con las piezas nuevas
  resaltadas), lo que se revisa antes de la foto y la prueba final. Se imprime sin márgenes desde el navegador.
- **Comparación con la cámara** (`lego-evaluar.js`, sin servidor ni claves): el modelo de la guía se dibuja desde 90
  direcciones; la foto se recorta del fondo (hoja blanca para ladrillos de colores; para vigas grises, mejor una hoja
  de color: se separa lo que no tiene el color del fondo), se reduce a una cuadrícula de 32×32 y se compara
  silueta, reparto de colores y color de cada celda contra cada vista. El mejor calce da el puntaje; además se prueba
  contra los pasos intermedios para detectar una construcción a medio hacer y se avisa qué color falta o sobra. Es una
  estimación de parecido visual: la calibración se hizo con fotos sintéticas, no con fotos reales de aula.
- **Devolución con IA** (opcional): con una clave de API de Anthropic que el docente carga en su navegador, la foto, el
  render del modelo y el texto de la guía van directo a la API de Claude (`claude-opus-5-5` por defecto, salida
  estructurada en JSON) y vuelve completitud, fidelidad, calidad de la construcción, estado por paso y un mensaje para
  el equipo. Sin clave: imagen comparativa + consigna para pegar en ChatGPT, Claude o Gemini.
- **Tabla de resultados** por equipo, guardada en el navegador y exportable a `.csv`.

## Tecnología

- HTML + CSS + Vanilla JS (ES modules)
- Sin backend, sin build step
- JSZip y KaTeX vendorizados localmente (KaTeX, con sus fuentes en base64)
- Los instrumentos son SVG generado a mano: sin librerías de dibujo
- Hosteable en GitHub Pages

## Estructura

```
/index.html          ← Landing con menú de actividades
/editor.html         ← Editor de 3 pasos
/css/                ← tokens.css, base.css, components.css
/js/                 ← Módulos: app, activities, parser, preview, images, prompt-generator
/js/export/          ← qti12, commoncartridge, gift, moodlexml, appsscript, json
/vendor/             ← jszip.min.js
/ejemplos/           ← Ejemplo de cuestionario en formato estándar

Sección Diseño:
/protocolos.html          ← Generador de protocolos de práctico
/protocolos.js            ← Editor, documento imprimible y exportaciones
/protocolos-texto.js      ← Formato de texto (parser + serializador) y prompt para IA
/protocolos-ejemplos.js   ← Seis prácticos completos de muestra
/mate.js                  ← Fórmulas en LaTeX dentro de los textos
/katex.min.js /.css       ← KaTeX vendorizado, con las fuentes embebidas
/instrumentos.html        ← Banco de instrumentos
/instrumentos.js          ← Motor de dibujo SVG de los 33 instrumentos
/instrumentos-ui.js       ← Catálogo, configurador y hojas de ejercicios
/papel3d.html             ← Diseño 3D con papel (papercraft)
/sello3d.html /.js /.css  ← Sello 3D desde una imagen
/galletitas.html /.js/.css ← Moldes de galletitas desde un SVG (cortante + marcador)
/moldes.html /.js /.css   ← Moldes para colar desde un STL (dos partes, abierto, silicona, prensa)
/moldes-nucleo.js         ← Campos de distancia, armado de los moldes y mallas (Web Worker: moldes-worker.js)
/navidad.html /.js /.css  ← Adornos de Navidad (globo redondo en dos mitades y adorno plano con nombre)
/navidad-nucleo.js        ← Globo redondo con campos de distancia (Web Worker: navidad-worker.js)
/escaneo3d.html           ← Escaneo 3D con Kinect
/escaneo3d.js             ← Página: conexión, vista en vivo, tomas, modelo
/escaneo3d-nucleo.js      ← Fusión volumétrica, malla, purgado y exportación (sin DOM)
/escaneo3d-libre.js       ← Escaneo a mano alzada: seguimiento de cámara y fusión (Web Worker)
/kinect-usb.js            ← Driver WebUSB del Kinect v1 y guías de instalación
/kinect-puente.py         ← Puente local Kinect → navegador (libusb + WebSocket)
/kinect-puente-cliente.js ← Cliente del puente local (compartido)
/arenero.html /.js /.css  ← Arenero de realidad aumentada (AR Sandbox)
/arenero-proyector.html   ← Ventana del proyector con calibración de esquinas
/lego-desafios.html /.js /.css ← Desafíos LEGO de 10 minutos: hoja A4, cámara y devolución con IA
/lego-desafios-datos.js   ← Los desafíos (mecanismos NXT y ladrillos clásicos) en el formato de texto de las guías
/lego-evaluar.js          ← Comparación foto ↔ modelo 3D y evaluación con la API de Claude
/ia3d.html /.js /.css     ← Pieza 3D con IA (prompt técnico → OpenSCAD editable)
/ia3d-prompt.js /ia3d-scad.js /ia3d-render-worker.js /ia3d/fuentes/
```
