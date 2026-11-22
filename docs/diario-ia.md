# Diario de uso de IA · Tiny Racers

## Fase 01 · 18 de noviembre de 2026

### Primer prompt

Se transcribe el encargo inicial para conservar el contexto del proyecto:

> Quiero desarrollar un videojuego web llamado **Tiny Racers** para mi proyecto de clase DevChallenge3.
>
> Será un juego de carreras multijugador inspirado en el ambiente de Sugar Rush de ¡Rompe Ralph!, pero con circuitos, coches y gráficos originales.
>
> **Estética:** pixel art retro de 16 bits, mundo de caramelos, colores pastel, carreteras de galleta y pequeños karts.
>
> Utilizaremos HTML, CSS, JavaScript y Canvas 2D. Más adelante incorporaremos Node.js, Express y Socket.IO para el multijugador.
>
> **Primera tarea:**
>
> 1. Analiza la carpeta actual del proyecto.
> 2. Propón una estructura de archivos sencilla.
> 3. Inicializa Git si todavía no está configurado.
> 4. Crea una pantalla inicial con el título Tiny Racers y un botón de jugar.
> 5. Crea un circuito sencillo visto desde arriba.
> 6. Añade un kart que podamos controlar con WASD o las flechas.
> 7. Explica cómo ejecutar y probar el proyecto.
>
> No implementes todavía el multijugador ni funcionalidades adicionales.
>
> Crea también un archivo `docs/diario-ia.md` donde documentes este primer prompt, los archivos generados, las decisiones técnicas y las pruebas pendientes.
>
> Antes de modificar archivos existentes, comprueba su contenido para no sobrescribir trabajo anterior.
>
> Quiero avanzar por fases y entender el código que estamos desarrollando.

### Inspección inicial

- Se comprobó la carpeta de trabajo incluyendo archivos ocultos: estaba vacía.
- Se buscó `AGENTS.md` en el proyecto y sus directorios ascendentes: no se encontró.
- `git status` y `git rev-parse` confirmaron que no existía un repositorio.
- Se ejecutó `git init -b main`. No se creó un remoto ni un commit.
- No había archivos previos que sobrescribir. Antes de futuras modificaciones se deberá leer su contenido.

### Archivos generados

| Archivo | Responsabilidad |
| --- | --- |
| `index.html` | Estructura accesible, pantalla inicial, botón de jugar, canvas e instrucciones. |
| `css/styles.css` | Paleta pastel, tipografía del sistema, bordes retro y distribución adaptable. |
| `js/track.js` | Circuito entre dos elipses, detección de carretera y decoraciones originales. |
| `js/game.js` | Kart, teclado, aceleración, frenado, giro y renderizado. |
| `.gitignore` | Excluir dependencias futuras, secretos y archivos temporales. |
| `README.md` | Ejecución, controles, estructura, explicación del código y pruebas manuales. |
| `docs/diario-ia.md` | Este registro del trabajo asistido por IA. |

### Decisiones técnicas

- **Sin dependencias ni compilación:** HTML, CSS y JavaScript nativos; se puede abrir `index.html` directamente o usar un servidor estático.
- **Separar escenario y conducción:** dos scripts pequeños, cargados en orden con `defer`. Se usa un único objeto global, `TinyRacersTrack`, para compartir el escenario; el resto queda encerrado en funciones.
- **Canvas de 480 × 300:** paisaje dibujado en bloques y escalado sin suavizado. El kart usa rectángulos y rotación de Canvas. Es una estética inspirada en 16 bits, sin emular una consola real.
- **Arte original:** sin imágenes, fuentes externas, personajes o recursos de Sugar Rush. Circuito denominado Valle de Vainilla, con pista de galleta, bordes de glaseado, obleas y caramelos geométricos.
- **Geometría compartida:** la misma función `isRoad` sirve para dibujar la carretera y calcular la ralentización fuera de ella.
- **Conducción relativa al kart:** acelerar/frenar y girar; aceleración gradual, rozamiento y marcha atrás. Las constantes de `physics` permiten estudiar y ajustar el comportamiento.
- **Tiempo real:** `requestAnimationFrame` con delta de tiempo y límite de 0,05 s para evitar grandes saltos después de una interrupción.
- **Fondo precalculado:** un canvas auxiliar evita redibujar todos los píxeles del mapa en cada fotograma.
- **Foco y teclado:** botón nativo utilizable con teclado, foco al jugar y prevención del scroll solo mientras se conduce. Al perder el foco se vacían las teclas y se detiene el kart.
- **Alcance de esta fase:** un jugador local, un circuito, un kart. Sin red, rivales, vueltas, cronómetro, audio ni controles táctiles. Los elementos del jardín son decorativos.

