// Desafíos LEGO de 10 minutos: guías cortas (4 pasos, una sola hoja A4) pensadas
// para que la construcción terminada se evalúe con la cámara (lego-desafios.html).
//
// Cada desafío es una guía en el mismo formato de texto del editor (lego-modelo.js),
// así que también se puede cargar en lego.html como plantilla y retocarla.
//
// Hay dos juegos:
//  - kit 'nxt': con las vigas técnicas ("palitos" con agujeros) y los pines del
//    kit LEGO Mindstorms NXT. Son MECANISMOS planos, por capas: se arman
//    acostados sobre la mesa, una capa de vigas, los pines y otra capa cruzada.
//    Regla de diseño: donde dos vigas se unen con UN solo pin hay una bisagra
//    (la unión gira); donde tiene que quedar rígido va una PAREJA de vigas
//    pegadas (dos pines, uno en cada viga).
//    Se dibujan "en escuadra" (todas las vigas derechas): esa es la posición
//    en la que se saca la foto para evaluar.
//    Los pines verticales van con "volcado" y corridos 0.1 para quedar
//    centrados en el agujero (medido con el motor de dibujo).
//  - kit 'clasico': con ladrillos y placas comunes, en colores bien distintos.
//
//  - vista: dirección de cámara para dibujar la guía (los modelos planos se
//    entienden mejor mirados desde arriba).
//  - criterios: lo que mira la evaluación (se imprime en la hoja y va en la
//    consigna que recibe la IA).
//  - prueba: la prueba "de verdad" que hace el equipo al terminar (calidad de la
//    construcción: que aguante, que no se deforme, que quede firme).

const VISTA_PLANA = [0.22, 1, 0.42];

