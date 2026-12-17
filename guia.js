// Guía de uso centralizada — modal accesible desde cualquier página.
// Se carga como script normal (no módulo) y se autoinicializa.
// Cualquier botón con [data-abrir-guia] abre la guía; opcional data-abrir-guia="formatos"
// para arrancar en una sección puntual.
(function () {
  "use strict";

  const SECCIONES = [
    {
      id: "inicio",
      titulo: "Empezar",
      html: `
        <p class="guia-p">Esta herramienta te ayuda con dos grandes tareas docentes, todo en tu navegador
        (no se instala nada y tus datos no salen de tu compu):</p>
        <ul class="guia-lista">
          <li><strong>Editor</strong> — cuestionarios (9 tipos de pregunta) y rúbricas, exportables a
          <strong>CREA de Ceibal, Schoology, Moodle y Google Classroom</strong>.</li>
          <li><strong>Fichas Scratch · micro:bit</strong> — fichas de trabajo y guías paso a paso de programación,
          con bloques dibujados desde texto, simuladores para ver el resultado en el escenario, y descarga en
          PDF, Word o como cuestionario para CREA.</li>
        </ul>

        <h4 class="guia-h">Los 3 pasos (en cualquiera de las dos)</h4>
        <ol class="guia-pasos">
          <li><strong>Elegí qué crear</strong> desde la página de inicio: un tipo de cuestionario, una rúbrica, o fichas de programación.</li>
          <li><strong>Cargá el contenido</strong> de una de estas tres formas: a mano con el editor visual, pegando texto, o con ayuda de una IA.</li>
          <li><strong>Descargá</strong> en el formato de tu plataforma y subilo.</li>
        </ol>

        <div class="guia-aviso">Consejo: empezá por el <strong>Editor Visual</strong>. Es el modo más simple y no necesitás aprender ningún formato.</div>
      `
    },
    {
      id: "modos",
      titulo: "Formas de crear",
      html: `
        <p class="guia-p">Hay tres maneras de cargar preguntas. Podés combinarlas: lo que importás
        por texto o IA cae igual en el editor visual para que lo revises antes de descargar.</p>

        <h4 class="guia-h">1. Editor Visual <span class="guia-tag">Recomendado</span></h4>
        <p class="guia-p">Agregás preguntas con los botones de arriba ("+ Opción Múltiple", "+ V/F", etc.)
        y completás cada campo. Podés <strong>reordenar</strong> con el botón "Ordenar", duplicar, mover y
        agregar una imagen por pregunta. Ideal si recién empezás.</p>

        <h4 class="guia-h">2. Importar Texto</h4>
        <p class="guia-p">Si ya tenés las preguntas escritas, pegalas en formato <strong>Aiken</strong> o
        <strong>extendido</strong>. La app detecta cuál usaste y las carga solas. Mirá la pestaña
        <em>Formatos</em> acá al lado para ver ejemplos.</p>

        <h4 class="guia-h">3. Asistente IA <span class="guia-tag guia-tag--ghost">Opcional</span></h4>
        <p class="guia-p">Completás un formulario y la app te arma un <strong>prompt</strong>. Lo copiás a
        ChatGPT, Claude o Gemini, traés la respuesta de vuelta, y se convierte en preguntas editables.</p>
        <div class="ia-accesos">
          <span class="ia-accesos__label">Abrí tu IA:</span>
          <a class="ia-acceso" href="https://chat.openai.com/" target="_blank" rel="noopener">ChatGPT ↗</a>
          <a class="ia-acceso" href="https://claude.ai/new" target="_blank" rel="noopener">Claude ↗</a>
          <a class="ia-acceso" href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini ↗</a>
        </div>
      `
    },
    {
      id: "tipos",
      titulo: "Tipos de pregunta",
      html: `
        <p class="guia-p">Un cuestionario puede mezclar estos nueve tipos:</p>
        <ul class="guia-lista">
          <li><strong>Opción múltiple</strong> — varias opciones, una correcta.</li>
          <li><strong>Verdadero / Falso</strong> — afirmación que se marca V o F.</li>
          <li><strong>Respuesta corta</strong> — el alumno escribe; aceptás varias respuestas válidas separadas con <code>|</code>.</li>
          <li><strong>Numérica</strong> — respuesta con número y tolerancia (± un margen).</li>
          <li><strong>Emparejamiento</strong> — unir elementos de dos columnas.</li>
          <li><strong>Ordenamiento</strong> — el alumno arrastra los elementos hasta la secuencia correcta.</li>
          <li><strong>Completar huecos</strong> — arrastra palabras de un banco a los espacios del texto.</li>
          <li><strong>Selección inline</strong> — desplegables dentro del texto.</li>
          <li><strong>Ensayo</strong> — desarrollo libre, se corrige a mano.</li>
        </ul>

        <h4 class="guia-h">Imágenes</h4>
        <p class="guia-p">Desde el editor visual, cada pregunta tiene un botón
        <strong>"+ Agregar imagen"</strong> para subir una figura. Las imágenes viajan dentro del
        archivo <code>.imscc</code>, así que se ven en Schoology y Moodle sin pasos extra.</p>

        <h4 class="guia-h">Rúbricas</h4>
        <p class="guia-p">Desde la página de inicio también podés crear <strong>rúbricas</strong> (tabla de
        criterios y niveles de desempeño): editor visual, importación por texto, asistente IA, y salida en
        varios formatos — copiar como texto para pegar en tu plataforma, HTML para imprimir, CSV para
        planillas, Moodle y más.</p>
      `
    },
    {
      id: "formatos",
      titulo: "Formatos de texto",
      html: `
        <p class="guia-p">Si vas a usar "Importar Texto", estos son los dos formatos que la app entiende.</p>

        <h4 class="guia-h">Aiken (solo opción múltiple)</h4>
        <pre class="guia-pre">¿Cuál es la capital de Uruguay?
A. Buenos Aires
B. Montevideo
C. Santiago
ANSWER: B</pre>
        <p class="guia-p">Enunciado, opciones <code>A. B. C.</code> y una línea <code>ANSWER:</code> con la
        letra correcta. Separá cada pregunta con una línea en blanco.</p>

        <h4 class="guia-h">Extendido (todos los tipos)</h4>
        <pre class="guia-pre">## P1 :: opcion_multiple :: 1pt
¿Cuál es la unidad de corriente?
- [ ] Voltio
- [x] Amperio
- [ ] Ohmio
&gt; Retro: El amperio (A) es la unidad de corriente.

## P2 :: verdadero_falso :: 1pt
Uruguay tiene costa sobre el Pacífico.
**Respuesta:** Falso

## P3 :: respuesta_corta :: 1pt
Nombrá la ley de Ohm.
**Respuestas aceptadas:** Ley de Ohm | Ohm

## P4 :: numerica :: 1pt
Si V=12 e I=2, ¿cuánto vale R?
**Respuesta:** 6 ± 0.1</pre>
        <p class="guia-p">Cada pregunta arranca con <code>## P[n] :: tipo :: puntaje</code>.
        Para opción múltiple marcá la correcta con <code>[x]</code>.</p>
      `
    },
    {
      id: "exportar",
      titulo: "¿A qué plataforma?",
      html: `
        <p class="guia-p">Cuando tengas tus preguntas listas, bajá el archivo según dónde lo vayas a subir:</p>
        <table class="guia-tabla">
          <thead><tr><th>Descargá</th><th>Para</th></tr></thead>
          <tbody>
            <tr><td><strong>.imscc</strong></td><td>CREA (Ceibal), Schoology y Moodle (Common Cartridge + QTI 1.2). La opción más universal.</td></tr>
            <tr><td><strong>GIFT .txt</strong></td><td>Moodle — formato nativo, rápido de importar.</td></tr>
            <tr><td><strong>Moodle XML</strong></td><td>Moodle — el formato más completo.</td></tr>
            <tr><td><strong>QTI 2.1 .zip</strong></td><td>CREA, Schoology y Moodle — habilita las interacciones ricas (ordenamiento, completar huecos, selección inline).</td></tr>
            <tr><td><strong>Apps Script</strong></td><td>Google Classroom — script que crea un Google Form.</td></tr>
            <tr><td><strong>.json</strong></td><td>Guardar el borrador para seguir editándolo después acá mismo.</td></tr>
          </tbody>
        </table>
        <div class="guia-aviso"><strong>CREA de Ceibal</strong> está basada en Schoology, así que
        importás el mismo archivo <code>.imscc</code> desde "Importar" en tu curso.</div>
        <div class="guia-aviso">Antes de bajar, la app revisa que ninguna pregunta esté incompleta
        (opciones vacías, falta marcar la correcta, etc.) y te avisa.</div>

        <h4 class="guia-h">Entrá a tu plataforma</h4>
        <p class="guia-p">Abrí la plataforma donde vas a importar el archivo (se abre en una pestaña nueva):</p>
        <div class="ia-accesos">
          <span class="ia-accesos__label">Ir a:</span>
          <a class="ia-acceso" href="https://crea2.ceibal.edu.uy/" target="_blank" rel="noopener">CREA Ceibal ↗</a>
          <a class="ia-acceso" href="https://app.schoology.com/" target="_blank" rel="noopener">Schoology ↗</a>
          <a class="ia-acceso" href="https://moodle.org/" target="_blank" rel="noopener">Moodle ↗</a>
          <a class="ia-acceso" href="https://classroom.google.com/" target="_blank" rel="noopener">Google Classroom ↗</a>
        </div>
      `
    },
    {
      id: "fichas",
      titulo: "Fichas Scratch · micro:bit",
      html: `
        <p class="guia-p">La página <strong>Fichas Scratch · micro:bit</strong> arma material didáctico de
        programación: escribís el código como texto y se dibuja con colores. Tres clases de ficha:
        <strong>Scratch</strong> (bloques, en la versión 3, 2 o alto contraste), <strong>micro:bit</strong>
        (el JavaScript de MakeCode se convierte en bloques solo) y <strong>Código</strong> (Python, JavaScript,
        Java, SQL… con resaltado de sintaxis y detección automática del lenguaje).</p>

        <h4 class="guia-h">0 · Modo guiado y modo completo</h4>
        <ul class="guia-lista">
          <li>La página te lleva <strong>paso por paso</strong>: 1 el documento, 2 el contenido, 3 el diseño, 4 descargar y 5 (opcional) convertir para CREA. Avanzás con <strong>"Continuar →"</strong> o tocando los pasos de la barra de arriba.</li>
          <li>Si preferís ver todas las funciones a la vez, tocá <strong>"Ver todo junto (modo completo)"</strong> en la barra. Se puede volver al modo guiado cuando quieras; la preferencia queda guardada.</li>
        </ul>

        <h4 class="guia-h">1 · Crear fichas (cuatro formas)</h4>
        <ul class="guia-lista">
          <li><strong>A mano</strong> — "+ Ficha Scratch", "+ Ficha micro:bit" o "+ Ficha Código".</li>
          <li><strong>Con plantilla</strong> — un clic en "Leer y predecir", "Encontrar el error", "Completar" o "Desafío".</li>
          <li><strong>En lote desde texto</strong> — un solo texto crea muchas fichas (pestaña <em>Importar Texto</em>).</li>
          <li><strong>Con IA</strong> — completás tema, cantidad y tipo de actividad; el prompt vuelve como fichas editables.</li>
          <li><strong>Refuerzo con IA</strong> — con fichas ya cargadas, el botón <strong>"💪 Refuerzo"</strong> del Asistente IA arma un prompt que incluye tus fichas actuales y pide actividades NUEVAS sobre los mismos conceptos: práctica extra, variantes más simples para quien necesita apoyo y desafíos de extensión. La respuesta se agrega al final del documento.</li>
        </ul>

        <h4 class="guia-h">2 · Cómo se escribe el código Scratch</h4>
        <pre class="guia-pre">al presionar bandera verde
por siempre
  mover (10) pasos
  si &lt;¿tocando [borde v]?&gt; entonces
    girar a la derecha (180) grados
  fin
fin</pre>
        <ul class="guia-lista">
          <li><code>(10)</code> números — <code>[hola]</code> textos — <code>[espacio v]</code> desplegables — <code>&lt;condición&gt;</code> bloques hexagonales.</li>
          <li><code>fin</code> cierra "si", "repetir" y "por siempre". Una línea en blanco separa pilas.</li>
          <li>Si un bloque queda <strong>rojo</strong>, el texto no coincide con un bloque real: el editor te sugiere la corrección con un botón "Aplicar".</li>
        </ul>

        <h4 class="guia-h">3 · Personajes y fondos</h4>
        <pre class="guia-pre">fondo: Estrellas

personaje: Gato
al presionar bandera verde
mover (10) pasos

personaje: Perro
al presionar bandera verde
decir [¡Guau!] durante (2) segundos</pre>
        <ul class="guia-lista">
          <li><strong>Sin internet</strong> (guardados en la página): Gato, Perro, Oso, Rana, Pelota, Mariposa, Dinosaurio, Cangrejo, Pingüino, Ratón, Murciélago, Pez, Erizo — fondos Cielo, Fondo de mar, Estrellas, Ciudad de noche, Cancha de fútbol, Granja.</li>
          <li><strong>Con internet</strong>: toda la biblioteca oficial (339 personajes y 85 fondos). Botón <strong>"📚 Catálogo de Scratch"</strong> en la ficha: buscás con miniaturas y un clic inserta la línea. En el <strong>Asistente IA</strong> el mismo botón elige con qué personajes quiere trabajar el docente y el prompt sale con esos nombres como obligatorios.</li>
          <li>Sin encabezados "personaje:", todo el código es del Gato.</li>
        </ul>

        <h4 class="guia-h">4 · Simular y capturar el resultado</h4>
        <ul class="guia-lista">
          <li><strong>Scratch</strong> — botón "▶ Probar en el escenario": el código corre en el <strong>motor oficial de Scratch 3.0</strong> dentro de la ficha, sin internet, con bandera verde, teclado, mouse y preguntas/respuestas. <strong>📸</strong> captura el escenario, lo <strong>recortás/zoomeás</strong> y queda como imagen de la ficha. También podés bajar la captura o el <strong>.sb3</strong> para abrirlo en scratch.mit.edu.</li>
          <li><strong>Sonidos</strong> — el "📚 Catálogo" tiene una pestaña <strong>Sonidos</strong> con los 353 de la biblioteca oficial: podés <strong>escucharlos (▶)</strong> y un clic inserta <code>iniciar sonido [Nombre v]</code> en el código. En el simulador y el .sb3 el sonido se descarga solo (el Miau funciona sin internet). Si un sonido no existe, suena el Miau y te avisa.</li>
          <li><strong>micro:bit</strong> — botón "▶ Simular en MakeCode": el simulador oficial aparece bajo el código con tu programa corriendo (necesita internet; crea un enlace compartido anónimo de MakeCode). <strong>📸 Capturar y recortar</strong>: compartís la pestaña, recortás el micro:bit y la imagen queda en la ficha.</li>
          <li>Cualquier imagen de una ficha se puede reeditar con <strong>"✂ Recortar / zoom"</strong>.</li>
        </ul>

        <h4 class="guia-h">5 · Teoría y guías paso a paso</h4>
        <ul class="guia-lista">
          <li>Las guías arrancan con una <strong>portada de preparación automática</strong>: "🚀 Antes de empezar" muestra los <strong>personajes que hay que agregar</strong> (con sus fotos y nombres), el <strong>fondo a elegir</strong> y una <strong>imagen general del escenario</strong> con los elementos ubicados según las posiciones y tamaños del código ("ir a x: y:", "fijar tamaño al %"). Sale en el PDF y en el Word, y recién después vienen los pasos con el código.</li>
          <li>En el Paso 1 podés escribir una <strong>descripción del proyecto y la dinámica de juego</strong>: aparece al principio del documento, antes de la primera ficha (en Infantil 🎈 sale como "🎮 ¿Cómo es el juego?"). En el formato de texto es la línea <code>descripcion:</code>, y el Asistente IA la escribe por vos en cada prompt.</li>
          <li>Cada ficha tiene el campo <strong>"Teoría"</strong>: un recuadro destacado antes de la consigna para explicar el concepto. Sale en PDF, Word y el formato de texto (<code>teoria:</code>).</li>
          <li>Si el código tiene una condición de contacto entre personajes (<code>&lt;¿tocando [Perro v]?&gt;</code> dentro de la sección de otro personaje), la ficha muestra automáticamente la frase visual <strong>"Si [foto] Gato está tocando a [foto] Perro"</strong> con las fotos y nombres de ambos — así el alumno ve de un vistazo qué interacción está programando. Sale también en PDF y Word.</li>
          <li>El botón <strong>"🐱 Descargar el proyecto Scratch completo (.sb3)"</strong> (arriba del editor visual y en Descargar) junta el código de todas las fichas en un solo proyecto: lo abrís en scratch.mit.edu (Archivo → Cargar desde tu computadora) y lo mostrás funcionando. Las secciones del mismo personaje se combinan en un solo sprite.</li>
          <li><strong>Idioma:</strong> los bloques se aceptan tanto en <strong>español de España</strong> como en <strong>español latinoamericano</strong> ("al presionar bandera" / "al hacer clic en la bandera", "fijar x a" / "dar a x el valor"…): las dos redacciones se dibujan bien, sin bloques rojos.</li>
          <li>Si el código declara el escenario (<code>fondo: Estrellas</code>), la ficha muestra la <strong>miniatura del fondo con su nombre al pie</strong>, junto a los retratos de la esquina. También va al PDF y al Word.</li>
          <li>En el Asistente IA, la <strong>cantidad de fichas/pasos</strong> puede quedar vacía: la IA decide cuántos hacen falta según el tema (también podés fijar un número).</li>
          <li>Si el código Scratch indica sus personajes (<code>personaje: Perro</code>), la ficha muestra <strong>automáticamente el dibujo del personaje en la esquina superior derecha</strong> — en pantalla, en el PDF y en el Word. Sin encabezado, aparece el Gato. En el diseño Infantil 🎈 el retrato sale más grande, en un globito con el nombre. Funciona venga de donde venga la ficha: editor visual, texto en lote o Asistente IA (los prompts ya piden que la IA indique el personaje).</li>
          <li>En el Paso 1, la tarjeta <strong>"🪜 Guía paso a paso"</strong> convierte las fichas en <strong>PASO 1, PASO 2…</strong> de un mismo proyecto: ideal para tutoriales de juegos completos. En el Asistente IA, la tarjeta <strong>"🪜 Guía paso a paso"</strong> (arriba del formulario) genera todos los pasos de una vez — con teoría, código por personaje y numeración PASO 1, 2, 3… — para Scratch, micro:bit o lenguajes de texto según la plataforma elegida.</li>
          <li>Las fichas de <strong>micro:bit</strong> aceptan <strong>extensiones de MakeCode</strong> (campo "Extensiones" de la tarjeta o clave <code>extensiones:</code> en el texto en lote): con <code>cutebot</code>, <code>maqueen</code>, <code>neopixel</code>… — o cualquier repo <code>github:usuario/repo</code> — los bloques de la placa o kit se dibujan bien en la ficha y el simulador carga el proyecto con la extensión incluida.</li>
          <li>En el paso <strong>"El diseño"</strong> elegís el <strong>diseño del documento</strong> (vale para la vista, el PDF y el Word): <strong>Clásico</strong> (marcos negros, sobrio), <strong>Documento simple</strong> (sin recuadros, tipo apunte con serif), <strong>Colorido</strong> (acentos de color prolijos, un color por ficha), <strong>Blanco y negro</strong> (todo monocromo, con los bloques en escala de grises — ideal para fotocopias) e <strong>Infantil 🎈</strong>. Además podés elegir la <strong>letra</strong> (predeterminada, Arial o Times New Roman — la elegida gana sobre la del diseño) y el <strong>tamaño</strong> del texto (chico, normal o grande).</li>
          <li><strong>"Diseño → Infantil 🎈"</strong> transforma todo el documento en una versión colorida para niños de escuela: cada paso con un color distinto, número en un globo, teoría como nube "💡 Para aprender", consigna con 🎯, pistas con ⭐ y una casilla <strong>"¡Lo logré!"</strong> para que el niño marque cada paso terminado. Se aplica a la vista, al PDF y al Word. En el Asistente IA, marcá <strong>"🎈 Para niños de escuela"</strong> para que la IA escriba con lenguaje simple, tono lúdico y pasos chiquitos.</li>
        </ul>

        <h4 class="guia-h">6 · Formato de texto para el lote</h4>
        <pre class="guia-pre">titulo: Práctico — Bucles
nivel: 6° año
modo: guia            (opcional: tutorial paso a paso)

=== FICHA: El gato rebota ===
tipo: scratch         (scratch | microbit | codigo)
teoria: Un bucle repite bloques sin parar.
consigna: Explicá qué hace el gato.
codigo:
al presionar bandera verde
mover (10) pasos
notas: Pista para el alumno.</pre>
        <div class="guia-aviso">El botón <strong>"Copiar como texto"</strong> (en Descargar) baja tus fichas en
        este formato: las editás donde quieras y las volvés a pegar. Así mantenés bancos de fichas reutilizables.</div>

        <h4 class="guia-h">7 · Descargar y convertir</h4>
        <ul class="guia-lista">
          <li><strong>PDF</strong> — vista de impresión del navegador ("Guardar como PDF").</li>
          <li><strong>Word .docx</strong> — editable, con los bloques como imágenes nítidas y la teoría en recuadro.</li>
          <li><strong>Cuestionario para CREA</strong> (Paso 5) — cada pregunta lleva la <strong>imagen de los bloques en el enunciado</strong>: automático (una pregunta por ficha) o variado con IA. Se abre en el Editor y de ahí sale el <code>.imscc</code> con las imágenes adentro.</li>
          <li>Ya en el Editor, si agregás o editás preguntas, no hace falta subir nada: el botón <strong>"🧩 Usar una imagen ya cargada"</strong> abre una galería con las <strong>imágenes de los bloques generadas desde las fichas</strong> (y cualquier otra que hayas subido) para ponerla en la pregunta con un clic.</li>
          <li><strong>Borrador .json</strong> — para retomar otro día (además se autoguarda en el navegador).</li>
        </ul>
      `
    },
    {
      id: "lego",
      titulo: "Ensamble LEGO",
      html: `
        <p class="guia-p">La sección <strong>Ensamble con LEGO</strong> crea manuales de construcción paso a paso,
        como los de las cajas oficiales: el modelo se describe como <strong>texto plano</strong> (o lo genera una IA,
        o se <strong>importa un modelo <code>.ldr</code>/<code>.mpd</code></strong> ya armado) y se dibuja en
        <strong>3D</strong> con el motor LDraw + three.js que vive en la propia página — no depende de servicios
        externos.</p>

        <h4 class="guia-h">1 · Crear la guía (cinco formas combinables)</h4>
        <ul class="guia-lista">
          <li><strong>Editor Visual</strong> — agregás pasos y piezas con selectores, ubicás cada pieza con clic en la
          cuadrícula (vista desde arriba) y mirás el modelo en 3D mientras armás.</li>
          <li><strong>Importar Texto</strong> — un solo texto carga la guía entera. Ideal para reutilizar y editar en lote.</li>
          <li><strong>Asistente IA</strong> — describís qué querés armar y el prompt sale con el catálogo de piezas, la
          sintaxis y las reglas físicas explicadas; la respuesta de la IA se convierte en la guía completa de una vez.</li>
          <li><strong>Importar modelo 3D</strong> — subís un modelo <code>.ldr</code> o <code>.mpd</code> ya armado en
          BrickLink Studio, LeoCAD, LDCad o MLCad y la página lo <strong>desarma en pasos</strong> sola.</li>
          <li><strong>BrickGPT</strong> — describís el modelo en palabras y lo traés en el formato de BrickGPT: una
          línea por ladrillo, con el chequeo de que se pueda armar de verdad.</li>
          <li><strong>Editor 3D del modelo terminado</strong> — abrís el modelo completo en 3D, hacés clic en cualquier
          pieza y la movés, girás, cambiás de color o borrás. Como cada pieza pertenece a su paso, <strong>los pasos
          previos se corrigen automáticamente</strong>: ideal para retocar a gusto lo que generó la IA. El deslizador
          "ver hasta el paso" muestra el modelo en cualquier etapa intermedia.</li>
        </ul>

        <h4 class="guia-h">Desafíos de 10 minutos y evaluación con la cámara</h4>
        <p class="guia-p">En <strong>«Desafíos con cámara e IA»</strong> (menú Ensamble con LEGO) hay cuatro
        <strong>mecanismos con vigas y pines del kit NXT</strong> — <strong>puente levadizo, grúa, pinza extensible y
        limpiaparabrisas</strong> — y tres desafíos con ladrillos clásicos, cada uno con la guía resumida en <strong>una sola hoja
        A4</strong>. También funciona con la guía que tengas cargada en el editor.</p>
        <ul class="guia-lista">
          <li><strong>La cámara</strong> — el equipo apoya la construcción sobre una hoja lisa (de color para las vigas grises, blanca para los ladrillos de colores) y saca la foto; los mecanismos, en escuadra y desde arriba. La
          página la compara con el modelo 3D de la guía visto desde muchos ángulos y da un <strong>puntaje de
          parecido</strong> (silueta, colores y lugar de cada color), con avisos del tipo «casi no veo verde: revisá el
          paso 4». Todo se calcula en el dispositivo; es una estimación que depende de la luz y del fondo.</li>
          <li><strong>La IA</strong> (opcional) — con una clave de API de Anthropic, Claude mira la foto junto al
          modelo y la guía, y devuelve completitud, ubicación de las piezas, calidad de la construcción, el estado
          de cada paso y un mensaje para el equipo. Sin clave, se descarga una imagen comparativa y se copia la
          consigna para pegarla en la IA que uses siempre.</li>
          <li><strong>La tabla</strong> — cada resultado se puede anotar con el nombre del equipo y descargar como
          <code>.csv</code>.</li>
        </ul>

        <h4 class="guia-h">Importar un modelo que ya tenés armado</h4>
        <p class="guia-p">Si el modelo ya está hecho en la computadora, no hace falta escribirlo de nuevo: en la
        pestaña <strong>«Importar modelo 3D»</strong> arrastrás el archivo y la página lo analiza. Reconoce cada pieza
        contra el catálogo (así queda editable, con miniatura, inventario y comparador 1:1), la ubica en la cuadrícula,
        apoya el modelo en el suelo y arma la guía. Las piezas que no están en el catálogo se dibujan igual y también
        salen en la lista «Buscá estas piezas».</p>
        <ul class="guia-lista">
          <li><strong>Los pasos</strong> — si el archivo ya trae pasos marcados (<code>0 STEP</code>, lo que arma
          LPub3D o Studio), se usan esos. Si no, se generan solos: <strong>de abajo hacia arriba, capa por capa</strong>,
          con la cantidad de piezas por paso que vos elijas (menos piezas por paso = pasos más fáciles de seguir).</li>
          <li><strong>Submodelos</strong> — un <code>.mpd</code> con subconjuntos se integra completo, cada pieza en su
          lugar; los pasos internos de cada submodelo se respetan.</li>
          <li><strong>Las piezas que no están en el catálogo</strong> — no quedan afuera: se miden y se agregan como
          <strong>piezas importadas</strong>, con su tamaño real en studs y placas. Desde ese momento son piezas como
          cualquier otra (categoría «Importadas» en los selectores): se mueven en la cuadrícula, se giran, se cambian de
          color, cuentan en el inventario y salen en las fichas. Se guardan con el borrador <code>.json</code>.</li>
          <li><strong>Colores</strong> — los que no están en la paleta del generador se cambian por el más parecido y
          queda avisado cuál se cambió por cuál.</li>
          <li><strong>Formatos</strong> — <code>.ldr</code>, <code>.mpd</code> y <code>.dat</code>. Desde
          <strong>Studio</strong>: <em>Archivo → Exportar → Exportar como LDraw</em>; desde <strong>LeoCAD</strong>:
          <em>Guardar como… → .ldr</em>.</li>
          <li><strong>Si faltan piezas</strong> — la página trae adentro solo las piezas de su catálogo. Cuando el
          modelo usa otras, el análisis avisa cuáles y podés cargar el <code>complete.zip</code> oficial de LDraw
          (library.ldraw.org) para que se dibujen todas. El zip se lee en tu propia computadora, no se sube a ningún
          lado, y queda disponible mientras no cierres la página.</li>
        </ul>
        <div class="guia-aviso">Un modelo importado se edita como cualquier otra guía: podés juntar o partir pasos,
        cambiar las consignas, sacar piezas y escribir las notas para el estudiante.</div>

        <h4 class="guia-h">BrickGPT: del texto al modelo</h4>
        <p class="guia-p"><strong>BrickGPT</strong> (Pun, Deng, Liu, Ramanan, Liu y Zhu — Carnegie Mellon University,
        ICCV 2025) es un sistema que arma modelos LEGO a partir de una descripción en palabras cuidando que lo que sale
        <strong>se pueda construir de verdad</strong>. Su formato es de una simpleza total: <strong>una línea por
        ladrillo</strong>, con solo 8 ladrillos clásicos (1×1, 1×2, 1×4, 1×6, 1×8, 2×2, 2×4 y 2×6), todos de un ladrillo
        de alto:</p>
        <pre class="guia-pre">2x4 (0,0,0)      ← un 2×4 apoyado en el suelo, esquina en x=0, y=0
6x2 (0,4,1)      ← un 2×6 acostado a lo largo de x, en el piso 1
2x2 (4,4,0)</pre>
        <p class="guia-p">Cada línea dice <code>&lt;alto&gt;x&lt;ancho&gt; (x,y,z)</code>: el primer número ocupa el eje
        x, el segundo el eje y, y <strong>z es el piso</strong> —no una altura en studs—, empezando por 0. Todo entra en
        una caja de 20×20×20.</p>
        <p class="guia-p">En la pestaña <strong>BrickGPT</strong> tenés las tres partes:</p>
        <ul class="guia-lista">
          <li><strong>El prompt</strong> — escribís qué querés armar y sale la instrucción con el formato, las medidas
          permitidas y las reglas físicas explicadas. Se la pegás a <strong>cualquier IA</strong> (ChatGPT, Claude,
          Gemini): como el formato es tan simple, cualquiera lo puede escribir. También podés usar el
          <strong>demo oficial de BrickGPT</strong>, que baja un <code>.txt</code> para subir acá.</li>
          <li><strong>El chequeo de armabilidad</strong> — el botón «Revisar si se puede armar» hace los mismos
          controles que BrickGPT: que nada se salga de la caja, que no haya dos ladrillos en el mismo lugar, que ninguno
          quede flotando y que <strong>todos se encadenen hasta el suelo</strong> (si no, el modelo saldría en pedazos
          sueltos). Te dice exactamente qué ladrillo está mal.</li>
          <li><strong>La conversión a guía</strong> — los ladrillos entran como piezas normales del generador, con un
          <strong>color por piso</strong> (o todo de un color) para que los pasos se sigan de un vistazo, repartidos en
          pasos de abajo hacia arriba. De ahí en más se edita y se descarga como cualquier otra guía.</li>
        </ul>
        <div class="guia-aviso">El modelo de BrickGPT es una IA que corre con Python y placa de video: no puede vivir
        adentro de esta página. Lo que está acá es su formato, su instrucción y sus chequeos — así cualquier IA que
        tengas a mano hace de generador y la página se encarga de que lo que salga se pueda armar. En
        <strong>Descargar</strong> también está el <strong>texto BrickGPT .txt</strong> de tu modelo, para llevarlo a
        las herramientas del proyecto original.</div>

        <h4 class="guia-h">Editar el modelo y rehacer las fichas solo</h4>
        <p class="guia-p">Una vez cargado —lo hayas escrito vos, lo haya hecho la IA o venga de un archivo— el modelo se
        retoca en el <strong>editor 3D</strong>: clic en cualquier pieza y la movés, la girás, la subís o bajás, le
        cambiás el color, la duplicás, la borrás o la pasás a otro paso. El deslizador <em>«ver hasta el paso»</em>
        muestra el modelo en cualquier etapa.</p>
        <p class="guia-p">Cuando el modelo quedó como querés, el botón <strong>«🔁 Rearmar los pasos por capas»</strong>
        (está en la barra del editor de pasos y también dentro del editor 3D) <strong>vuelve a repartir todas las piezas
        en pasos nuevos</strong>, de abajo hacia arriba, con la cantidad de piezas por paso que elijas: las fichas de
        armado salen de nuevo, ya con el modelo editado. Ojo que rehace todos los pasos, así que las consignas y las
        notas que hayas escrito se pierden — conviene rearmar primero y escribir los textos después.</p>

        <h4 class="guia-h">2 · La sintaxis del texto</h4>
        <p class="guia-p">Cada paso empieza con <code>=== PASO: Título ===</code> y lleva <code>consigna:</code>,
        <code>piezas:</code> y <code>notas:</code>. Cada línea de pieza dice qué pieza, de qué color y dónde va:</p>
        <pre class="guia-pre">=== PASO: La base ===
consigna: Armá la base del carrito.
piezas:
placa 2x6 gris claro en 0 0
ladrillo 2x4 rojo en 1 0 nivel 1
ladrillo 2x2 azul en 1 0 nivel 4 rotar 90
notas: Las placas son las piezas finitas.</pre>
        <ul class="guia-lista">
          <li><code>en x z</code> — la esquina de la pieza en la cuadrícula, en studs (los "botones"). x crece a la
          derecha, z hacia abajo; desde ahí la pieza se extiende hacia +x y +z. Sin rotar, el lado largo va sobre x.
          Se aceptan decimales con punto (ej: <code>2.5</code>) para ajustes finos: engranar engranajes o centrar un
          eje en una rueda (<code>nivel 3.5</code>).</li>
          <li><code>nivel n</code> — la altura de la base de la pieza, en placas: <strong>3 placas = 1 ladrillo</strong>.
          El suelo es 0; un ladrillo apoyado ocupa los niveles 0-2 y lo que va arriba usa <code>nivel 3</code>.</li>
          <li><code>rotar 90</code> — gira la pieza (90, 180 o 270).</li>
          <li><code>parado</code> — al final de la línea, vuelca la pieza 90° hacia arriba: una viga queda de pie
          a lo largo de x con los agujeros de frente.</li>
          <li><code>volcado</code> — vuelca la pieza 90° de costado: una viga queda a lo largo de z con los
          agujeros hacia x (la orientación real para clavarle pines y montar motores) y un eje queda vertical.</li>
          <li>Piezas: <code>ladrillo</code>, <code>placa</code>, <code>lisa</code> (tile) y <code>pendiente</code> en los
          tamaños clásicos (1x1 a 2x8 y placas grandes), redondas, técnicas, ruedas y especiales — los nombres exactos
          están en los selectores del editor visual. Colores: rojo, azul, amarillo, verde, naranja, blanco, negro,
          gris claro, gris oscuro, beige y más.</li>
        </ul>

        <h4 class="guia-h">El kit LEGO Mindstorms NXT</h4>
        <p class="guia-p">El catálogo incluye el <strong>kit NXT completo (Education 9797)</strong>: vigas técnicas
        rectas y angulares, pines, ejes, bujes, bloques cruz, <strong>engranajes</strong> (8, 16, 24, 40 dientes,
        cónicos, corona y tornillo sin fin), ruedas con neumáticos, el <strong>bloque inteligente NXT</strong>, los
        <strong>3 servomotores</strong> y los <strong>sensores</strong> (contacto, luz, sonido y ultrasónico). En el
        <strong>Asistente IA</strong>, el tick <strong>"🧱 Usar solo el kit NXT"</strong> permite <strong>limitar el
        diseño al kit</strong> al generar el prompt:
        los selectores del editor solo muestran esas piezas, las importaciones marcan con ⚠ lo que no viene en el kit,
        y el prompt del Asistente IA sale con el catálogo restringido para que la IA diseñe solo con piezas del kit.
        Si además indicás <strong>cuántos kits tenés</strong>, se controlan las cantidades (ej: con 2 kits hay
        6 motores) — dejá el campo vacío para no limitar el número de piezas.</p>

        <h4 class="guia-h">3 · Las fichas y el comparador 1:1</h4>
        <p class="guia-p">Cada paso se imprime como una ficha: <strong>"Buscá estas piezas"</strong> (miniaturas 3D con
        cantidades y el <strong>comparador a tamaño real</strong>: el dibujo de la huella de cada pieza a escala 1:1,
        para apoyar la pieza encima y verificar que es la correcta), la <strong>guía visual del armado</strong> hasta ese
        paso, y la consigna y notas que escribas. La portada muestra el modelo terminado con el inventario completo.</p>
        <div class="guia-aviso">Para que el comparador salga a tamaño real, imprimí al <strong>100 %</strong> (sin
        "ajustar a la página"). 1 stud = 8 mm.</div>

        <h4 class="guia-h">4 · Descargas</h4>
        <ul class="guia-lista">
          <li><strong>PDF</strong> — desde la impresión del navegador, listo para repartir.</li>
          <li><strong>Modelo LDraw .ldr</strong> — el modelo con sus pasos, compatible con
          <strong>LPub3D</strong>, <strong>LDView</strong> y <strong>BrickLink Studio</strong> para renders y manuales
          profesionales. Es el mismo formato que entiende el importador, así que se puede sacar, retocar en otro
          programa y volver a entrar.</li>
          <li><strong>Imagen .png</strong> — la foto del modelo terminado en alta resolución, para el pizarrón, la
          carátula del trabajo o el aula virtual.</li>
          <li><strong>Malla 3D .stl</strong> — el modelo entero como malla, <strong>a tamaño real</strong> (1 stud =
          8 mm) y con Z hacia arriba: se abre en Blender, Tinkercad, Cura o cualquier programa de impresión 3D.</li>
          <li><strong>Lista de piezas .csv</strong> — el inventario completo (cantidad, pieza, número LDraw y color)
          para abrir en Excel: sirve para preparar las cajas antes de la clase.</li>
          <li><strong>Texto BrickGPT .txt</strong> — el modelo en el formato de BrickGPT (solo los 8 ladrillos
          clásicos apoyados en pisos enteros; el resto queda afuera y se avisa).</li>
          <li><strong>Lista de compra BrickLink .xml</strong> — la <em>Wanted List</em> para subir a BrickLink
          (<em>Want → Upload → Wanted List XML</em>) y conseguir las piezas que falten.</li>
          <li><strong>Copiar como texto / borrador .json</strong> — para editar en lote o retomar otro día (también se
          autoguarda en el navegador). El <code>.json</code> es el único que se lleva también las piezas importadas.</li>
        </ul>
      `
    },
    {
      id: "protocolos",
      titulo: "Protocolos de práctico",
      html: `
        <p class="guia-p">La sección <strong>Diseño → Protocolos de práctico</strong> arma el documento completo de una
        práctica de laboratorio y lo deja listo para repartir. Sirve para <strong>física y química, de 7° a 3° de
        EMS</strong>, y trae dos herramientas que se usan juntas: el <strong>generador de protocolos</strong> y el
        <strong>banco de instrumentos</strong>.</p>

        <h4 class="guia-h">1 · Las secciones del protocolo</h4>
        <p class="guia-p">El protocolo se arma por bloques, y cada uno se edita por separado mientras la vista previa
        de la derecha se actualiza sola:</p>
        <ul class="guia-lista">
          <li><strong>Fundamento teórico</strong> — la teoría mínima para entender qué se va a hacer y por qué.</li>
          <li><strong>Objetivos</strong>, <strong>materiales</strong> y <strong>normas de seguridad</strong>.</li>
          <li><strong>Instrumentos</strong> — se dibujan dentro del protocolo con su alcance, su apreciación y la
          incertidumbre con la que hay que anotar cada medida.</li>
          <li><strong>Sustancias y reactivos</strong> — los tarritos con su etiqueta (nombre, fórmula, concentración,
          cuánto hay) y el pictograma de peligro.</li>
          <li><strong>Montaje experimental</strong> — cómo se arma el dispositivo, con foto o esquema si querés.</li>
          <li><strong>Procedimiento paso a paso</strong> — y la <strong>escena</strong> de cada paso: marcás qué
          instrumentos y qué frascos entran en juego y se dibujan al lado, así se ve cómo queda la mesada en ese
          momento.</li>
          <li><strong>Toma y registro de datos</strong> — tablas <em>en blanco</em>: vos definís las columnas con su
          unidad y su incertidumbre, y cuántas filas van.</li>
          <li><strong>Cálculos</strong>, <strong>preguntas de análisis</strong> y <strong>conclusiones</strong> con
          renglones para escribir a mano.</li>
          <li><strong>Notas para el docente</strong> — lo que hace que la práctica salga bien y que el estudiante no
          tiene que ver: qué preparar el día anterior, en qué se traban siempre, cómo adaptarla si falta material,
          cuánto tiempo lleva cada tramo y qué mirar al corregir.</li>
        </ul>

        <h4 class="guia-h">2 · Dos versiones del mismo protocolo</h4>
        <p class="guia-p">Arriba de la vista previa elegís la versión: la del <strong>estudiante</strong> trae los
        espacios en blanco, el cabezal para los nombres del equipo y los instrumentos <em>sin</em> el número de la
        lectura —leer la escala es parte del trabajo—; la del <strong>docente</strong> muestra todo, suma en cada
        instrumento cómo se lee y agrega al final las notas para el docente. El PDF sale de la versión que tengas
        elegida, así que imprimí la del estudiante para repartir y la del docente para vos.</p>

        <h4 class="guia-h">3 · De dónde arrancar</h4>
        <ul class="guia-lista">
          <li><strong>Un práctico de ejemplo</strong> — hay nueve completos, de 7° a 3° de EMS: separación de mezclas,
          densidad de sólidos, evidencias de reacción química, ley de Hooke, calor específico, péndulo simple, ley de
          Ohm, velocidad de reacción y titulación ácido-base. Abrilos y cambiales lo que haga falta.</li>
          <li><strong>Asistente IA</strong> — la página arma el prompt con el tema, el nivel y la cantidad de pasos, y
          le mete adentro la referencia completa del formato, todos los instrumentos disponibles y la consigna de que
          termine con las notas para el docente. Lo pegás en ChatGPT, Claude o Gemini y traés la respuesta de vuelta
          al recuadro de texto.</li>
          <li><strong>Texto plano</strong> — el mismo formato con <code>##</code> por sección se puede escribir a mano
          y pegar. El botón <strong>«Referencia del formato»</strong> muestra la especificación entera —cada sección
          con su sintaxis exacta, todos los identificadores y todos los parámetros— y se copia con un clic;
          <strong>«Ver un protocolo entero»</strong> muestra un ejemplo real ya escrito en ese formato.</li>
          <li><strong>.json guardado</strong> — para retomar el protocolo del año pasado.</li>
        </ul>

        <h4 class="guia-h">4 · Las fórmulas</h4>
        <p class="guia-p">En el <strong>fundamento</strong>, el <strong>montaje</strong>, las <strong>preguntas</strong>
        y la <strong>fórmula de cada cálculo</strong> podés escribir matemática de verdad, en LaTeX. Lo que ponés entre
        signos de peso se dibuja como fórmula; el resto queda como texto normal:</p>
        <pre class="guia-pre">Se calcula como $d = \\frac{m}{V}$, donde…      ← en el medio del renglón

$$T = 2\\pi\\sqrt{\\frac{L}{g}}$$                 ← centrada, en su propio bloque</pre>
        <p class="guia-p">Abajo del fundamento hay una <strong>barra de símbolos</strong>: fracciones, raíces, Δ, π, ρ,
        Ω, vectores, notación científica y demás, dibujados como se van a ver. Hacés clic y se insertan donde está el
        cursor. El botón <strong>«Fórmulas de ejemplo»</strong> trae ocho armadas (densidad, período del péndulo, ley de
        Ohm, calor, energía cinética…) para insertar de una. Si te equivocás escribiendo el LaTeX, la fórmula aparece en
        rojo con el código a la vista, así ves dónde está el error en vez de encontrarte con un hueco.</p>

        <h4 class="guia-h">5 · El banco de instrumentos</h4>
        <p class="guia-p">Son 33 instrumentos dibujados en vectores. Para <strong>medir</strong>: regla, calibre con
        nonio, micrómetro, transportador, probeta, bureta, pipeta con propipeta, jeringa, material de vidrio,
        termómetro, dinamómetro, balanza digital, balanza de tres brazos y cronómetro. Para <strong>física</strong>:
        multímetro, instrumento de aguja, fuente regulable, circuito eléctrico, plano inclinado, poleas, banco óptico,
        calorímetro y micro:bit. Para <strong>química</strong>: frascos con sustancia, mechero Bunsen, soporte
        universal armado, gradilla con tubos, filtración, destilación, agitador magnético y papel de pH. Y los
        <strong>sensores Vernier Go Direct</strong>. De cada uno configurás <strong>hasta cuánto mide</strong>,
        <strong>cuánto vale la rayita más chica</strong>, <strong>cada cuánto se numera</strong>, <strong>la
        unidad</strong> y <strong>qué lectura muestra</strong>. La misma probeta te sirve para una de 10 mL con
        divisiones de 0,2 mL y para una de 1 L con divisiones de 20 mL.</p>
        <ul class="guia-lista">
          <li><strong>Multímetro</strong> — la llave selectora tiene las 26 posiciones reales: tensión y corriente
          continua y alterna con todos sus rangos, resistencia, continuidad, diodo, hFE, capacidad, frecuencia y
          temperatura. Eligiendo la posición ya salen solas la unidad, los decimales y el borne por el que va la
          punta roja.</li>
          <li><strong>micro:bit</strong> — la placa con lo que le colgás de los pines 0, 1 y 2 (LDR, termistor,
          ultrasonido, DHT11, servo, zumbador, relé y más), el sensor interno que estés usando y lo que muestra la
          matriz de LED. Los cables y los sensores se dibujan.</li>
          <li><strong>Vernier Go Direct</strong> — 30 modelos de la línea, cada uno con su magnitud, su unidad y su
          rango: fuerza y aceleración, temperatura, pH, movimiento, presión de gas, CO₂, O₂, conductividad, tensión,
          corriente, campo magnético, sonido, EKG y demás.</li>
          <li><strong>Frascos con sustancia</strong> — el tarrito con su etiqueta (nombre, fórmula, concentración,
          cuánto hay), lo lleno que está y el <strong>pictograma de peligro</strong>. Hay frasco, botella, gotero,
          vaso, tubo, Erlenmeyer, cápsula de Petri y vidrio de reloj.</li>
          <li><strong>Circuito eléctrico</strong> — el esquema con los símbolos normalizados, con el amperímetro
          siempre en serie y el voltímetro siempre en paralelo, para que se vea de un vistazo dónde va cada uno.</li>
          <li><strong>Banco óptico</strong> — le ponés la focal y la distancia del objeto y calcula solo dónde cae la
          imagen, con qué tamaño y de qué lado, y traza los rayos.</li>
        </ul>
        <div class="guia-aviso">Cada instrumento se resume en una línea de texto como
        <code>probeta :: max=250, division=2, unidad=mL, lectura=150</code>. El botón "Copiar para el protocolo" te la
        da lista para pegar en el generador — y es el mismo formato que le podés pedir a una IA.</div>

        <h4 class="guia-h">6 · La línea de medición</h4>
        <p class="guia-p">Los instrumentos salen <strong>sin</strong> la línea roja que señala dónde hay que leer, a
        propósito: encontrar la medida en la escala es parte del trabajo. Cuando te sirve, la agregás vos y la
        <strong>calibrás como quieras</strong>: podés hacerla apuntar a un punto distinto del que marca el instrumento
        (por ejemplo, al nivel inicial de la probeta y no al final), ponerle su propio rótulo y correrla unos
        milímetros para que calce exacta. Está en los parámetros de cada instrumento, abajo de todo.</p>

        <h4 class="guia-h">7 · Ejercicios de lectura de escalas</h4>
        <p class="guia-p">Abajo del banco hay un generador de <strong>hojas de ejercicios</strong>: marcás los
        instrumentos, y sale una hoja con cada uno dibujado en una lectura <strong>al azar y sin el número</strong>,
        con el renglón para que el estudiante escriba cuánto mide y con qué incertidumbre. Se puede regenerar todas
        las veces que quieras —sale distinta cada vez— y viene con la clave de corrección para recortar.</p>

        <h4 class="guia-h">8 · Descargas</h4>
        <ul class="guia-lista">
          <li><strong>PDF</strong> — imprimiendo desde el navegador o con "Descargar PDF directo".</li>
          <li><strong>.json</strong> — para reeditar el protocolo cuando quieras.</li>
          <li><strong>Texto plano</strong> — para pasarlo a otro lado o corregirlo con una IA.</li>
          <li><strong>SVG y PNG</strong> de cada instrumento, para pegarlo en una prueba, un Word o una presentación.</li>
        </ul>
      `
    },
    {
      id: "escaneo",
      titulo: "Escaneo 3D con Kinect",
      html: `
        <p class="guia-p"><strong>escaneo3d.html</strong> convierte un <strong>Kinect de Xbox 360</strong> (el primero,
        modelos 1414 y 1473, o el Kinect for Windows v1) en un escáner 3D de piezas, sin instalar programas: el
        navegador habla con el sensor por <strong>WebUSB</strong>, muestra la profundidad en vivo, junta las tomas
        que hacés girando la pieza y arma un modelo purgado listo para la impresora 3D.</p>

        <h4 class="guia-h">1 · Qué hace falta</h4>
        <ul class="guia-lista">
          <li><strong>Chrome o Edge</strong> en una computadora. Firefox y Safari no tienen WebUSB.</li>
          <li>El Kinect con su <strong>fuente de 12 V</strong> (el adaptador con cable en Y). Sólo con el USB no enciende.</li>
          <li>Una vez, el <strong>driver</strong>: en Windows se le pone WinUSB con Zadig (dos minutos); en Linux se descarga
          el módulo <code>gspca_kinect</code> y se agrega una regla udev; en Mac y ChromeOS no hace falta nada. La página
          trae la guía paso a paso para cada sistema y la abre sola si la conexión falla.</li>
          <li>Una <strong>base giratoria</strong> casera: un plato, una tapa, una tarima de LEGO. Marcá el borde cada 30° o 45°.</li>
        </ul>

        <h4 class="guia-h">2 · El flujo</h4>
        <ol class="guia-pasos">
          <li><strong>Conectar.</strong> «Conectar Kinect» y elegirlo en el diálogo del navegador. Si ya le diste permiso,
          la próxima vez se conecta solo al enchufarlo (plug and play).</li>
          <li><strong>Encuadrar.</strong> El Kinect apuntando un poco hacia abajo, la pieza a 60 cm – 1,2 m. La plataforma
          detecta la <strong>mesa</strong> y dibuja sobre la imagen la <strong>caja de escaneo</strong>, el eje y el círculo
          de la base. Lo naranja es lo que se escanea; lo verde, la mesa. Acomodá la caja y el eje con las flechas.</li>
          <li><strong>Capturar.</strong> Una toma, girar la pieza un paso (siempre para el mismo lado), otra toma… Cada toma
          promedia varios cuadros para bajar el ruido. Con 8 tomas (cada 45°) sale una pieza cerrada.</li>
          <li><strong>Generar.</strong> Elegís resolución, suavizado y relleno, y la plataforma fusiona las tomas en un
          volumen, afina sola el <strong>eje y el sentido de giro</strong> comparando las tomas, saca la mesa y los pedazos
          sueltos, cierra la base y extrae la malla. Se descarga en <strong>STL</strong>, <strong>OBJ</strong> o como nube
          de puntos <strong>PLY</strong>.</li>
        </ol>

        <h4 class="guia-h">El asistente te va guiando</h4>
        <ul class="guia-lista">
          <li><strong>Chequeo de la escena</strong> en vivo: inclinación del Kinect, mesa visible, distancia y tamaño de
          la pieza, si entra en la caja, si está centrada en el eje y cuántos huecos sin dato tiene. Cada punto en rojo
          o amarillo trae el consejo para arreglarlo.</li>
          <li><strong>Rosa de ángulos</strong>: la pieza vista desde arriba con el ojo del Kinect abajo; cada punto es una
          toma del plan (gris = falta, verde = buena, amarillo = regular, rojo = repetir). Te dice a qué marca girar la
          base en cada paso.</li>
          <li><strong>Calidad de cada toma</strong>: puntaje de 0 a 100 y el consejo principal (se movió algo, hay huecos,
          la pieza se sale de la caja, mucho ruido…), con «↻ repetir» para rehacer sólo esa toma en el mismo ángulo.</li>
          <li><strong>Informe del escaneo</strong> al generar: qué porcentaje de la superficie vio el sensor, qué lado
          quedó rellenado a ciegas y a qué ángulo sumar una toma, si falta cubrir la parte de arriba, y qué opción cambiar.</li>
        </ul>

        <h4 class="guia-h">3 · Los tres modos</h4>
        <ul class="guia-lista">
          <li><strong>A mano alzada</strong>: el Kinect se mueve alrededor de la persona o el objeto, que se quedan
          quietos. La página sigue la posición de la cámara cuadro a cuadro y va fundiendo todo en un volumen; en la
          vista previa ves el modelo formándose desde donde estás, y un semáforo avisa si te moviste muy rápido. Si el
          seguimiento se pierde, <strong>se recupera solo</strong>: seguís escaneando como si nada; la página guarda
          vistas clave mientras escanea y, cuadro a cuadro, compara lo que ve el Kinect con todas ellas (y con
          versiones giradas) hasta que cualquier parte ya escaneada encaja, desde el lado que sea. Mientras tanto
          <strong>no se pierde nada</strong>: lo que ves se guarda en un tramo aparte (lo ves formándose en la vista)
          y, al confirmar la posición, ese tramo se une al modelo con la transformación calculada. La búsqueda
          empieza en el primer cuadro fallido probando primero «cerca de donde estaba», así un tirón se recupera en
          dos o tres cuadros. No hay que volver a ninguna posición ni tocar ningún botón. Podés moverte rápido: el
          seguimiento aguanta giros de varios grados por cuadro y, si se pierde, se reengancha solo. Para
          cabezas, bustos y objetos grandes, sin base giratoria ni mesa. Para <strong>caras y gestos</strong> usá el
          preset «Cara y gestos»: vóxeles de 2 mm, seguimiento nítido (320×240) y filtro de ruido, con el Kinect a
          55–65 cm, que es donde mide más fino. Va más lento (3–5 cuadros por segundo): movete despacio.</li>
          <li><strong>Girando la pieza</strong>: varias tomas alrededor; lo que ninguna toma vio se rellena macizo. Para
          piezas enteras.</li>
          <li><strong>Máxima precisión</strong>: el preset «Ultra fino» usa seguimiento nítido, filtro adaptativo del
          sensor, fusión ponderada (las superficies vistas de frente y de cerca pesan más) y, al terminar, un
          <strong>refinado final</strong>: las vistas guardadas a resolución completa se reajustan contra el modelo
          y se vuelven a fundir en un volumen de 1 mm sólo alrededor de la pieza (tarda un minuto o dos). Al
          generar el modelo, el suavizado <strong>bilateral</strong> baja el ruido conservando aristas y rasgos, la
          malla se puede <strong>optimizar por QEM</strong> a la cantidad de triángulos que quieras sin perder la
          forma, y los agujeros chicos se cierran solos.</li>
          <li><strong>Busto o placa de cara</strong>: debajo de las estadísticas del modelo, «Busto o placa de cara
          para imprimir» corta el modelo a la altura que elijas y cierra la base plana (o deja un fondo plano detrás
          de la cara, para colgar), le pone un pedestal, lo ahueca con la pared que indiques (la base queda abierta),
          lo escala a la altura final y lo apoya en Z = 0. El «suavizado adaptativo» aplaca el ruido del pelo sin
          tocar los rasgos de la cara. El <strong>filtro de rasgos</strong> tiene dos partes: «Realce» amplifica el
          detalle real (labios, párpados, nariz, pómulos) sin inflar el ruido, y «Simetrizar» mezcla la cara con su
          espejo buscando solo el plano de simetría: al 20 % quita el ruido asimétrico del escaneo respetando la
          cara real, al 50 % la deja perfectamente simétrica. Se pueden aplicar sin cortar («sólo aplicar los
          filtros»). «Volver al modelo completo» deshace.</li>
          <li><strong>Medir</strong>: en el visor, «Medir en el modelo» con distancia entre dos puntos, ángulo entre
          tres, círculo por tres puntos (radio y diámetro de agujeros o curvas), perímetro del contorno a la altura
          del clic (por ejemplo el contorno de una cabeza) y planitud local. Las estadísticas muestran medidas,
          volumen y área.</li>
          <li><strong>Relieve</strong>: una sola toma desde arriba; todo lo que queda debajo de la superficie vista se
          rellena hasta la mesa, como un sello o una placa. Para bajorrelieves, letras, siluetas apoyadas.</li>
        </ul>

        <h4 class="guia-h">4 · Consejos</h4>
        <ul class="guia-lista">
          <li>El Kinect no ve lo <strong>negro brillante, el vidrio ni los espejos</strong>: pintá o cubrí con cinta de papel.</li>
          <li>Piezas de <strong>8 a 40 cm</strong> salen bien; por debajo de 5 cm el sensor no tiene resolución.</li>
          <li>La cámara <strong>no se mueve</strong> durante el escaneo: lo que gira es la pieza.</li>
          <li>Podés <strong>guardar las tomas</strong> en un .json y generar el modelo después en otra computadora, o probar
          otras opciones sin volver a escanear.</li>
          <li>Si el Kinect se conecta pero no llega la imagen (pasa en Windows con Chrome), usá el <strong>puente
          local</strong>: un programita en Python (<code>kinect-puente.py</code>, con los pasos en la misma página)
          que lee el sensor y le pasa los cuadros a la página. El resto del escaneo es igual.</li>
          <li><strong>Conexión fácil</strong>: descargá «conectar-kinect.bat» (Windows) o «conectar-kinect.sh» (Linux/macOS)
          desde el Paso 1, doble clic, y dejá esa ventana abierta. Instala lo que falte y la página se conecta sola;
          el Kinect se puede enchufar antes o después, y si se desenchufa se reconecta solo.</li>
          <li>Sin Kinect a mano, el botón «Probar sin Kinect» carga una pieza de demostración para practicar todo el flujo.</li>
        </ul>
      `
    },
    {
      id: "arenero",
      titulo: "Arenero de realidad aumentada",
      html: `
        <p class="guia-p"><strong>arenero.html</strong> es la versión para el navegador del <strong>Augmented Reality Sandbox</strong>
        (AR Sandbox / SARndbox) de UC Davis – KeckCAVES: una caja de arena, un Kinect mirándola desde arriba y un
        proyector apuntando a la arena. Al modelar con las manos, la arena se pinta al instante como un mapa
        topográfico, y con la mano abierta por encima llueve.</p>
        <h4 class="guia-h">1 · Armado</h4>
        <ul class="guia-lista">
          <li>Caja de 60 × 80 cm con 10–15 cm de arena clara, algo húmeda.</li>
          <li>Kinect y proyector 90–110 cm por encima, mirando hacia abajo. Misma conexión que el escaneo 3D
          (directo, o el puente local en Windows).</li>
        </ul>
        <h4 class="guia-h">2 · Puesta a punto</h4>
        <ol class="guia-pasos">
          <li>«Ver el sensor» y arrastrar un rectángulo sobre el borde interior de la caja.</li>
          <li>Aplanar la arena y «Calibrar arena plana»: esa altura es el nivel del mar.</li>
          <li>«Abrir proyector», llevar esa ventana a la pantalla del proyector (F11) y arrastrar las esquinas 1 a 4
          hasta que el mapa caiga sobre la arena. La grilla (#) ayuda.</li>
        </ol>
        <h4 class="guia-h">3 · Qué se ve</h4>
        <ul class="guia-lista">
          <li>Colores por altura (mar, costa, llanura, sierra, cumbre), curvas de nivel cada N mm y sombreado.</li>
          <li>Agua que corre hacia lo bajo, se junta en lagos y se evapora; lluvia con la mano o con el botón.</li>
          <li>Nivel del mar ajustable, relieve congelable, mapa descargable en PNG.</li>
        </ul>
      `
    },
    {
      id: "ia3d",
      titulo: "Pieza 3D con IA",
      html: `
        <p class="guia-p"><strong>ia3d.html</strong> es una herramienta de <strong>diseño mediado por IA</strong>: en vez de
        modelar a mano, se narra la pieza con todo detalle, la página arma un prompt técnico y la IA (Claude, ChatGPT o
        Gemini) devuelve un archivo <strong>OpenSCAD paramétrico</strong>. Ese archivo se pega en la misma página y queda
        editable con controles: cada medida, la posición de cada elemento y cada texto, con la vista previa 3D al lado.</p>
        <h4 class="guia-h">1 · Narrar la pieza</h4>
        <ul class="guia-lista">
          <li>Escribí o <strong>dictá</strong> (botón «Dictar», Chrome o Edge): qué es, para qué sirve, la forma general,
          qué tiene cada cara y cada detalle con su medida en milímetros y su ubicación. Al dictar sirven «punto»,
          «coma» y «nueva línea».</li>
          <li>La forma puede ser la que sea: regular, irregular, orgánica, de revolución, un perfil extruido o varias
          partes. No hace falta una caja de largo × ancho × alto: el tamaño de la ficha es opcional y solo de
          referencia; las medidas reales van en la narración y quedan como variables.</li>
          <li>Completá la <strong>ficha técnica</strong>: forma general, proceso (PLA, PETG, resina, láser, CNC),
          holgura, espesor de pared, calidad de las curvas, los textos que lleva (qué dice, tamaño, relieve o grabado,
          dónde va), los elementos y qué querés poder ajustar después.</li>
          <li>La <strong>lista de chequeo</strong> avisa lo que quedó ambiguo (agujeros sin diámetro, textos sin
          tamaño, caras sin nombrar…). Cuanto menos ambigua la narración, menos inventa la IA.</li>
        </ul>
        <h4 class="guia-h">2 · Pedir el SCAD</h4>
        <ul class="guia-lista">
          <li>«Generar el prompt» arma un texto largo y preciso: la narración, la ficha, las reglas de fabricación del
          proceso, cómo resolver lo no especificado (sin preguntar, dejando variables marcadas SUPUESTO) y el formato
          exacto del código: variables Customizer con rango, posiciones como vectores, textos con sus variables,
          epsilon en las operaciones booleanas, assert() y echo().</li>
          <li>Al abrir la IA el prompt se copia solo: pegalo, esperá la respuesta completa y copiá la respuesta.</li>
        </ul>
        <h4 class="guia-h">3 · Editar y descargar</h4>
        <ul class="guia-lista">
          <li>«Pegar la respuesta de la IA» toma el bloque de código y arma los controles agrupados (dimensiones,
          detalles, posiciones, textos, fabricación, calidad). Deslizadores para medidas, x/y/z con botones ± para
          posiciones y rotaciones, tablas de puntos para los contornos irregulares (mover, agregar o quitar puntos),
          cuadros de texto para los textos y selector de fuente.</li>
          <li>La pieza se renderiza en el navegador con OpenSCAD compilado a WebAssembly (la primera vez baja ≈11 MB).
          Los errores de OpenSCAD aparecen con su línea; «Valores originales» vuelve a lo que devolvió la IA.</li>
          <li>Descargá el <strong>.scad</strong> (para seguir en OpenSCAD de escritorio) y el <strong>.stl</strong>
          (para la impresora). El proyecto queda guardado en el navegador y se puede exportar como .json.</li>
          <li>Si hace falta otra forma o un elemento nuevo, «Pedirle un ajuste a la IA» arma un prompt con el código
          actual (con tus valores) y los errores del render, exigiendo el archivo completo con las mismas variables.</li>
        </ul>
      `
    },
    {
      id: "sombras",
      titulo: "Sombras recortadas (aula)",
      html: `
        <p class="guia-p"><strong>sombras.html</strong> es un aula de <strong>Shadow Casters</strong> al estilo de micro:bit
        classroom: el docente abre un aula con un código de 6 letras, los estudiantes entran con el código y su nombre, y
        cada uno arma su <strong>silueta</strong> en un editor de imágenes pensado para recortar en vinilo. Los diseños
        aparecen en vivo en el panel del docente, que los retoca si hace falta y descarga los <strong>SVG para la
        Cricut</strong> (o la láser). Inspirado en <em>Shadow Scenes</em> del MIT K12 Maker.</p>
        <h4 class="guia-h">1 · El aula</h4>
        <ul class="guia-lista">
          <li><strong>Docente</strong>: «Crear aula» → se muestra el código y el enlace (clic en el código lo copia). La pestaña
          tiene que quedar abierta: el aula vive en el navegador del docente (no hay servidor). Otro día se vuelve a
          abrir desde «Mis aulas» con el mismo código y los mismos diseños.</li>
          <li><strong>Estudiante</strong>: código + nombre y apellido → editor. Su diseño se guarda en su navegador y, con cada
          cambio, viaja al docente. Si vuelve a entrar con el mismo nombre desde otra computadora, el aula le devuelve
          el diseño para seguir editándolo.</li>
          <li>La conexión es directa entre navegadores (WebRTC, con PeerJS para presentarse). Si la red del colegio la
          bloquea, el editor sigue funcionando: «Guardar .json» del lado del estudiante e «Importar .json» del lado del
          docente hacen el mismo trabajo. «Diseñar sin aula» sirve para probar o para trabajar solo.</li>
        </ul>
        <h4 class="guia-h">2 · El editor</h4>
        <ul class="guia-lista">
          <li><strong>Imagen</strong> (subir, arrastrar o pegar): «Quitar el fondo» en automático desde los bordes, por un color
          elegido con el gotero, o nada. «Pasar a silueta»: todo lo que quedó, sólo lo oscuro (un dibujo a lápiz o
          marcador) o sólo lo claro; invertir, suavizar, engrosar/afinar y limpiar manchas, todo en milímetros.</li>
          <li><strong>Texto</strong> con doce fuentes (gordas y cursivas, que salen bien en vinilo), tamaño en mm, espacio entre
          letras y líneas. <strong>Formas</strong>: rectángulo, círculo, estrella, corazón, luna, anillo, flecha, nube, rayo,
          gota y un «puente» (tira fina para unir piezas sueltas).</li>
          <li>Cada capa <strong>suma</strong> (figura, en negro) o <strong>resta</strong> (agujero, en rojo). Se mueven, escalan y giran
          con el mouse; flechas para ajustar, Supr para borrar, Ctrl+Z / Ctrl+Y, Ctrl+D duplica.</li>
          <li><strong>Tipo de pieza</strong>: silueta suelta, con base (para pararla en una ranura), con marco (lo que toca
          el marco queda unido) o placa calada (la luz pasa por el dibujo). Vistas «Pieza» (lo que se corta) y
          «Sombra» (cómo se proyecta con una luz).</li>
        </ul>
        <h4 class="guia-h">3 · Cortar en la Cricut</h4>
        <ul class="guia-lista">
          <li>La sección «Para cortar» vectoriza la silueta (un path por pieza, con sus agujeros, en milímetros) y la
          muestra sobre el tapete de 12 × 12". Avisa cuántas piezas sueltas hay y qué detalles son más finos que lo
          que aguanta el vinilo (1,5 mm) o el termoadhesivo (2,5 mm).</li>
          <li>Descargas: <strong>SVG</strong> (Design Space → Upload → Insert → Make It), PNG y, en el panel del docente, el
          <strong>tapete</strong> con todos los diseños marcados acomodados en una sola hoja y el <strong>.zip</strong> con
          un SVG por estudiante. «Espejar» para vinilo termoadhesivo.</li>
          <li>La Cricut sólo recibe trabajos desde Design Space (protocolo cerrado): acá se hace todo el diseño y allá
          sólo se carga el archivo y se corta. El mismo SVG sirve para la láser y la Silhouette.</li>
        </ul>
      `
    },
    {
      id: "galletitas",
      titulo: "Moldes de galletitas",
      html: `
        <p class="guia-p"><strong>galletitas.html</strong> convierte un dibujo vectorial en un <strong>cortante de galletitas</strong>
        listo para la impresora 3D. Se sube un <code>.svg</code> (o una imagen <code>.png</code> / <code>.jpg</code> de trazos
        nítidos), se elige la forma de la galletita y la página arma el molde en 3D: la pared de corte, la pestaña de apoyo,
        el refuerzo y el dibujo como <strong>marcador</strong> que se estampa en la masa. Se descarga el <strong>.stl</strong>
        (o un .3mf de dos colores). Sirve para masa de galletitas, fondant, masa de sal, plastilina y arcilla.</p>
        <h4 class="guia-h">1 · El dibujo</h4>
        <ul class="guia-lista">
          <li>Un SVG con <strong>rellenos</strong> (siluetas, logos, íconos) se usa con sus trazados exactos. Un SVG hecho
          sólo de <strong>líneas</strong> (un contorno a lápiz, letras finas) o una imagen de píxeles se calca con un umbral de
          claro/oscuro. Si al SVG le faltan partes (textos, trazos), «Calcar desde los píxeles» lo dibuja completo.</li>
          <li>Sin un archivo a mano, la grilla de dibujos listos (jengibre, estrella, corazón, árbol…) sirve para probar.</li>
        </ul>
        <h4 class="guia-h">2 · La forma</h4>
        <ul class="guia-lista">
          <li><strong>Libre</strong>: el filo recorre el contorno del dibujo (los agujeros se tapan y las partes cercanas se unen
          con el «suavizado del contorno», que además rellena las hendijas donde la masa se quedaría pegada). Los detalles de
          adentro —ojos, botones, pliegues— quedan como marcador.</li>
          <li><strong>Redonda</strong> o <strong>cuadrada</strong> (con esquinas redondeadas): la galletita tiene esa forma y el
          dibujo entero va marcado en el medio, a un margen de la pared.</li>
          <li>Medidas en milímetros: tamaño de la galletita (70 mm es un buen punto de partida), altura del cortante (15 mm),
          pared de corte (1 mm, dos o tres perímetros de la impresora), pestaña de apoyo (4 mm de ancho, 1,6 mm de grosor) y
          refuerzo al pie de la pared. Sin marcador, la pestaña lleva también un labio interior que la hace más rígida.</li>
        </ul>
        <h4 class="guia-h">3 · El marcador</h4>
        <ul class="guia-lista">
          <li><strong>Por líneas</strong>: los contornos del dibujo como paredes finas (1,2 mm) que marcan la masa; ideal para
          siluetas y logos rellenos. <strong>Por zonas rellenas</strong>: el dibujo tal cual, para dibujos de líneas o cuando se
          quiere hundir una zona entera (se puede engrosar para que las líneas finas se impriman). <strong>Sin marcador</strong>:
          sólo el cortante. La página elige el modo según el SVG, y se puede cambiar.</li>
          <li>El marcador cuelga de una placa que tapa el cortante por arriba. Con el <strong>grosor de la masa</strong> (5 mm) y la
          <strong>profundidad de la marca</strong> (1,5 mm), la página calcula hasta dónde baja: se aprieta hasta tocar la mesa y
          la marca queda a esa profundidad.</li>
          <li>El modelo sale <strong>espejado</strong> para que el dibujo (y cualquier texto) se lea derecho en la galletita; la
          vista «La galletita» muestra cómo va a quedar, y la vista 3D cómo se imprime.</li>
        </ul>
        <h4 class="guia-h">4 · Imprimir y usar</h4>
        <ul class="guia-lista">
          <li>Se imprime apoyado sobre la pestaña, con el filo hacia arriba, sin soportes, con 3 perímetros y capas de 0,2 mm.
          PLA o PETG. Lavar a mano con agua fría; si se quiere extremar la higiene, apoyar un film sobre la masa antes de cortar.</li>
          <li>Estirar la masa al grosor elegido, enharinar el filo y el marcador, apretar parejo hasta la mesa y levantar. Si
          la galletita queda adentro, empujarla con suavidad por el borde.</li>
        </ul>
      `
    },
    {
      id: "moldes",
      titulo: "Moldes para colar",
      html: `
        <p class="guia-p"><strong>moldes.html</strong> convierte un <strong>modelo 3D</strong> (<code>.stl</code> de Tinkercad, de un
        escaneo o bajado de internet; también <code>.obj</code> y <code>.dxf</code>) en un <strong>molde imprimible</strong> para
        reproducirlo en otro material. Inspirado en Meshcast. El modelo tiene que ser una malla cerrada; la página avisa si no lo es.</p>
        <h4 class="guia-h">1 · Los cuatro tipos de molde</h4>
        <ul class="guia-lista">
          <li><strong>Rígido de dos partes</strong> (velas, resina, yeso): dos mitades con el negativo del modelo, partidas por un
          <strong>plano de junta</strong> (vertical adelante/atrás, izquierda/derecha u horizontal, y corrible con el deslizador),
          con <strong>pernos</strong> de alineación en una mitad y bolsillos en la otra, <strong>embudo</strong> de colada en el punto
          más alto, respiradero opcional y <strong>ranuras para gomas</strong> elásticas. La pared puede ser una caja o seguir la
          forma del modelo. Cada mitad sale con la cara de junta apoyada, lista para imprimir sin soportes.</li>
          <li><strong>Abierto de una pieza</strong>: la cavidad queda abierta por arriba. Para modelos con una cara plana
          (posavasos, bandejas, jabones con relieve, placas de yeso), orientados con esa cara hacia arriba.</li>
          <li><strong>Caja para silicona</strong>: la impresora no imprime silicona; imprime la caja con el modelo pegado a la
          base (se puede hundir 1 mm para sellar la unión). Se vierte silicona de dos componentes, cura, se despega la caja y
          queda el molde flexible, que tolera contrasalidas. La página calcula los mililitros de silicona.</li>
          <li><strong>Molde de prensa</strong> (arcilla, jabón en frío, bombas de baño): una <strong>matriz</strong> con la cavidad de
          la mitad de abajo del modelo y un <strong>pistón</strong> con la mitad de arriba en relieve, con boca que sigue la huella
          del modelo, rectangular o redonda, margen, holgura de encastre y agujero eyector.</li>
        </ul>
        <h4 class="guia-h">2 · Medidas y opciones</h4>
        <ul class="guia-lista">
          <li>Escala en %, eje hacia arriba (Z en Tinkercad, Y en Blender) y «dar vuelta». La página muestra las medidas finales.</li>
          <li>Grosor de pared (4 mm), espacio entre el modelo y la pared, holgura de la pieza (para impresoras con exceso) y
          holgura de encastre entre pernos y bolsillos o entre pistón y matriz (0,2 mm; subirla si imprime apretado).</li>
          <li>Detalle rápido / normal / fino: más fino es más fiel y tarda más (el cálculo corre aparte, en un Web Worker, y
          va avisando el progreso).</li>
        </ul>
        <h4 class="guia-h">3 · Imprimir y colar</h4>
        <ul class="guia-lista">
          <li>Un <strong>.stl por parte</strong> (o todas en un .zip), apoyadas como se imprimen. Para velas, PETG antes que PLA (la
          cera caliente ablanda el PLA), 4 perímetros, 20 % de relleno, capas de 0,16 mm.</li>
          <li>Velas: cerrar con gomas o pinzas, pabilo por el embudo, cera tibia, rellenar el rechupe y media hora en la heladera
          para desmoldar. Resina y yeso: desmoldante fino. Silicona: pegar el modelo, verter en hilo fino por una esquina.</li>
          <li>Un molde rígido solo suelta piezas sin <strong>contrasalidas</strong> (partes que se ensanchan hacia adentro de cada
          mitad): para esas formas, el camino es la caja para silicona.</li>
        </ul>
      `
    },
    {
      id: "navidad",
      titulo: "Adornos de Navidad",
      html: `
        <p class="guia-p"><strong>navidad.html</strong> trae dos diseñadores de adornos para la impresora 3D, inspirados en los de
        Meshcast: el <strong>globo redondo personalizado</strong> y el <strong>adorno plano con nombre</strong>. Los dos salen en
        <code>.stl</code> (un color) y <code>.3mf</code> (colores separados para impresoras multicolor o cambio de filamento).</p>
        <h4 class="guia-h">1 · Globo redondo</h4>
        <ul class="guia-lista">
          <li>Forma bola, gota, cebolla o cono; diámetro de 40 a 120 mm; textura lisa, costillas, espiral, facetas u hoyuelos
          (con cantidad y profundidad); un motivo (reno, árbol, estrella, copo, muñeco, jengibre, huella, corazón, campana) y el
          nombre con ocho fuentes, en relieve o grabados. La vista «el frente desenrollado» muestra cómo se envuelve la
          decoración sobre el globo.</li>
          <li>Arriba: cuello para el capuchón metálico común (Ø 14 mm, ajustable) o argolla para colgar. Macizo (sin voladizos,
          el slicer pone el relleno) o hueco con la pared elegida.</li>
          <li>Sale en <strong>dos mitades</strong> (frente y dorso) partidas por un plano vertical, con agujeros para pernos de
          filamento de 1,75 mm cortados a 5,5 mm (tres si es macizo, cuatro si es hueco). Se imprimen con la cara de corte
          apoyada, se alinean con los pernos y se pegan con cianoacrilato en gel. «STL del globo macizo» exporta el globo entero
          para hacerle un molde en «Moldes para colar» (vela de bola o silicona).</li>
          <li>El cálculo corre en un Web Worker con campos de distancia (como los moldes); «Detalle fino» tarda más y deja las
          letras más limpias.</li>
        </ul>
        <h4 class="guia-h">2 · Adorno plano con nombre</h4>
        <ul class="guia-lista">
          <li>Doce siluetas: globo, estrella, corazón, campana, árbol, copo de nieve, jengibre, muñeco de nieve, bota, reno, hueso y
          huella. Altura en mm (80 por defecto; 50–60 para etiquetas de regalo).</li>
          <li>El nombre, de hasta seis líneas (primera línea grande opcional), se achica solo hasta caber dentro de la silueta,
          dejando el borde. Borde realzado, patrón de fondo (puntitos de nieve, estrellitas, rayas de caramelo) que no pisa el
          nombre, y tres formas de colgarlo: argolla para cinta (agujero ajustable), pie para la mesa (base aparte con ranura) o
          bolsillo para un imán de 10 × 2 mm por atrás.</li>
          <li>Avanzado: grosor (2,4 mm), relieve (1 mm), ancho del borde. Colores del adorno, del nombre y del borde para el 3MF;
          con una sola impresora de un color, cambio de filamento a la altura del grosor en el slicer.</li>
          <li>Se imprime plano, con el nombre hacia arriba, sin soportes: capas de 0,2 mm, 3 perímetros, 15–20 % de relleno.</li>
        </ul>
      `
    },
    {
      id: "video",
      titulo: "Video tutorial",
      html: `
        <p class="guia-p">Mirá el paso a paso de cómo subir los cuestionarios a tu plataforma.</p>
        <div class="guia-video">
          <video controls preload="metadata" playsinline>
            <source src="tutorial-subir-cuestionarios.mp4" type="video/mp4">
            Tu navegador no puede reproducir el video. Podés
            <a href="tutorial-subir-cuestionarios.mp4" target="_blank" rel="noopener">descargarlo acá</a>.
          </video>
        </div>
        <p class="guia-p" style="opacity:0.55">¿No se ve el video? Todavía no fue subido al repositorio.
        Colocá tu archivo <code>.mp4</code> con el nombre
        <code>tutorial-subir-cuestionarios.mp4</code> y va a aparecer acá automáticamente.</p>
      `
    },
    {
      id: "faq",
      titulo: "Preguntas frecuentes",
      html: `
        <h4 class="guia-h">¿Se guardan mis preguntas?</h4>
        <p class="guia-p">No se suben a ningún lado. Si querés conservarlas, usá
        <strong>"Guardar borrador .json"</strong> y después <strong>"Importar borrador"</strong> para retomarlas.</p>

        <h4 class="guia-h">Schoology no me muestra las opciones</h4>
        <p class="guia-p">Suele ser por opciones vacías o sin marcar la correcta. Revisá las advertencias
        que aparecen antes de descargar y completá lo que falte.</p>

        <h4 class="guia-h">¿Necesito pagar una IA?</h4>
        <p class="guia-p">No. El asistente IA es opcional y funciona con la versión gratuita de
        ChatGPT, Claude o Gemini. También podés cargar todo a mano.</p>

        <h4 class="guia-h">¿Los simuladores necesitan internet?</h4>
        <p class="guia-p">El de <strong>Scratch no</strong>: el motor oficial vive en la página (salvo que uses
        personajes del catálogo ampliado, que se descargan la primera vez). El de <strong>micro:bit sí</strong>:
        usa el simulador oficial de MakeCode.</p>

        <h4 class="guia-h">¿Mi código de micro:bit se publica en algún lado?</h4>
        <p class="guia-p">Al simular se crea un <strong>enlace compartido anónimo de MakeCode</strong> (lo mismo
        que el botón "Compartir" de MakeCode). No lleva tu nombre ni datos, solo el código de la ficha.</p>

        <h4 class="guia-h">¿Se guardan mis fichas?</h4>
        <p class="guia-p">Se autoguardan en tu navegador mientras trabajás. Para conservarlas o pasarlas a otra
        compu, usá <strong>"Guardar borrador .json"</strong> o <strong>"Copiar como texto"</strong>.</p>

        <h4 class="guia-h">¿Puedo cambiar los colores?</h4>
        <p class="guia-p">Sí, con el selector de temas arriba a la derecha (crema, claro, nocturno, amigable, azul).</p>
      `
    }
  ];

  let raiz = null;

  function construir() {
    if (raiz) return raiz;
    raiz = document.createElement("div");
    raiz.className = "guia-overlay";
    raiz.setAttribute("role", "dialog");
    raiz.setAttribute("aria-modal", "true");
    raiz.setAttribute("aria-label", "Guía de uso");
    raiz.hidden = true;

    const nav = SECCIONES.map((s, i) =>
      `<button class="guia-tab${i === 0 ? " guia-tab--activa" : ""}" data-sec="${s.id}">${s.titulo}</button>`
    ).join("");

    const panes = SECCIONES.map((s, i) =>
      `<section class="guia-pane${i === 0 ? " guia-pane--activa" : ""}" data-pane="${s.id}">${s.html}</section>`
    ).join("");

    raiz.innerHTML = `
      <div class="guia-modal">
        <header class="guia-cabecera">
          <div>
            <div class="guia-eyebrow">// Ayuda</div>
            <h2 class="guia-titulo">Guía de uso</h2>
          </div>
          <button class="guia-cerrar" aria-label="Cerrar guía">✕</button>
        </header>
        <div class="guia-cuerpo">
          <nav class="guia-nav">${nav}</nav>
          <div class="guia-contenido">${panes}</div>
        </div>
      </div>
    `;

    document.body.appendChild(raiz);

    // Cerrar
    raiz.querySelector(".guia-cerrar").addEventListener("click", cerrar);
    raiz.addEventListener("click", (e) => { if (e.target === raiz) cerrar(); });

    // Navegación entre secciones
    raiz.querySelectorAll(".guia-tab").forEach((tab) => {
      tab.addEventListener("click", () => mostrarSeccion(tab.dataset.sec));
    });

    return raiz;
  }

  function mostrarSeccion(id) {
    if (!raiz) return;
    raiz.querySelectorAll(".guia-tab").forEach((t) =>
      t.classList.toggle("guia-tab--activa", t.dataset.sec === id)
    );
    raiz.querySelectorAll(".guia-pane").forEach((p) =>
      p.classList.toggle("guia-pane--activa", p.dataset.pane === id)
    );
    const cont = raiz.querySelector(".guia-contenido");
    if (cont) cont.scrollTop = 0;
  }

  function abrir(seccion) {
    construir();
    raiz.hidden = false;
    document.body.style.overflow = "hidden";
    if (seccion && SECCIONES.some((s) => s.id === seccion)) mostrarSeccion(seccion);
    raiz.querySelector(".guia-cerrar")?.focus();
  }

  function cerrar() {
    if (!raiz) return;
    raiz.hidden = true;
    document.body.style.overflow = "";
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && raiz && !raiz.hidden) cerrar();
  });

  function init() {
    // Delegación: funciona también para botones/enlaces agregados dinámicamente
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-abrir-guia]");
      if (!btn) return;
      e.preventDefault();
      abrir(btn.getAttribute("data-abrir-guia") || null);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Exponer por si se quiere abrir desde otro script
  window.GuiaUso = { abrir, cerrar };
})();
