// Desafíos LEGO de 10 minutos: guías cortas (4 pasos, una sola hoja A4) pensadas
// para que la construcción terminada se evalúe con la cámara (lego-desafios.html).
//
// Cada desafío es una guía en el mismo formato de texto del editor (lego-modelo.js),
// así que también se puede cargar en lego.html como plantilla y retocarla.
// Usan solo ladrillos y placas clásicos, en colores bien distintos entre sí
// (rojo, azul, amarillo, verde, negro): eso ayuda a los chicos a encontrar las
// piezas y a la cámara a reconocer cada parte de la construcción.
//
//  - criterios: lo que mira la evaluación (se imprime en la hoja y va en la
//    consigna que recibe la IA).
//  - prueba: la prueba "de verdad" que hace el equipo al terminar (calidad de la
//    construcción: que aguante, que no se caiga, que quede firme).

export const DESAFIOS_LEGO = [
  {
    id: 'puente',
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
    id: 'grua',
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
    id: 'avion',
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