### Pruebas realizadas

- `node --check js/track.js` y `node --check js/game.js`: sin errores de sintaxis. Node solo se utilizó como herramienta de verificación; no es una dependencia del juego.
- Servidor estático local con Python: HTTP 200 para `index.html`, los dos scripts y la hoja de estilos.
- 14 comprobaciones de comportamiento con Node y un DOM/Canvas simulado: reposo antes de jugar; geometría de la carretera; inicio y foco; aceleración con W y ↑; giro simultáneo con D/→ y A/←; ausencia de giro en parado; rozamiento al soltar; frenado y marcha atrás con S/↓; giro en reversa; ralentización en césped; límites del escenario; limpieza del teclado al perder foco/ocultar la pestaña; teclas ignoradas sin foco; desplazamiento comparable a 30, 60 y 120 FPS.
- La simulación ejecutó los scripts reales y comprobó sus posiciones de dibujo; no sustituye una partida en un navegador real. Se ejecutó desde la terminal, sin añadir dependencias o archivos de pruebas al proyecto.
- Se intentó revisar la interfaz en navegador. La vista integrada no estaba disponible y Computer Use se detuvo porque no pudo determinar con suficiente confianza la URL actual de Chrome. No se pudo completar la comprobación visual ni la consola del navegador.

### Pruebas pendientes

- Realizar una vuelta completa y valorar comodidad del giro y anchura de la pista.
- Verificar visualmente pantalla inicial, botón de jugar, renderizado y ausencia de errores en la consola de un navegador real.
- Revisar manualmente la marcha atrás y la recuperación de foco al cambiar de ventana.
- Probar con teclado en Chrome, Firefox y Edge.
- Comprobar el aspecto con distintas escalas de pantalla y resoluciones; en móvil solo se adapta la presentación.
- Revisar contraste, navegación con Tab y lectura de las instrucciones con un lector de pantalla. Canvas no ofrece una alternativa jugable no visual en esta fase.

### Próxima fase

Esperar a concretar el siguiente encargo con el alumno. Node.js, Express y Socket.IO quedan para más adelante.

## Revisión de colisiones tras las pruebas manuales · 18 de noviembre de 2026

### Resultados comunicados por el alumno

Las pruebas manuales de la fase 1 confirmaron el funcionamiento de la pantalla inicial, el botón JUGAR, el circuito de caramelos, la visualización del kart y los controles de aceleración, frenado y giro. Se solicita corregir el cruce de los límites exteriores e interiores del circuito, manteniendo la posibilidad de girar y retroceder tras chocar.

### Diagnóstico y cambios realizados

- Se leyó el contenido de `js/track.js`, `js/game.js` y este diario antes de modificarlos. Los archivos ya estaban preparados en el índice de Git; se conservó ese estado sin añadir los nuevos cambios al índice.
- Antes, `isRoad` únicamente activaba la ralentización en el césped. El único límite que detenía el kart era el rectángulo del canvas.
- En `js/track.js` se añadió `canPlaceKart(x, y, halfSize)`. Comprueba una caja de 26 × 26 píxeles que cubre el cuerpo y las ruedas del kart en cualquier orientación. Su esquina más alejada debe estar dentro de la elipse exterior y su punto más próximo al centro debe estar fuera de la elipse interior. Así se comprueba el espacio del vehículo, no solo su centro; la caja fija deja margen para girar sin penetrar los bordes.
- En `js/game.js` se calcula la siguiente posición antes de aplicarla. Si la caja cabe en la carretera, se acepta el movimiento; si cruza un límite, se conserva la última posición válida y se pone la velocidad a cero.
- Se añadió el estado `touchingBoundary` para permitir girar estando detenido contra un borde. La marcha atrás sigue disponible con S/↓; cuando vuelve a avanzar por una posición válida, recupera el comportamiento habitual de giro.
- Se sustituyeron la ralentización en césped y el límite del canvas por las colisiones con la carretera. Se mantienen el dibujo, las teclas y los demás ajustes de conducción. No se añadieron nuevas funcionalidades ni dependencias.

### Verificación de esta revisión