export const DESAFIOS_LEGO = [
  {
    id: 'puente',
    kit: 'nxt',
    emoji: '🌉',
    nombre: 'El puente levadizo',
    minutos: 10,
    vista: VISTA_PLANA,
    maquina: 'Palanca con bisagra',
    objetivo: 'Armar un puente levadizo visto de costado: el tablero gira sobre una bisagra en la torre y, al bajar, descansa sobre un tope en el pilar.',
    prueba: 'Levantá el tablero desde la punta libre hasta que quede parado y bajalo: tiene que girar sin trabarse y frenar justo en el tope. Sacudí el puente: la torre y el pilar no se tienen que mover.',
    criterios: [
      'La torre es doble (dos vigas de 7) y está parada sobre la base, en los agujeros 3 y 4.',
      'El pilar es doble (dos vigas de 5) y está en la otra punta de la base.',
      'El tablero (viga de 13) está unido a la torre con UN solo pin: esa es la bisagra.',
      'El tablero queda horizontal, apoyado sobre el pin de tope del pilar.',
      'Torre y pilar están en escuadra con la base (dos pines cada uno).',
    ],
    texto: `titulo: Desafío: el puente levadizo
nivel: Desafío de 10 minutos — kit NXT
descripcion: Un puente levadizo visto de costado, hecho con vigas y pines. Se arma acostado sobre la mesa. El tablero gira sobre un solo pin (la bisagra) y descansa sobre un tope.

=== PASO: La base ===
consigna: Poné la viga de 15 con los agujeros hacia arriba. Clavale 4 pines: en los agujeros 3 y 4, y en los dos últimos (14 y 15).
piezas:
viga 15 gris oscuro en 0 0
pin negro en 2.1 0.1 volcado
pin negro en 3.1 0.1 volcado
pin negro en 13.1 0.1 volcado
pin negro en 14.1 0.1 volcado
notas: Empujá cada pin hasta el tope: tiene que quedar la mitad afuera.

=== PASO: El tablero ===
consigna: Poné la viga de 13 paralela a la base, dejando 2 agujeros libres entre las dos. Clavale un pin en el primer agujero: va a ser la bisagra.
piezas:
viga 13 gris claro en 2 3
pin negro en 2.1 3.1 volcado
notas: El tablero empieza a la altura del agujero 3 de la base.

=== PASO: La torre ===
consigna: Encajá las dos vigas de 7 paradas sobre los pines 3 y 4 de la base. La primera también agarra el pin del tablero.
piezas:
viga 7 gris oscuro en 2 0 nivel 2.5 rotar 90
viga 7 gris oscuro en 3 0 nivel 2.5 rotar 90
notas: Dos pines en la base = torre rígida. Un solo pin en el tablero = bisagra.

=== PASO: El pilar y el tope ===
consigna: Encajá las dos vigas de 5 sobre los últimos pines de la base. En la viga de la punta, clavá un pin desde abajo en el agujero 3: es el tope donde descansa el tablero.
piezas:
viga 5 gris oscuro en 13 0 nivel 2.5 rotar 90
viga 5 gris oscuro en 14 0 nivel 2.5 rotar 90
pin negro en 14.1 2.1 volcado
notas: ¡Listo! Subí y bajá el tablero. Para la foto dejalo bajo, apoyado en el tope.`,
  },
  {
    id: 'grua',
    kit: 'nxt',
    emoji: '🏗️',
    nombre: 'La grúa',
    minutos: 10,
    vista: VISTA_PLANA,
    maquina: 'Palanca con contrapeso',
    objetivo: 'Armar una grúa torre de perfil: la pluma sube y baja sobre una bisagra, lleva un contrapeso atrás y un gancho que cuelga adelante.',
    prueba: 'Subí y bajá la pluma: tiene que girar sobre un solo pin sin que la torre se mueva. Parala y sacudila: la base sigue en escuadra y el gancho cuelga y se balancea.',
    criterios: [
      'La torre es doble: dos vigas de 15 pegadas.',
      'La base (viga de 9) cruza el pie de la torre y la toma con dos pines: queda en escuadra.',
      'La pluma (viga de 13) está unida a la punta de la torre con UN solo pin (bisagra): 2 agujeros hacia atrás y 10 hacia adelante.',
      'El contrapeso (viga de 3) está encima de la parte de atrás de la pluma, con dos pines.',
      'El gancho (viga de 5) cuelga del último agujero de la pluma con un solo pin.',
    ],
    texto: `titulo: Desafío: la grúa
nivel: Desafío de 10 minutos — kit NXT
descripcion: Una grúa torre vista de perfil, hecha con vigas y pines. Se arma acostada sobre la mesa. La pluma sube y baja sobre una bisagra, tiene contrapeso y un gancho que se balancea.

=== PASO: La torre ===
consigna: Poné las dos vigas de 15 juntas, con los agujeros hacia arriba. Clavá 2 pines en una punta (el pie) y 1 solo pin en la otra punta (la bisagra de la pluma).
piezas:
viga 15 gris claro en 4 0 rotar 90
viga 15 gris claro en 5 0 rotar 90
pin negro en 4.1 0.1 volcado
pin negro en 5.1 0.1 volcado
pin negro en 5.1 14.1 volcado
notas: El pin solo va en la viga de adelante (del lado hacia donde va a apuntar la pluma).

=== PASO: La base ===
consigna: Encajá la viga de 9 cruzada sobre los dos pines del pie: tiene que agarrar las dos vigas de la torre.
piezas:
viga 9 gris oscuro en 0 0 nivel 2.5
notas: Con dos pines la base no gira: queda en escuadra.

=== PASO: La pluma y el contrapeso ===
consigna: Encajá la viga de 13 en el pin de arriba por su agujero 3: quedan 2 agujeros hacia atrás. En esos 2 agujeros clavá 2 pines y encajales encima la viga de 3.
piezas:
viga 13 gris oscuro en 3 14 nivel 2.5
pin negro en 3.1 14.1 nivel 2.5 volcado
pin negro en 4.1 14.1 nivel 2.5 volcado
viga 3 gris claro en 3 14 nivel 5
notas: La pluma tiene un solo pin con la torre: por eso sube y baja. El contrapeso tapa la bisagra.

=== PASO: El gancho ===
consigna: Clavá un pin en el último agujero de la pluma y colgale la viga de 5 por una de sus puntas.
piezas:
pin negro en 15.1 14.1 nivel 2.5 volcado
viga 5 gris claro en 15 10 nivel 5 rotar 90
notas: ¡Grúa lista! Para la foto dejá la pluma horizontal y el gancho colgando derecho.`,
  },
  {
    id: 'pinza',
    kit: 'nxt',
    emoji: '🦞',
    nombre: 'La pinza extensible',
    minutos: 10,
    vista: VISTA_PLANA,
    maquina: 'Tijeras encadenadas',
    objetivo: 'Armar una pinza que se estira y se encoge: tres tijeras (cruces de vigas) encadenadas, todas con bisagras.',
    prueba: 'Agarrá las dos puntas de un extremo y cerralas como una tijera: la pinza se tiene que estirar entera. Abrilas: se encoge. Probá agarrar un lápiz con la otra punta.',
    criterios: [
      'Hay tres cruces: cada una son dos vigas de 9 unidas por el agujero del medio (el 5).',
      'Las cruces están encadenadas por las puntas: cada unión es un solo pin.',
      'Están los 7 pines: 3 en los centros y 4 en las puntas.',
      'Las vigas de abajo van todas para un lado y las de arriba todas para el otro.',
      'Al cerrar un extremo, toda la pinza se estira sin trabarse.',
    ],
    texto: `titulo: Desafío: la pinza extensible
nivel: Desafío de 10 minutos — kit NXT
descripcion: Una pinza que se estira y se encoge, hecha con seis vigas de 9 y siete pines. Son tres tijeras encadenadas: todas las uniones son bisagras. Se arma acostada sobre la mesa.

=== PASO: La primera cruz ===
consigna: Clavá un pin en el agujero del medio (el 5) de una viga de 9 y encajale otra viga de 9 cruzada, también por su agujero 5.
piezas:
viga 9 gris claro en 0 4
pin negro en 4.1 4.1 volcado
viga 9 gris oscuro en 4 0 nivel 2.5 rotar 90
notas: Es una tijera: la viga de abajo acostada y la de arriba cruzada.

=== PASO: La segunda cruz ===
consigna: Armá otra cruz igual y encadenala: la punta de cada viga de abajo se une con la punta de una viga de arriba, con un pin.
piezas:
viga 9 gris claro en 4 8
pin negro en 8.1 4.1 volcado
pin negro en 4.1 8.1 volcado
pin negro en 8.1 8.1 volcado
viga 9 gris oscuro en 8 4 nivel 2.5 rotar 90
notas: Entre las dos cruces se forma un cuadrado. Las vigas de abajo nunca se tocan entre sí.

=== PASO: La tercera cruz ===
consigna: Repetí una vez más: otra cruz, encadenada a la segunda por las dos puntas.
piezas:
viga 9 gris claro en 8 12
pin negro en 12.1 8.1 volcado
pin negro en 8.1 12.1 volcado
pin negro en 12.1 12.1 volcado
viga 9 gris oscuro en 12 8 nivel 2.5 rotar 90
notas: ¡Lista! Cerrá un extremo y mirá cómo se estira. Para la foto dejala en escuadra, como en el dibujo.`,
  },
  {
    id: 'limpia',
    kit: 'nxt',
    emoji: '🚗',
    nombre: 'El limpiaparabrisas',
    minutos: 10,
    vista: VISTA_PLANA,
    maquina: 'Paralelogramo articulado',
    objetivo: 'Armar un limpiaparabrisas doble: al mover la barra, las dos escobillas barren juntas y siempre paralelas.',
    prueba: 'Sostené la base con una mano y empujá la barra de un lado al otro: las dos escobillas se tienen que mover a la vez, siempre paralelas, sin trabarse.',
    criterios: [
      'Las dos escobillas (vigas de 9) nacen de la base, separadas por 5 agujeros libres.',
      'Cada escobilla tiene dos pines: uno en la base (agujero 1) y otro en la barra (agujero 4).',
      'La barra (viga de 11) une las dos escobillas y sobresale hacia un costado como manija.',
      'Las cuatro uniones son bisagras de un solo pin: forman un paralelogramo.',
      'Las escobillas quedan paralelas en cualquier posición.',
    ],
    texto: `titulo: Desafío: el limpiaparabrisas
nivel: Desafío de 10 minutos — kit NXT
descripcion: Un limpiaparabrisas doble hecho con vigas y pines: cuatro bisagras que forman un paralelogramo. Al mover la barra, las dos escobillas barren juntas. Se arma acostado sobre la mesa.

=== PASO: La base y la barra ===
consigna: Poné la viga de 13 (la base) y, paralela, la viga de 11 (la barra), dejando 2 agujeros libres entre las dos. En cada una clavá 2 pines, uno arriba del otro.
piezas:
viga 13 gris oscuro en 0 0
viga 11 gris oscuro en 2 3
pin negro en 2.1 0.1 volcado
pin negro en 8.1 0.1 volcado
pin negro en 2.1 3.1 volcado
pin negro en 8.1 3.1 volcado
notas: En la base, los pines van en los agujeros 3 y 9. En la barra, en el 1 y el 7.

=== PASO: La primera escobilla ===
consigna: Encajá una viga de 9 parada sobre los dos pines de la izquierda: el de la base en su agujero 1 y el de la barra en su agujero 4.
piezas:
viga 9 gris claro en 2 0 nivel 2.5 rotar 90
notas: Cada pin es una bisagra: la escobilla puede inclinarse.

=== PASO: La segunda escobilla ===
consigna: Hacé lo mismo con la otra viga de 9 sobre los dos pines de la derecha.
piezas:
viga 9 gris claro en 8 0 nivel 2.5 rotar 90
notas: ¡Listo! Mové la barra y mirá cómo barren. Para la foto dejá las escobillas bien derechas.`,
  },
  {
    id: 'puente-ladrillos',
    kit: 'clasico',
    emoji: '🌉',
    nombre: 'El puente',
    minutos: 10,
    objetivo: 'Armar un puente con dos pilares, tablero y barandas, que deje pasar un autito por debajo.',
    prueba: 'Apoyá una goma o un sacapuntas en el medio del tablero: el puente tiene que aguantar sin desarmarse.',
    criterios: [
      'Los dos pilares rojos tienen la misma altura (2 ladrillos cada uno).',
      'El tablero azul apoya sobre los dos pilares y queda derecho.',
      'Las dos barandas amarillas están una a cada lado del tablero.',
      'Los cuatro faroles verdes están en las cuatro esquinas.',
      'Todas las piezas están bien apretadas: no quedan huecos entre ladrillos.',
    ],
    texto: `titulo: Desafío: el puente
nivel: Desafío de 10 minutos
descripcion: Un puente con dos pilares, tablero y barandas. Tiene que quedar firme y dejar pasar un autito por debajo.

=== PASO: Los dos pilares ===
consigna: Armá dos pilares iguales: cada uno son dos ladrillos rojos, uno arriba del otro. Dejá 4 studs libres entre los pilares.
piezas:
ladrillo 2x4 rojo en 0 0 rotar 90
ladrillo 2x4 rojo en 6 0 rotar 90
ladrillo 2x4 rojo en 0 0 nivel 3 rotar 90
ladrillo 2x4 rojo en 6 0 nivel 3 rotar 90
notas: Si los pilares no miden lo mismo, el puente queda torcido.

=== PASO: El tablero ===
consigna: Uní los pilares con las dos placas azules largas, una al lado de la otra. Cada placa tiene que agarrar los dos pilares.
piezas:
placa 2x8 azul en 0 0 nivel 6
placa 2x8 azul en 0 2 nivel 6
notas: El tablero es el piso del puente: por ahí cruzan los autos.

=== PASO: Las barandas ===
consigna: Poné una baranda amarilla en cada borde del tablero, dejando libre un stud en cada punta.
piezas:
ladrillo 1x6 amarillo en 1 0 nivel 7
ladrillo 1x6 amarillo en 1 3 nivel 7
notas: Las barandas además hacen más fuerte el tablero.

=== PASO: Los faroles ===
consigna: Terminá con un farol verde en cada una de las cuatro esquinas.
piezas:
ladrillo 1x1 verde en 0 0 nivel 7
ladrillo 1x1 verde en 7 0 nivel 7
ladrillo 1x1 verde en 0 3 nivel 7
ladrillo 1x1 verde en 7 3 nivel 7
notas: ¡Puente listo! Hacé la prueba de carga y sacale la foto.`,
  },
  {
    id: 'grua-ladrillos',
    kit: 'clasico',
    emoji: '🏗️',
    nombre: 'La grúa',
    minutos: 10,
    objetivo: 'Armar una grúa torre con base, torre, pluma, contrapeso y carga, que se mantenga parada sola.',
    prueba: 'Soltá la grúa sobre la mesa y empujá apenas la punta de la pluma: no se tiene que volcar ni desarmar.',
    criterios: [
      'La base negra es ancha y la torre amarilla sale del centro.',
      'La torre tiene 4 ladrillos amarillos, bien derecha (no torcida).',
      'La pluma roja queda horizontal, con el lado largo hacia adelante.',
      'El contrapeso azul está arriba de la pluma, en la punta de atrás.',
      'La carga verde cuelga debajo de la punta de adelante de la pluma.',
      'La grúa se mantiene parada sola.',
    ],
    texto: `titulo: Desafío: la grúa
nivel: Desafío de 10 minutos
descripcion: Una grúa torre con su pluma, el contrapeso y la carga colgando. Tiene que mantenerse parada sola, sin volcarse.

=== PASO: La base ===
consigna: Juntá los dos ladrillos negros, uno al lado del otro, para hacer una base cuadrada bien ancha.
piezas:
ladrillo 2x4 negro en 0 0
ladrillo 2x4 negro en 0 2
notas: Una base ancha y pesada evita que la grúa se vuelque.

=== PASO: La torre ===
consigna: Apilá los cuatro ladrillos amarillos en el centro de la base. El primero une los dos ladrillos negros.
piezas:
ladrillo 2x2 amarillo en 1 1 nivel 3
ladrillo 2x2 amarillo en 1 1 nivel 6
ladrillo 2x2 amarillo en 1 1 nivel 9
ladrillo 2x2 amarillo en 1 1 nivel 12
notas: Apretá bien cada ladrillo: la torre tiene que quedar derecha.

=== PASO: La pluma ===
consigna: Apoyá la placa roja larga arriba de la torre: tres studs hacia atrás y tres hacia adelante. Trabala con el ladrillo amarillo de la cabina.
piezas:
placa 2x8 rojo en -2 1 nivel 15
ladrillo 2x2 amarillo en 1 1 nivel 16
notas: La pluma es el brazo de la grúa. La cabina la aprieta contra la torre.

=== PASO: El contrapeso y la carga ===
consigna: El contrapeso azul va arriba de la pluma, en la punta de atrás. La carga verde se engancha por debajo, en la punta de adelante.
piezas:
ladrillo 2x2 azul en -2 1 nivel 16
ladrillo 2x2 verde en 4 1 nivel 12
notas: El contrapeso equilibra la carga. ¡Grúa lista! Hacé la prueba y sacale la foto.`,
  },
  {
    id: 'avion-ladrillos',
    kit: 'clasico',
    emoji: '✈️',
    nombre: 'El avión',
    minutos: 10,
    objetivo: 'Armar un avión con alas, motores, fuselaje, cola y cabina, simétrico y bien firme.',
    prueba: 'Levantá el avión agarrándolo del fuselaje y hacelo "volar" una vuelta: no se le tiene que caer ninguna pieza.',
    criterios: [
      'Las alas rojas cruzan el avión y sobresalen igual de los dos lados.',
      'Hay un motor negro debajo de cada ala.',
      'El fuselaje azul va arriba de las alas, centrado.',
      'La cola tiene el alerón rojo y el timón amarillo, en la parte de atrás.',
      'La cabina verde y el parabrisas amarillo están adelante.',
      'El avión es simétrico: mirado desde arriba, los dos lados son iguales.',
    ],
    texto: `titulo: Desafío: el avión
nivel: Desafío de 10 minutos
descripcion: Un avión con alas, dos motores, cola y cabina. Tiene que quedar simétrico y aguantar un vuelo de prueba sin perder piezas.

=== PASO: Los motores y las alas ===
consigna: Poné los dos motores negros en la mesa, separados por 2 studs, y unilos por arriba con la placa roja larga: son las alas.
piezas:
ladrillo 2x2 negro en 3 -2
ladrillo 2x2 negro en 3 2
placa 2x8 rojo en 3 -3 nivel 3 rotar 90
notas: Las alas tienen que sobresalir lo mismo de cada lado.

=== PASO: El fuselaje ===
consigna: El ladrillo azul largo es el cuerpo del avión: va cruzado arriba de las alas, justo en el centro.
piezas:
ladrillo 2x8 azul en 0 0 nivel 4
notas: Contá los studs: tienen que quedar 3 libres adelante y 3 atrás de las alas.

=== PASO: La cola ===
consigna: En la punta de atrás, poné la placa roja cruzada (el alerón) y arriba el ladrillo amarillo (el timón).
piezas:
placa 2x4 rojo en 0 -1 nivel 7 rotar 90
ladrillo 2x2 amarillo en 0 0 nivel 8
notas: La cola mantiene derecho al avión cuando vuela.

=== PASO: La cabina ===
consigna: Adelante va la cabina verde y, en la punta, el parabrisas amarillo en pendiente.
piezas:
ladrillo 2x2 verde en 4 0 nivel 7
pendiente 2x2 amarillo en 6 0 nivel 7 rotar 270
notas: ¡Avión listo! Hacé el vuelo de prueba y sacale la foto.`,
  },
];

export function desafioPorId(id) {
  return DESAFIOS_LEGO.find(d => d.id === id) || null;
}