- `node --check` para ambos scripts: sin errores de sintaxis. `git diff --check`: sin errores de espacios.
- Nueve grupos de comprobaciones con los scripts reales y DOM/Canvas simulado: espacio completo del kart; 64 choques repartidos entre los dos bordes; giro estando parado tras chocar y salida hacia delante; colisiones marcha atrás y recuperación; 12.000 pasos combinando aceleración, reversa y giro con el intervalo máximo de 0,05 s; equivalencia entre WASD y flechas; rozamiento y giro normal; colisión y recuperación a 30/60/120 FPS; muestreo independiente de puntos de las cajas aceptadas.
- Todas las comprobaciones finales pasaron. La simulación no añade archivos ni dependencias al proyecto y no sustituye una partida real.
- La verificación de esta corrección en navegador queda pendiente, tal como se solicita.

### Pruebas pendientes en navegador

- Chocar contra los límites exterior e interior, tanto de frente como en diagonal, a lo largo del circuito.
- Mantener el acelerador contra un borde y confirmar que el kart no lo atraviesa ni queda visualmente fuera de la carretera.
- Soltar el acelerador después del choque y girar con A/D o ←/→ sin que el kart se desplace.
- Retroceder con S/↓ después de chocar y continuar conduciendo; comprobar también colisiones circulando marcha atrás.
- Completar una vuelta usando WASD y otra con las flechas, revisando curvas y ausencia de bloqueos.

## Fase 02 · 22 de noviembre de 2026

### Encargo y punto de partida

El usuario confirma que la fase 1 ya está probada y funciona. Solicita implementar esta fase sobre el proyecto actual:

> 1. Añade al menos 3 circuitos cerrados con trazados diferentes y elige uno al azar al comenzar cada carrera.
> 2. Añade una línea de meta y puntos de control que deban recorrerse en orden.
> 3. Muestra un contador de vueltas y termina la carrera al completar 3 vueltas válidas.
> 4. Evita sumar vueltas cruzando repetidamente la meta sin recorrer los puntos de control.
> 5. Añade un botón para volver a jugar.
> 6. Conserva la estética de caramelos en pixel art y los controles actuales.
> 7. Actualiza README.md y docs/diario-ia.md con los cambios y las pruebas realmente realizadas.
>
> Mantén el código sencillo y legible para una estudiante de DAM. Limita los cambios a esta fase.
>
> Al terminar, explica cómo probar cada función y señala cualquier comprobación pendiente.

Se leyeron los archivos actuales antes de modificarlos y se comprobó que no había cambios locales previos en `git status --short`. La revisión de colisiones de la fase 1 ya estaba incorporada: los bordes detienen el kart y permiten girar y retroceder. El README todavía describía ralentización en césped; se corrigió para reflejar el funcionamiento vigente. También se eliminó una línea residual con caracteres NUL al final del README al actualizarlo.

### Cambios y decisiones

- `js/track.js`: tres trazados cerrados originales: Valle de Vainilla (óvalo), Curvas de Fresa (rectángulo con esquinas diagonales) y Lazo de Chicle (curva hacia el interior). Cada uno se representa mediante puntos unidos por segmentos, incluido el cierre entre último y primero. El óvalo usa 48 puntos; los otros dos usan listas explícitas.
- Se sustituyó la geometría exclusiva de dos elipses por distancia a los segmentos. La pista ocupa 35 píxeles a cada lado de la línea central. El dibujo y las colisiones usan los mismos datos. La colisión reserva un círculo que cubre la caja del kart, lo que impide salir de la carretera en cualquier orientación. Se conservan el bloqueo del desplazamiento y la recuperación tras chocar.
- `randomTrack()` usa `Math.random()` en cada inicio y reinicio. El mapa de la pantalla inicial es una vista previa; JUGAR hace un sorteo nuevo. Se permiten repeticiones, como corresponde a sorteos independientes.
- Meta a cuadros y tres controles numerados distribuidos a lo largo del circuito. Las flechas indican el sentido de cruce y el próximo control cambia de color. Se conservan galleta, glaseado, caramelos originales, bloques de píxeles y resolución de 480 × 300. La decoración interior se dibuja solo si tiene espacio respecto a la carretera.
- Nuevo `js/race.js`: separa las reglas de carrera del teclado y del dibujo. Comprueba la intersección del desplazamiento del centro del kart con cada marca y su sentido. La intersección debe quedar dentro de la anchura de la pista; no basta con acercarse a la meta ni cruzar su prolongación.
- La secuencia válida es 1 → 2 → 3 → META. Un cruce inverso o fuera de orden reinicia el progreso de controles de esa vuelta, conservando las vueltas anteriores. El primer paso por meta al salir no cuenta. La carrera finaliza exactamente en tres vueltas válidas y después no acepta más progreso.
- `js/game.js`: integra las reglas, actualiza nombre y contadores y detiene el kart y `requestAnimationFrame` al terminar. VOLVER A JUGAR sortea un mapa y restablece posición, orientación, velocidad, teclas, colisión, tiempo de fotograma, controles y vueltas. El botón final recibe el foco; al reiniciar vuelve al canvas. No se cambiaron las teclas ni las constantes de conducción.
- `index.html` y `css/styles.css`: barra de progreso, pantalla de llegada, botón de repetición, instrucciones de vuelta válida y etiquetas de fase 2. Los contadores tienen anuncio accesible con `aria-live`; Canvas sigue sin alternativa jugable no visual.
- Nuevo `tests/phase2.cjs`: comprobaciones reproducibles con `node:assert`, `node:vm` y DOM/Canvas simulado, sin instalar paquetes. No es una dependencia del juego.
- `README.md`: ejecución, reglas, explicación de archivos, pasos para comprobar cada función y límites de las pruebas.
- No se añadieron red, rivales, cronómetro, audio ni controles táctiles. No se creó un commit ni se publicó el proyecto.

### Pruebas realmente realizadas

- `node --check js/track.js`, `node --check js/race.js` y `node --check js/game.js`: sin errores de sintaxis.
- `node tests/phase2.cjs`: todos los grupos pasaron para los tres circuitos. Se comprobaron:
  - Los tres resultados del sorteo con valores de azar fijados. Esto verifica que los tres mapas son seleccionables; no mide la distribución estadística de `Math.random()`.
  - Posición inicial válida y recorrido completo de la línea central en pasos de 3 píxeles, con espacio de colisión y muestras de nueve puntos de la caja del kart. Muestreo adicional de posiciones en una cuadrícula de 12 píxeles, incluyendo zonas próximas a los bordes; todas las cajas aceptadas tienen sus nueve muestras en carretera. Rechazo de posiciones en el jardín y fuera del mapa.
  - Tres vueltas continuas mediante posiciones de `pointAt`, comprobando en cada paso cuántas vueltas corresponden. La salida no suma vuelta, se llega a tres y el resultado queda congelado.
  - Veinte idas y vueltas sobre meta sin puntuar; dos recorridos completos en sentido contrario sin puntuar; controles saltados o cruzados en orden incorrecto; cruce por la prolongación exterior de una marca; oscilación sobre un control; retroceso por un control tras completar los tres; reposo en una línea sin cruce. Solo las secuencias válidas suman vueltas.
  - Ejecución de `game.js` real con DOM/Canvas simulado: reposo previo a JUGAR, foco en canvas, un solo bucle incluso pulsando JUGAR dos veces, aceleración con W y ↑, parada al perder foco y visibilidad, e ignorar teclas fuera del canvas.
  - Llegada, pantalla final, contador 3/3, foco en el botón y parada del bucle en cada mapa. Para este grupo se preparó el estado con dos vueltas y los controles completados; después se condujo con la física real hasta cruzar meta. El recorrido completo de las tres vueltas se probó por separado en las reglas, no conduciendo con teclado.
  - Reinicio en cada mapa: vuelta 0, siguiente control 1, resultado oculto, velocidad y teclas vacías; segunda llegada para comprobar que el ciclo se puede repetir.
- `git diff --check`: sin errores de espacios. Git muestra avisos de conversión LF/CRLF propios de la configuración de Windows.

Las pruebas simulan eventos y registran llamadas de dibujo; no renderizan una página en un navegador ni sustituyen una partida real. No se afirma haber revisado visualmente la interfaz, los giros o la consola. La confirmación del usuario corresponde a la fase 1, no a los nuevos circuitos de esta fase.

### Comprobaciones pendientes

- Abrir `index.html` en un navegador real y comprobar pantalla inicial, nombre del mapa, marcas, flechas, contadores, pantalla final y botón. Revisar la consola y la carga de recursos.
- Conducir tres vueltas válidas en cada mapa con teclado, especialmente las esquinas de Fresa y la curva interior de Chicle. Valorar anchura, claridad de marcas y comodidad de giro. La continuidad geométrica está probada, la comodidad no.
- Probar manualmente los bordes interiores/exteriores, giro y marcha atrás tras chocar en los tres trazados.
- Repetir los intentos de sumar vueltas oscilando sobre meta o un control y recorrer un mapa en sentido contrario; contrastar con los resultados automáticos.
- Completar la carrera, mantener una tecla al terminar y reiniciar con ratón y con Enter: verificar en navegador que no se heredan velocidad ni teclas y que el foco funciona.
- Revisar Chrome, Firefox y Edge; tamaños de ventana y escalas de pantalla; lectura de contadores, contraste y navegación con Tab. En móvil solo se adapta la presentación.

Los pasos detallados para ejecutar estas comprobaciones están en README.md.

## Ajuste de los límites laterales · 22 de noviembre de 2026

- Petición: «Haz los límites de los lados más finos».
- Se redujo el borde visual de glaseado de 4 a 2 píxeles en `js/track.js`.
- Se redujo `collisionHalfSize` de 13 a 10 en `js/game.js`: el radio reservado pasa de unos 18,4 a 14,1 píxeles, permitiendo acercar más el kart a ambos bordes. El cuerpo y las ruedas siguen cubiertos por el círculo de colisión.
- Se ajustaron las comprobaciones geométricas existentes al nuevo tamaño y se actualizó README.md.
- Pruebas realizadas: sintaxis de `game.js` y `track.js`, `git diff --check` y `node tests/phase2.cjs`; todas pasaron, incluida la ejecución final de la batería con el tamaño actualizado.
- Pendiente: comprobar visualmente en navegador el borde más fino y conducir junto a ambos laterales en los tres mapas.

## Corrección: obstáculos y campeonato de tres rondas · 22 de noviembre de 2026

### Petición y alcance

El usuario solicita obstáculos físicos de temática dulce, trazados con curvas cerradas, chicanes, rectas y estrechamientos, y un campeonato de tres rondas con circuitos y distribuciones de obstáculos diferentes. La dificultad debe aumentar; se deben mostrar ronda y nombre de pista y conservar los puntos al cambiar de circuito, reiniciando solo la carrera. Se mantienen el jugador local, WASD/flechas, las vueltas válidas y la estética pixel art.

Se leyeron los archivos actuales y se preservaron los cambios existentes, incluido el texto de marca de la pantalla. Este encargo sustituye el sorteo independiente de la revisión anterior por tres pistas en orden fijo de dificultad. No se añadieron más puntos de control ni teclas.

### Implementación

- `js/track.js`: se rediseñaron las tres geometrías: Valle de Vainilla, Horquillas de Cacao y Fábrica de Galletas. Comparten un canvas de 720 × 450 para disponer de más espacio, manteniendo proporción y estilo. Se conservó el borde visual de 2 píxeles y el radio del kart de unos 14 píxeles.
- Las listas de puntos admiten semianchuras variables. El dibujo y las colisiones usan `roadClearance`, con estrechamientos graduales. Anchuras normales: 88, 80 y 76 píxeles; mínimos: 68, 64 y 58. Las pistas incluyen rectas, chicanes y curvas hacia el interior, con más cambios de dirección en la última.
- Obstáculos propios de cada circuito: 3, 5 y 7 respectivamente. Hay seis charcos de chocolate en total, cinco caramelos y cuatro galletas. El chocolate limita la velocidad a 38 px/s; los caramelos y galletas detienen el movimiento al tocarlos. El contacto se calcula sobre todo el desplazamiento, sumando los radios del kart y del obstáculo, también en reversa. Los sólidos permiten girar parado y salir marcha atrás. La decoración del jardín sigue sin colisiones.
- `js/race.js`: se conservan tres vueltas válidas por ronda y los tres controles anteriores. Se añade el estado del campeonato con ronda, resultados y puntuación acumulada. La puntuación, que antes no existía, se define como 100 puntos por ronda más hasta 50 de bonificación, descontando 5 por contacto nuevo con un sólido. No se premia una llegada dos veces y no existe cuarta ronda.
- `js/game.js`: JUGAR inicia el campeonato. Tras cada ronda, SIGUIENTE RONDA carga por índice la nueva geometría y obstáculos, coloca el kart en su salida y reinicia velocidad, teclas, controles, vueltas, tiempo de fotograma y choques de la ronda. Los puntos permanecen. Tras la tercera, VOLVER A JUGAR reinicia también el campeonato y la puntuación. Mantener el acelerador contra el mismo sólido cuenta como un contacto continuado.
- `index.html` y `css/styles.css`: marcadores de ronda/dificultad y puntos, resultado de ronda y total, botón contextual y barra que se distribuye en varias líneas si falta anchura. Se conserva la pantalla y el arte existentes.
- `tests/phase2.cjs`: se adaptó y amplió la batería. `tests/game-harness.cjs` separa el DOM/Canvas simulado de las comprobaciones. No se añadieron dependencias al juego.
- README.md actualizado para describir las reglas vigentes, obstáculos, puntuación, pruebas y limitaciones.

### Pruebas realmente realizadas

- `node --check` en `track.js`, `race.js` y `game.js`: sin errores de sintaxis.
- `node tests/phase2.cjs`: todos los grupos completaron correctamente, con código de salida 0.
- Comparación de los arrays reales de puntos y obstáculos: tres geometrías y tres distribuciones distintas, con 3/5/7 obstáculos. Se verifica salida libre, carretera cerrada y espacio del kart en la línea central y posiciones de una cuadrícula, incluyendo límites y estrechamientos.
- Reglas de vuelta: tres vueltas continuas, salida sin puntuar, secuencia correcta, sentido inverso, marcas fuera de orden, meta repetida y resultado congelado al terminar. Esta parte recorre posiciones calculadas del circuito sin conducir con teclado.
- Para cada sólido se busca un camino local en una cuadrícula de 4 píxeles, con el radio del kart y colisiones activas, entre posiciones anteriores y posteriores al obstáculo. La búsqueda se limita a su entorno para no aceptar rodear todo el circuito por el otro lado. Los nueve sólidos dejan paso.
- Contactos geométricos al tocar cada obstáculo, barrido de un lado al otro y en reversa, incluido reposo en el centro. Los sólidos se detectan aunque los extremos del desplazamiento queden fuera de ellos.
- Ejecución de las funciones reales de dibujo en los tres mapas: coordenadas finitas y colores de los tres tipos de obstáculos.
- Integración de `game.js`: se cargan efectivamente las rondas 1, 2 y 3 con trazados diferentes; se actualizan nombre y ronda; se vuelve a la salida con controles y vueltas reiniciados, sin velocidad ni teclas heredadas; el marcador acumula 150, 300 y 450 en las llegadas sin choques. La tercera llegada muestra VOLVER A JUGAR, que restaura ronda 1 y puntos 0. Las pulsaciones dobles no duplican el bucle ni saltan rondas. Se verifican aceleración con flechas y limpieza al perder foco/visibilidad.
- Para esas llegadas se prepara el estado con dos vueltas y controles completados y se conduce con la física real hasta meta. Esto prueba la transición e interfaz, sin afirmar una partida completa con teclado.
- Los nueve obstáculos sólidos se prueban desde posiciones válidas de aproximación usando la física real a 30, 60 y 120 FPS: detención antes de penetrar, mantener W sin atravesar, giro parado y salida con S. Son 27 escenarios de contacto/recuperación.
- Se prueban los seis charcos desde posiciones en chocolate usando la física real: con W mantenida, el desplazamiento medido corresponde al límite de 38 px/s y aparece el estado de ralentización.
- Estado de campeonato: conservación y acumulación de puntos, bonificación según choques, mínimo de 100 por ronda, llegada duplicada sin nuevos puntos y ausencia de cuarta ronda.
- Se generaron e inspeccionaron imágenes temporales de los tres mapas a partir de sus llamadas reales de dibujo, usando un rasterizador auxiliar sin dependencias en `.tmp` (ignorado por Git). Se revisaron diferencias de trazado, obstáculos y pasos. Estas imágenes omiten los textos y no representan una captura del navegador ni la interfaz completa.
- `git diff --check`: sin errores de espacios; se mantienen los avisos LF/CRLF de la configuración de Windows.

### Pendiente en navegador

- Conducir el campeonato completo con teclado y valorar comodidad, lectura de las marcas y dificultad progresiva. Las búsquedas de camino verifican espacio geométrico; no sustituyen la valoración humana de conducción.
- Revisar visualmente la interfaz completa, los contadores, los resultados y el botón contextual, así como la consola y los recursos.
- Verificar manualmente salida de chocolate y recuperación de velocidad, colisiones marcha atrás, puntuación tras contactos separados y continuados, foco y reinicio con teclas mantenidas.
- Comprobar distintos navegadores, tamaños de ventana, accesibilidad y escalado pixel art.

## Revisión del campeonato, pasos internos y cuenta atrás · 22 de noviembre de 2026

### Encargo y estado conservado

Se solicita revisar las tres rondas, las colisiones y los pasos libres, reforzar las vueltas con puntos internos, incorporar ronda/nombre y cuenta 3, 2, 1, ¡YA! con el kart inmóvil, mostrar resultados y clasificación final, conservar puntos y comprobar un reinicio completo.

Se leyeron los archivos actuales y se conservaron los tres trazados, obstáculos, puntuación, controles y estética, así como la marca y los textos en catalán. Las pruebas antiguas esperaban el tipo `chocolate` y textos en castellano; se adaptaron al tipo `xocolata` y las etiquetas actuales.

### Cambios

- Las rondas siguen cargando tres geometrías y distribuciones distintas. Se mantiene el orden fijo de dificultad.
- Los sólidos bloquean el avance y permiten girar parado. Se corrigió la separación desde contacto exacto: se permite moverse alejándose, evitando quedar pegado. Se conserva la comprobación de todo el desplazamiento.
- El estado de chocolate se comprueba en reposo y después de mover, según la posición real. Solo actúa durante contacto/cruce; al salir desaparece el estado y vuelve la aceleración habitual en el siguiente fotograma.
- Se confirmó salida libre y espacio local para rodear cada sólido, conservando sus posiciones.
- `track.js` añade zonas internas de paso aproximadamente cada 50 píxeles. `race.js` exige recorrerlas en orden y hacia delante, además de las marcas visibles. Faltar a un paso impide sumar la vuelta. No se añaden marcas ni instrucciones visuales.
- Se detectó que algunas líneas visibles cruzaban un tramo vecino de una chicane. Se recolocaron en rectas. Los pasos internos son zonas de proximidad con sentido de avance para permitir curvas por dentro y por fuera.
- `game.js` muestra ronda/nombre y 3/2/1/YA antes de cada carrera. Durante los números no aplica física ni almacena teclas. La cuenta se pausa al perder foco o visibilidad; usa el mismo bucle de animación.
- `index.html` añade la cuenta, resultados acumulados por circuito y clasificación final. Esta tiene una entrada real, Kart de maduixa, porque el juego sigue siendo local de un jugador.
- SEGÜENT RONDA conserva el total y carga la carrera siguiente con estado nuevo. TORNAR A JUGAR crea un campeonato nuevo y limpia puntos, resultados, clasificación, pasos internos, vueltas, controles, choques, teclas y velocidad antes de la nueva cuenta.
- CSS mantiene la estética y permite desplazamiento vertical en la tarjeta de resultados si no cabe. README.md actualiza reglas y pruebas manuales.

### Pruebas realmente realizadas

- `node --check` para los tres scripts: sin errores de sintaxis.
- `node tests/phase2.cjs`: batería final completada con código de salida 0. Ejecuta los scripts reales con DOM/Canvas simulado. Paisaje y marcas se prueban aparte y se omiten sus dibujos repetidos en la integración de física.
- Tres geometrías y distribuciones distintas, 3/5/7 obstáculos, espacio del kart y salidas válidas. Cada obstáculo queda más lejos de la salida que la suma de radios más 60 píxeles. Se conserva la búsqueda de caminos locales alrededor de los nueve sólidos.
- Tres vueltas continuas por mapa, salida sin puntuar y resultados congelados al terminar. También una vuelta con desplazamientos laterales -14, -8, +8 y +14 por circuito: doce recorridos laterales aceptados.
- Meta repetida, sentido inverso, orden incorrecto y solo visitar los tres controles visibles no puntúan. Se omite por separado una zona interna al principio, centro y final de cada pista: ninguna de esas nueve vueltas se acepta. Estas pruebas usan posiciones calculadas de recorrido, no conducción con teclado.
- Cuenta en las tres rondas: nombre, ronda, 3/2/1/YA y posición/orientación constantes pese a pulsar acelerar, retroceder y girar. También se comprueba a 30/60/120 FPS, movimiento después de ¡YA! y pausa al perder foco o visibilidad.
- Integración de rondas 1/2/3: pistas distintas, salida y progreso reiniciados, puntos 150/300/450 sin choques, filas acumuladas correctas, clasificación solo al finalizar la tercera y total final 450. El reinicio vuelve a ronda 1 y puntos 0, vacía resultados y clasificación y muestra otra cuenta atrás. No hay cuarta ronda ni saltos por pulsaciones dobles.
- Para esas llegadas se prepara el estado con dos vueltas, controles y pasos internos completados y se conduce con la física real hasta meta. Las vueltas completas se prueban por separado; no se afirma haber conducido todo el campeonato con teclado.
- Nueve sólidos a 30/60/120 FPS: detención, mantener W sin atravesar, giro parado y salida con S. También se comprueba geométricamente que desde contacto exacto se puede alejar y se bloquea avanzar hacia el sólido.
- Seis charcos: límite de 38 px/s mientras hay contacto, desaparición del estado al salir y recuperación de aceleración. Se elige una dirección de salida libre para no confundir un choque contra el borde de una curva con continuar ralentizado fuera del charco.
- Reglas de puntuación y mínimo por ronda, llegada duplicada sin nuevos puntos, foco y pérdida de visibilidad. Llamadas de dibujo con coordenadas válidas y colores de los tres tipos de obstáculo.
- `git diff --check`: sin errores de espacios; permanecen los avisos LF/CRLF de Windows.

### Pendiente manualmente

- Jugar las tres rondas completas en navegador real y valorar comodidad y dificultad. Confirmar visualmente inmovilidad hasta ¡YA! y ausencia de teclas heredadas.
- Probar atajos en chicanes, meta marcha atrás, choques en distintos ángulos, recuperación junto a sólidos y entrada/salida de chocolate.
- Revisar cuenta atrás, resultados y clasificación de un jugador, puntos observados y tarjetas en pantallas pequeñas, incluido desplazamiento vertical.
- Revisar consola, recursos, Tab/Enter, lectores de pantalla y navegadores distintos. Las pruebas simuladas no renderizan CSS ni validan visualmente estas pantallas.

No se ha creado un commit ni se ha publicado el proyecto.

## Cierre de sesión y punto de continuación · 22 de noviembre de 2026

### Estado que se guarda hoy

- Juego local de un jugador con tres circuitos de geometrías distintas y un campeonato de tres rondas, con tres vueltas válidas por carrera.
- Obstáculos reales: chocolate que ralentiza durante el contacto y sólidos de caramelo/galleta que bloquean y permiten escapar. Salidas libres y espacio para esquivar.
- Pasos internos ordenados para validar el recorrido, marcas visibles situadas en rectas y protección frente a meta inversa, repeticiones y atajos que omiten pasos.
- Cuenta atrás 3/2/1/YA con kart inmóvil, resultados entre rondas, puntos acumulados, clasificación final local y reinicio completo.
- Se conservan la estética y los textos actuales. Los detalles de implementación y los límites de la verificación están en las entradas anteriores.
- En este cierre no se implementan nuevas funciones de juego. Se revisan los cambios y las exclusiones de Git y se prepara el punto de guardado solicitado: `Mejora circuitos, obstáculos y campeonato de tres rondas`.

### Revisión antes del commit

- Rama actual: `main`. Remoto `origin`: https://github.com/ainoablanco-bla/sugar-rush.git.
- Se revisaron los archivos modificados y los archivos nuevos de reglas y pruebas. Se incluyen código, estilos, HTML, README, diario y las pruebas reproducibles; las imágenes y herramientas temporales de `.tmp` quedan fuera.
- `.gitignore` excluye dependencias (`node_modules`), salidas (`dist`, `coverage`), archivos de entorno (`.env`, `.env.*`), directorios habituales de credenciales, claves privadas y archivos temporales. `.env.example` sigue permitido solo como ejemplo sin secretos.
- Se repitieron las comprobaciones de sintaxis de los tres scripts, `node tests/phase2.cjs` y `git diff --check`: pasaron. Las pruebas usan DOM/Canvas simulado; no sustituyen una partida en navegador.
- Se comprobó que las exclusiones de Git cubren archivos de entorno, dependencias, salidas y temporales. No hay archivos `.env` ni credenciales entre los archivos versionados del proyecto.
- El guardado se solicita en un commit en `main` y su subida a `origin/main`, sin `--force`. El resultado del envío se comprueba después de crear el commit.

### Pendientes para retomar el 23 de noviembre de 2026

1. **Comprobar o implementar multijugador entre ordenadores.** El estado actual es local; no incorpora servidor, salas, sincronización ni comunicación entre equipos. Revisar la arquitectura necesaria antes de añadir Node.js, Express o Socket.IO y verificar conexiones desde dos ordenadores reales.
2. **Generación aleatoria compartida.** Actualmente hay tres circuitos definidos y un orden fijo. Falta decidir cómo generar o seleccionar un trazado y obstáculos comunes para todos los participantes, mediante datos del servidor o una semilla compartida, y comprobar que todos cargan la misma ronda.
3. **Gestión del ganador.** La clasificación actual solo corresponde al jugador local. Falta definir y validar la llegada entre varios jugadores, puntuación, empates, anuncio del ganador y transición/reinicio sincronizados, con una autoridad común para evitar resultados distintos entre equipos.
4. **Pruebas en navegador.** Jugar el campeonato completo, revisar curvas, colisiones, vueltas, cuenta atrás, resultados, clasificación, foco, consola y recursos; probar tamaños de pantalla y navegadores distintos. Las comprobaciones entre ordenadores quedan pendientes hasta disponer del multijugador.

### Primer paso de la próxima sesión

Abrir README.md y esta entrada; comprobar `git status`, ejecutar `node tests/phase2.cjs` y realizar una partida en navegador para establecer la referencia manual. Después revisar los cuatro pendientes anteriores y acordar el alcance del multijugador antes de modificar el juego. El punto de partida sigue siendo el campeonato local probado mediante simulación; no se debe dar por hecho que existe juego en red, generación compartida o gestión multijugador del ganador.
