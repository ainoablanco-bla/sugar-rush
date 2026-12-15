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

## Multijugador básico por WebSockets · 25 de noviembre de 2026

### Contexto recuperado y alcance

Se leyeron el código y el diario desde el estado guardado en GitHub. La rama `main` estaba limpia. No había servidor, dependencias npm, salas ni transporte de red: solo campeonato local y pruebas con DOM/Canvas simulado. Se conservan circuitos, obstáculos, reglas de vuelta, puntuación, estética y textos en catalán.

El encargo actual prioriza crear una sala, conectar dos ordenadores y conducir juntos con cuenta atrás compartida y mensajes de desconexión. La generación aleatoria compartida y la validación del ganador siguen pendientes de otra fase.

### Decisiones e implementación

- Nuevo `server.js`: un servidor HTTP de Node y WebSockets mediante `ws`, sin Express ni Socket.IO. Publica la página y solo sus archivos de cliente; no publica `.env`, `.git`, código del servidor ni dependencias. Escucha en `0.0.0.0`, puerto 3000 por defecto; `PORT` permite cambiarlo.
- Nuevos `package.json` y `package-lock.json`: `npm start` arranca y `npm test` ejecuta regresión local y pruebas de red. Única dependencia: `ws` 8.23.0, instalada y fijada en el lockfile. Node 22 o superior. Se consultaron los ejemplos oficiales de ws: https://github.com/websockets/ws.
- La primera descarga de npm fue bloqueada por el modo restringido sin caché; se completó con autorización de red. El ejecutor de pruebas Node también requirió autorización porque el entorno bloquea sus procesos secundarios con EPERM. Esto no implica que el usuario deba cambiar las políticas de su terminal para ejecutar los comandos normales.
- El servidor mantiene las salas y su estado en memoria: código de cinco caracteres, creador, hasta cuatro participantes, identificadores y colores, fase, ronda, hora de inicio, posiciones, vueltas comunicadas, resultados y puntos. Se permiten nombres de 1–20 caracteres sin login; los identificadores distinguen nombres repetidos.
- Solo el creador puede iniciar con al menos dos jugadores, continuar después de que todos terminen o reiniciar tras la tercera ronda. Se impiden entradas a partidas ya empezadas y se aíslan las salas. El creador pasa a ser el primer participante restante si se desconecta.
- Cada ronda usa la geometría existente por índice 0/1/2. Las salidas se distribuyen en una cuadrícula de dos columnas, sin solapar los karts ni tocar obstáculos. `track.js` expone la misma geometría al navegador y Node, evitando duplicarla.
- Nuevo `js/network.js`: WebSocket nativo del navegador, mensajes JSON, ping/pong para estimar el desfase de reloj, envío de posiciones hasta 20 veces por segundo y límites de cola. El cliente usa `startAt` del servidor para la cuenta atrás. En red no se pausa la cuenta común cuando un participante pierde foco; sí se limpia su entrada y se comunica velocidad cero.
- Nuevo `js/lobby.js` y panel de sala: crear/entrar con nombre y código, participantes con ID y color, indicación de creador, botón de inicio habilitado según permisos y mínimo de jugadores, salida y avisos visibles. Los nombres se insertan como texto, sin HTML.
- `game.js` reutiliza la física y colisiones existentes del kart propio y dibuja los demás con interpolación de posiciones y orientación. Cada kart muestra ID/nombre y un color propio. No se añade colisión entre jugadores.
- El servidor comprueba formato, tamaño, fase, ronda, movimiento básico y carretera/obstáculos; si rechaza una posición, corrige el cliente hacia la última aceptada. No se presenta esto como un sistema antitrampas ni como validación de vueltas o ganador.
- El cliente sigue calculando sus vueltas y comunica su llegada y choques. El servidor guarda puntos provisionales y espera a los demás antes de avanzar. Los resultados de red muestran participantes sin declarar un ganador; la clasificación individual anterior sigue disponible en modo solo.
- Se rechazan mensajes de otra ronda o partida mediante `roundIndex` y `matchId`, evitando que mensajes anteriores muevan karts después de un reinicio.
- Desconexiones: se avisa con nombre/ID, se retira el kart y se limpia una sala vacía. Con menos de dos jugadores durante una partida se vuelve a la espera; un nuevo inicio reinicia el campeonato. Con dos o más restantes se continúa y se espera solo a esos participantes. No hay recuperación automática de identidad ni reentrada en mitad de una carrera.
- El servidor tiene latidos WebSocket para conexiones interrumpidas; el cliente comprueba respuestas de aplicación y cancela localmente si el servidor no responde, en aproximadamente 20 segundos, incluso si todavía no llegó un cierre TCP. Reiniciar el servidor pierde las salas en memoria.
- El modo individual se conserva mediante JUGAR SOL; también puede usarse desde `file://`. Las salas requieren la URL del servidor Node, no Live Server ni el servidor estático de Python.
- README.md recoge comandos exactos para PowerShell, conexión de dos equipos por IP, puertos/firewall, reglas y límites. No se modificó el firewall, no se creó un commit ni se subieron estos cambios automáticamente.

### Pruebas automáticas realizadas

- Comprobaciones de sintaxis en servidor y scripts de cliente: correctas.
- Regresión `tests/phase2.cjs`: todos los grupos pasaron, manteniendo geometría, obstáculos, vueltas, puntos internos, cuenta atrás local, resultados y reinicio.
- `npm.cmd test`: regresión local y pruebas de red completadas correctamente. Las pruebas de red finales son siete casos de `node:test`, con servidor HTTP/WebSocket y clientes reales en puertos locales, cerrados al terminar.
- Salas: creación, código normalizado, nombre vacío rechazado, identificadores/colores distintos, mínimo de dos, límite de cuatro, creador autorizado y rechazo a otro jugador, aislamiento entre salas y entradas tardías rechazadas.
- Estado compartido: ambos clientes reciben exactamente el mismo inicio, no se aceptan movimientos durante la cuenta, se retransmiten posiciones válidas y se rechazan coordenadas desproporcionadas con corrección. Los mensajes viejos no terminan una ronda nueva.
- Campeonato: tres rondas distintas por índice, salidas válidas y distintas, puntos provisionales acumulados, llegada duplicada sin nuevos puntos, espera al otro participante, continuación solo por el creador, final tras tres rondas y reinicio con puntuación cero.
- Integración real de `network.js` y `game.js` con DOM/Canvas simulado: dos clientes conectan por sockets reales, esperan una cuenta de tres segundos, permanecen quietos antes de salir y luego conducen con W/flecha arriba. Ambos reciben y dibujan dos karts con nombres y posiciones diferentes. Se verifica que perder foco en uno no pausa la cuenta del otro y que las correcciones del servidor se aplican al kart.
- Para probar la llegada en esa integración se prepara el estado con dos vueltas y pasos completados, se conduce hasta meta y se comprueba el botón exclusivo del creador, resultados compartidos y siguiente circuito con progreso reiniciado y puntos conservados. Esto no equivale a conducir tres rondas completas con teclado ni valida el ganador.
- Integración de `lobby.js` con DOM simulado: formulario de creación y unión, lista de dos participantes, ID/colores, permisos del botón, inicio y aviso visible con el nombre de quien sale.
- Desconexiones: cierre abrupto de clientes, cambio de creador, vuelta a la espera al quedar uno, borrado de sala vacía, cierre del servidor que desbloquea el modo local y timeout de latido con reloj controlado. No se simula un corte físico del router.
- HTTP: archivos del cliente con 200, rutas privadas con 404, identificadores HTML únicos y coincidencia con los selectores usados por el juego y la sala.
- `git diff --check`: sin errores de espacios. Dependencias y caché de npm quedan ignoradas mediante `node_modules/` y `.tmp/`.

### Pendiente en navegador y entre ordenadores físicos

- Abrir dos navegadores en equipos diferentes de la misma red, comprobar acceso a la IPv4 y puerto del servidor y, si hace falta, autorizar Node en el firewall para redes privadas. No se ha probado una conexión LAN entre dos máquinas reales.
- Revisar visualmente formularios, lista de espera, colores/etiquetas de los karts, resultados y adaptación a móvil/ventana pequeña. Las pruebas no renderizan el CSS en un navegador real.
- Comparar cuenta atrás y suavidad de movimiento bajo Wi-Fi real, retardo y posibles pérdidas; comprobar recuperación del foco y teclas. La interpolación suaviza muestras, pero no elimina la latencia.
- Jugar las tres carreras completas con obstáculos, validar manualmente cambios de ronda y reinicio en ambos equipos y comprobar consola y recursos.
- Cerrar pestañas, desconectar físicamente un equipo o detener el servidor y contrastar los avisos y tiempos de detección. Comprobar navegador/soporte WebSocket y accesibilidad con Tab/Enter.

### Próximo paso acordado

Mantener como base este multijugador de salas y conducción compartida. Quedan para un encargo posterior la generación aleatoria compartida y la validación en el servidor del recorrido, llegadas, puntuación y ganador. Las llegadas actuales proceden del cliente y no permiten afirmar un ganador competitivo fiable.

## Fase 04 · 8 de diciembre de 2026 · Integración solicitada

Se pidió completar Tiny Racers con solitario, salas sin login, multijugador real, circuitos aleatorios compartidos, resultados, endpoint y documentación, manteniendo dulces, obstáculos y campeonato de tres rondas. Se leyó el proyecto y este diario antes de editar.

### Decisiones y cambios

- `createRandomTrack(seed)` genera una geometría cerrada determinista con variación de radios, curvas y obstáculos. El servidor crea tres semillas por campeonato y las publica; el navegador reconstruye el mismo mapa.
- El servidor mantiene un validador de progreso por jugador, que solo acepta movimiento válido, zonas internas en orden y metas hacia delante. La llegada se acepta tras tres vueltas. Se añadió un límite de tres minutos por ronda y clasificación determinista por puntos e identificador.
- Se añadió `GET /api/matches/:id`, con error 404 claro para partidas desconocidas y resultados en memoria durante la vida del proceso.
- El alias vacío se transforma en `Jugador N`; los ID siguen siendo independientes del color. Se añadió `docs/presentacion.md`.

### Verificación de esta fase

- `node --check server.js`, `node --check js/network.js` y `node --check js/game.js`: sintaxis correcta.
- Comprobación Node de 19 semillas aleatorias: todas produjeron salida colocable y seis obstáculos.Modifica Tiny Racers sobre el código existente y completa estos cambios:

1. PANTALLA INICIAL
- Mostrar dos opciones principales: “1 jugador” y “2 jugadores”.
- “1 jugador” inicia una partida contra 3 bots.
- “2 jugadores” abre las opciones de crear sala o unirse con código, manteniendo el multijugador desde dos ordenadores.
- No añadir login.

2. SOLITARIO CONTRA BOTS
- Los bots deben conducir por el circuito, completar vueltas y competir de verdad.
- Deben seguir el trazado y reaccionar a los obstáculos, con velocidades algo distintas para que la carrera resulte entretenida.
- Aplicarles las mismas reglas de carretera, colisiones y validación de vueltas que al jugador.
- Identificar claramente al jugador y a los bots.

3. ESTILO EN 2D
- Mantener Canvas 2D y reforzar la vista desde arriba, con karts, carretera y obstáculos claramente reconocibles.
- Conservar la estética pixel art de dulces y galletas.
- Si ya está en 2D, mejorar su aspecto y legibilidad sin cambiar de tecnología.

4. UNA CARRERA DE TRES VUELTAS
- Sustituir el campeonato de tres rondas por UNA carrera de tres vueltas.
- Cada vuelta debe transcurrir en un circuito diferente generado aleatoriamente.
- Mostrar “Vuelta 1/3”, “Vuelta 2/3” y “Vuelta 3/3”.
- Al completar la primera vuelta, pasar al segundo circuito; al completar la segunda, pasar al tercero.
- Al terminar la tercera, finalizar la participación del corredor y registrar su tiempo y posición.
- Eliminar las pantallas de puntos y resultados intermedios entre rondas.

5. TRANSICIÓN ENTRE CIRCUITOS
- Generar los tres circuitos al empezar y usar la misma secuencia para todos los corredores.
- Cada corredor cambia de circuito cuando completa su propia vuelta. No trasladar a los demás antes de que terminen la suya.
- Recolocar al corredor en la salida del siguiente circuito, orientado correctamente y sin colisiones.
- Mostrar únicamente los rivales que estén en el mismo circuito que el jugador local.
- Mantener una clasificación global basada primero en vueltas completadas y después en progreso validado dentro del circuito.
- Hacer la transición breve y clara, sin reiniciar el tiempo total de carrera.
- Actualizar también la ruta de los bots al cambiar de circuito.

6. FINAL Y MULTIJUGADOR
- Gana quien complete primero las tres vueltas válidas.
- Mostrar al ganador, la posición del jugador y la clasificación.
- Permitir que los demás terminen con un límite de espera razonable; marcar como no finalizados a quienes no lleguen.
- Añadir “Volver a jugar” y “Menú principal”.
- En multijugador, el servidor controla los circuitos compartidos, progreso, cambios de vuelta y resultado. Ambos clientes deben ver el mismo ganador.
- Conservar la gestión de desconexiones y actualizar el endpoint de resultados al nuevo formato.

Reutiliza lo que funciona y elimina o adapta la lógica antigua de rondas para que no interfiera. Actualiza README, diario y pruebas.

Comprueba solitario con bots, cambios de circuito individuales, clasificación entre corredores en distintas vueltas, final tras tres vueltas y multijugador con dos clientes. Actualiza las pruebas antiguas que ya no correspondan y distingue las pruebas reales en navegador de las simuladas.

Implementa todos los cambios y al terminar indica cómo arrancar el juego y cualquier limitación pendiente.Modifica Tiny Racers sobre el código existente y completa estos cambios:

1. PANTALLA INICIAL
- Mostrar dos opciones principales: “1 jugador” y “2 jugadores”.
- “1 jugador” inicia una partida contra 3 bots.
- “2 jugadores” abre las opciones de crear sala o unirse con código, manteniendo el multijugador desde dos ordenadores.
- No añadir login.

2. SOLITARIO CONTRA BOTS
- Los bots deben conducir por el circuito, completar vueltas y competir de verdad.
- Deben seguir el trazado y reaccionar a los obstáculos, con velocidades algo distintas para que la carrera resulte entretenida.
- Aplicarles las mismas reglas de carretera, colisiones y validación de vueltas que al jugador.
- Identificar claramente al jugador y a los bots.

3. ESTILO EN 2D
- Mantener Canvas 2D y reforzar la vista desde arriba, con karts, carretera y obstáculos claramente reconocibles.
- Conservar la estética pixel art de dulces y galletas.
- Si ya está en 2D, mejorar su aspecto y legibilidad sin cambiar de tecnología.

4. UNA CARRERA DE TRES VUELTAS
- Sustituir el campeonato de tres rondas por UNA carrera de tres vueltas.
- Cada vuelta debe transcurrir en un circuito diferente generado aleatoriamente.
- Mostrar “Vuelta 1/3”, “Vuelta 2/3” y “Vuelta 3/3”.
- Al completar la primera vuelta, pasar al segundo circuito; al completar la segunda, pasar al tercero.
- Al terminar la tercera, finalizar la participación del corredor y registrar su tiempo y posición.
- Eliminar las pantallas de puntos y resultados intermedios entre rondas.

5. TRANSICIÓN ENTRE CIRCUITOS
- Generar los tres circuitos al empezar y usar la misma secuencia para todos los corredores.
- Cada corredor cambia de circuito cuando completa su propia vuelta. No trasladar a los demás antes de que terminen la suya.
- Recolocar al corredor en la salida del siguiente circuito, orientado correctamente y sin colisiones.
- Mostrar únicamente los rivales que estén en el mismo circuito que el jugador local.
- Mantener una clasificación global basada primero en vueltas completadas y después en progreso validado dentro del circuito.
- Hacer la transición breve y clara, sin reiniciar el tiempo total de carrera.
- Actualizar también la ruta de los bots al cambiar de circuito.

6. FINAL Y MULTIJUGADOR
- Gana quien complete primero las tres vueltas válidas.
- Mostrar al ganador, la posición del jugador y la clasificación.
- Permitir que los demás terminen con un límite de espera razonable; marcar como no finalizados a quienes no lleguen.
- Añadir “Volver a jugar” y “Menú principal”.
- En multijugador, el servidor controla los circuitos compartidos, progreso, cambios de vuelta y resultado. Ambos clientes deben ver el mismo ganador.
- Conservar la gestión de desconexiones y actualizar el endpoint de resultados al nuevo formato.

Reutiliza lo que funciona y elimina o adapta la lógica antigua de rondas para que no interfiera. Actualiza README, diario y pruebas.

Comprueba solitario con bots, cambios de circuito individuales, clasificación entre corredores en distintas vueltas, final tras tres vueltas y multijugador con dos clientes. Actualiza las pruebas antiguas que ya no correspondan y distingue las pruebas reales en navegador de las simuladas.

Implementa todos los cambios y al terminar indica cómo arrancar el juego y cualquier limitación pendiente.  - `git diff --check`: sin errores de espacios; Git solo mostró avisos normales de conversión LF/CRLF.
- Se abrió `http://localhost:3000` en el navegador integrado: la pantalla inicial mostró el objetivo, el modo solitario cargó una pista con nombre `PISTA SORPRESA`, y una sala creada sin alias mostró `Jugador 1` y un código. Esta fue una comprobación visual puntual, no una prueba LAN física.
- La batería heredada `tests/phase2.cjs` conserva las pruebas de geometría fija y reglas locales. La prueba completa de WebSocket debe repetirse con los supuestos actualizados a semillas y validación autoritativa.

### Pendiente real

No se ha podido confirmar desde este entorno una partida visual completa en dos ordenadores físicos de la misma red, ni firewall, latencia Wi-Fi, cierre físico de red o lector de pantalla. Se explica cómo comprobarlo en el README; no se presenta como realizado.

## Fase 05 · 8 de diciembre de 2026 · Carrera única con bots

### Petición y decisiones

Se pidió sustituir el campeonato de rondas por una carrera única de tres vueltas, usando un circuito aleatorio distinto en cada vuelta. También se pidió añadir las opciones iniciales de 1 y 2 jugadores, tres bots, transiciones individuales, clasificación global y ganador compartido en red.

### Cambios realizados

- `js/race.js` ahora valida una vuelta por circuito; completar la meta deja el circuito terminado y el corredor puede cambiar al siguiente.
- `js/game.js` genera tres semillas al comenzar el modo solitario, crea tres bots con rutas por `pointAt`, velocidades distintas e identificadores `B1`–`B3`, y filtra los rivales por circuito. El tiempo total no se reinicia al cambiar de pista.
- `server.js` conserva las tres semillas por sala y mantiene `circuitIndex` separado por participante. Un mensaje `finish` solo cambia de circuito si el validador del servidor ya ha completado la vuelta; no acepta una victoria declarada por el cliente.
- `index.html` ofrece `1 JUGADOR` y `2 JUGADORES`; las tablas de puntos intermedios quedan fuera del flujo y se muestra una clasificación final con ganador, posición y no finalizados.
- Las pruebas antiguas de campeonato por puntos se sustituyeron por pruebas de generación, una vuelta por circuito, bots, semillas compartidas, salidas, aislamiento y rechazo de una llegada no validada.

### Pruebas realizadas

- `npm.cmd test`: correcto; pruebas locales y dos pruebas de servidor WebSocket pasaron.
- Se comprobó en navegador integrado que aparecen las dos opciones, que 2 jugadores muestra sala/código y que 1 jugador inicia una pista aleatoria con el texto `1 JUGADOR · 3 BOTS`.
- Se comprobó con dos clientes WebSocket simulados que comparten tres semillas, salidas distintas, alias automático y endpoint de partida.

### Limitaciones pendientes

No se ha completado una partida manual de tres vueltas con teclado ni una prueba física entre dos ordenadores. Tampoco se ha probado todavía pérdida real de Wi-Fi o firewall. Las simulaciones de Canvas y WebSocket no sustituyen esas comprobaciones.

## Corrección de bloqueo de interfaz · 8 de diciembre de 2026

### Reproducción

Se abrió el servidor en el navegador integrado y se recargó la pestaña compartida. En una ejecución anterior, `renderer3d.js` no estaba incluido en la lista de archivos HTTP del servidor: `game.js` lanzaba `TypeError` al evaluar `TinyRacersRenderer3D.create`, por lo que ningún botón posterior podía registrarse. Además, tras confirmar el coche el foco permanecía en el botón; el contador local solo avanzaba cuando el canvas tenía foco, dejando la cuenta atrás detenida.

### Correcciones

- `server.js` ahora sirve `js/renderer3d.js`.
- `game.js` registra la inicialización WebGL dentro de `try/catch`, escribe el error técnico con `console.error`, muestra un mensaje comprensible y desactiva los botones si WebGL o el módulo no están disponibles.
- Al iniciar cada circuito se hace foco explícito en el canvas, permitiendo que la cuenta atrás avance después de confirmar el coche.
- El minimapa y la barra de indicadores se ocultan en menú, selección y sala de espera; se muestran al comenzar la cuenta atrás/carrera y se actualizan con el circuito real.

### Verificación real

- Navegador integrado: menú → 1 jugador → selección; se cambió de Galleta a Gominola, se confirmó y se verificó que el menú desaparece, aparece la cuenta atrás, el foco pasa al canvas y después la cuenta queda oculta.
- Navegador integrado: menú → 2 jugadores → selección → confirmar → crear sala; la sala mostró código y participante. Un segundo navegador se unió con el código y se vieron ambos participantes.
- Se comprobó mediante evaluación del navegador que `WebGL` está disponible, que `#minimap.hidden` y `.race-bar.hidden` son `true` en menú y `false` durante la carrera.
- `npm.cmd test`, `node --check` y `git diff --check` pasaron después del cambio.
- No se ha completado una carrera manual de tres vueltas ni una prueba física entre dos ordenadores; sigue siendo una limitación documentada.

## Fase 06 · 8 de diciembre de 2026 · Conversión a karting 3D

### Petición y decisiones

Se pidió concretar Tiny Racers como un juego 3D de karts con cámara de persecución, selección de cuatro vehículos, minimapa y el mismo flujo de carrera y salas sin login. El proyecto no tenía Three.js instalado. Para evitar una CDN y conservar la geometría compartida, se implementó un renderer WebGL nativo en `js/renderer3d.js`.

### Cambios

- La carretera, bordes, obstáculos y karts se convierten en volúmenes 3D con shaders mínimos, cámara en tercera persona y seguimiento orientado al avance del kart.
- Se añadió selección 3D de Galleta, Gominola, Cupcake y Bastón de caramelo. Los modelos usan formas y decoraciones distintas, con prestaciones iguales. `carId` viaja en las salas y se dibuja en los dos clientes.
- Se añadió minimapa fijo en canvas 2D: trazado real, contraste oscuro, meta, orientación del jugador y rivales del mismo circuito.
- Se conservaron las colisiones y reglas de `track.js`/`race.js`; el cambio es de presentación y selección, no de tecnología de red ni de autenticación.
- Se actualizaron el arnés de pruebas, el menú y la documentación. No se usaron comandos destructivos ni se hizo push.

### Pruebas reales y simuladas

- `npm.cmd test` pasó: reglas aleatorias, bots iniciados, dos clientes WebSocket, semillas, vehículos comunicados, aislamiento y endpoint.
- En navegador integrado se comprobó menú, selección 3D de Galleta, arranque de carrera aleatoria, cámara WebGL, minimapa y estado accesible; no aparecieron errores de consola tras servir `renderer3d.js`.
- La prueba de una carrera completa con tres vueltas manejada con teclado y la prueba entre dos ordenadores físicos quedan pendientes. No se presentan como realizadas.

## Integració segons la descripció revisada · 11 de desembre de 2026

### Revisió prèvia

La versió trobada tenia selecció de cotxe però no personatges independents; canviava de circuit en cada volta; les sales no tenien confirmació de preparació; els pilots automàtics avançaven directament per la línia del traçat; i el minimapa i el dibuix 3D barrejaven punts representats com a objectes i com a arrays. Hi havia textos de diverses llengües i la bateria anterior només cobria fragments d'aquests fluxos. Les entrades anteriors d'aquest diari es conserven com a historial de versions: no descriuen les regles actuals.

### Implementació i decisions

- Interfície, instruccions, missatges, errors de sala, indicadors i resultats en català, amb `lang="ca"`. Menú amb «Juga en solitari» i «Juga en grup», navegació enrere, selecció, cursa i resultats separats.
- Nou catàleg compartit: Nora de Nata, Roc de Cacau, Ona de Gelea i Pol de Menta. Els quatre personatges tenen siluetes i complements propis, apareixen asseguts i es poden combinar independentment amb quatre carrosseries.
- Models de Galeta de Xocolata, Gominola, Cupcake i Bastó de Caramel amb geometria diferent. La selecció mostra nom i previsualització WebGL; les prestacions són compartides.
- Tres rutes base amb identitats visuals diferenciades: Vall de les Galetes, Fàbrica de Xocolata i Jardí de Llaminadures. Variació determinista per llavor, spline tancada, carretera contínua i ampla, vista prèvia del mapa real i botó per generar una altra variant.
- Validació de la parrilla, separació de trams llunyans i pas amb marge al voltant dels obstacles. Una prova de 300 variants va detectar una deformació massa propera a un altre tram; el generador redueix ara l'amplitud de manera determinista i torna a validar. Les 300 variants passen després de la correcció.
- Una única variant queda fixada durant les tres voltes. El validador requereix punts interns en ordre i meta en sentit correcte. La primera travessa des de la parrilla no compta com una volta.
- Nou mòdul de física compartida entre solitari, servidor i pilots automàtics: acceleració, fre, marxa enrere, gir, límits de carretera, xocolata i col·lisions contínues amb sòlids. El gir en contacte i la marxa enrere permeten separar-se d'un obstacle.
- Els pilots automàtics fan servir ordres de conducció, anticipació de revolts, regulació de velocitat i esquiva lateral. La recuperació torna al darrer punt segur assolit sense modificar el progrés validat.
- Càmera WebGL de persecució amb interpolació de posició i vista cap al proper revolt. Paisatge diferenciat, línia de meta, parrilla i obstacles recognoscibles. El renderer comparteix les coordenades reals del circuit.
- Minimapa fix a baix a la dreta, amb meta, posicions reals, colors estables, números, fletxa del jugador local i llegenda. Quan els corredors estan junts, el punt queda a la coordenada real i una línia separa l'etiqueta numerada perquè no quedi tapada. No es mostra en menús o selecció.
- Sales sense comptes ni contrasenyes, de dues a quatre persones. Cadascú tria personatge i cotxe i confirma «Estic a punt». Canviar una selecció cancel·la la confirmació individual; canviar l'ambient o la variant cancel·la les confirmacions de tothom. Només l'amfitrió tria el mapa i inicia quan tothom està preparat.
- El servidor ha passat de rebre posicions/llegades declarades a rebre ordres d'acceleració i gir. Calcula el moviment, la sortida, el progrés, les voltes, els temps i el guanyador. Els clients només interpolen el dibuix de les instantànies rebudes.
- `GET /api/matches/:id` es conserva i retorna mapa, participants, seleccions, classificació, temps, estat i guanyador. L'identificador és únic entre sales. Es conserven fins a 200 partides recents en memòria.
- Desconnexions amb canvi d'amfitrió i corredor desconnectat als resultats, sense bloquejar els altres. Final quan arriba tothom, 35 segons després de la primera arribada o al límit total de quatre minuts. No s'inventa un temps per als no finalitzats.
- Es conserven la dependència `ws`, `package-lock.json` i les exclusions de Git. No s'han afegit CDN ni dependències de navegador. El simulador DOM antic de les proves s'ha substituït per un suport CDP que obre Chrome o Edge reals amb un perfil de proves separat.
- README actualitzat amb les regles vigents, arrencada, sales, controls, arquitectura, endpoint i verificació; esquema de presentació actualitzat en català. No s'ha esborrat l'historial del diari ni s'han fet operacions destructives de Git.

### Verificació efectivament realitzada

- Node v26.13.1. Comprovacions de sintaxi dels scripts del client i del servidor correctes.
- `npm.cmd test`: nou proves de lògica i quatre de servidor correctes. Inclouen seleccions independents, variants deterministes, parrilla, tres voltes reals, atalls i meta inversa, xocolata, separació de sòlids, recuperació i classificació.
- Curses de quatre pilots automàtics en nou variants dels tres ambients: tots completen les tres voltes mitjançant la física compartida, sense activar recuperacions per bloqueig.
- Quatre clients WebSocket locals condueixen una cursa completa a través d'ordres, amb temps de simulació accelerat només al servidor de proves. Tots completen tres voltes i reben exactament el mateix resultat, temps i guanyador; es contrasta també l'endpoint.
- Es comproven el límit de quatre, el rebuig de la cinquena persona en català, el mínim de dos, els permisos de l'amfitrió, preparació i cancel·lació en canviar selecció o mapa, bloqueig de moviment abans de la sortida, mapa fix durant la cursa, missatges de posició/llegada antics rebutjats, sales aïllades, rutes privades i canvi d'amfitrió.
- Chrome real en mode sense finestra, WebGL i Canvas reals: menú, navegació enrere, selecció independent d'Ona de Gelea amb Bastó de Caramel, tres ambients, variant nova, compte enrere, moviment amb teclat i minimapa a baix a la dreta amb quatre corredors.
- Cursa completa en Chrome real amb el jugador conduït per esdeveniments de teclat automatitzats i els tres pilots automàtics: tots quatre completen tres voltes i apareixen als resultats. La cursa observada va acabar aproximadament als 104,5 segons; no s'ha substituït l'estat per forçar una arribada.
- Quatre finestres de Chrome locals creen/entren a la mateixa sala, trien, confirmen, canvien una selecció, comparteixen mapa i models i inicien la cursa. Una cinquena finestra rep l'error de sala plena. Sense errors de consola o recursos.
- Captures reals de menú, selecció, mapa, cursa, sala, multijugador i resultats sota `.tmp/browser-*.png`; revisió visual de selecció, carretera, personatges, llegenda, minimapa i classificació.
- La prova final de mapa comprova amb Canvas real que cadascun dels corredors es dibuixa a la coordenada derivada de la seva posició real, fins i tot quan la numeració es desplaça amb una línia.
- `git diff --check` sense errors després de netejar un espai final. Els fitxers temporals de navegador i les captures continuen ignorats.

### Límits i continuació

No s'ha fet una partida manual completa ni una prova física entre ordinadors diferents. Les finestres de navegador i els clients WebSocket anteriors s'executen en un únic ordinador. Queden pendents Wi-Fi real, tallafoc, latència entre màquines, navegadors diferents i validació amb lector de pantalla. No hi ha controls tàctils, persistència de partides en base de dades ni recuperació automàtica d'una identitat desconnectada. Els karts comparteixen les col·lisions de carretera i obstacles, però no xoquen físicament entre ells.

## Correcció d'arribada i retorn a Canvas 2D · 11 de desembre de 2026

### Reproducció i causa real

El jugador i els bots ja compartien `js/race.js` i la física; la diferència era la línia de conducció. El validador antic només comprovava el següent pla de control en cada moviment. En un revolt, els plans de controls interns molt propers poden convergir dins de la carretera i travessar-se en el mateix pas físic.

S'ha reproduït el problema a la Vall de les Galetes, variant 1, conduint amb acceleració i gir per una línia lateral legal. La traça de física mostra que als **10,35 s** es creuen els controls **28 i 29** en el mateix moviment, amb el cotxe a 29,13 unitats de la línia central, dins del marge permès. El validador passa de següent control 28 a 29, però no registra també el 29. Aquest queda pendent fins a una altra volta i contamina el còmput posterior.

La reproducció en **Chrome real amb esdeveniments de teclat** va observar tres voltes físiques, després de la travessa inicial, amb només una volta registrada i el control 29 pendent aproximadament als 82,2 s. Les proves anteriors amb un controlador sobre una línia més centrada no cobrien aquesta situació. No s'ha reproduït marcant manualment el corredor com a finalitzat.

### Correcció compartida de cursa

- Els punts interns es validen en ordre segons el progrés projectat sobre la carretera real, permetent completar més d'un punt en el mateix pas legal. Es rebutgen salts de posició, moviments fora de la carretera i salts a un tram llunyà.
- La meta continua exigint travessar el segment en sentit correcte després de tots els punts. La travessa inicial de la parrilla no compta. Les voltes incompletes reinicien els punts pendents perquè no es puguin combinar controls de dues voltes.
- La seqüència és 0 voltes completades / «Volta 1/3», una / «Volta 2/3», dues / «Volta 3/3» i arribada en completar la tercera. No es demana una quarta volta.
- La primera arribada fixa `finishTime` i `finishPosition`; les crides posteriors no els poden sobreescriure. El temps s'interpola dins del pas físic i l'ordre queda conservat.
- La física atura el cotxe i neteja l'entrada en arribar. Les tecles i els missatges de conducció posteriors no el mouen. Es mostra **Has acabat!**, la posició, el temps, l'estat dels corredors pendents i el límit d'espera abans dels resultats.
- Els límits d'espera existents només tanquen la classificació. No declaren una arribada ni assignen un temps a un corredor que no hagi completat tres voltes.
- La mateixa validació i el mateix registre d'arribada s'utilitzen per al jugador local, els bots i el servidor. El servidor continua rebent ordres i comunicant el resultat comú.
- Tornar a jugar reinicia voltes, controls, temps, arribades i contingut de resultats.

### Representació 2D

S'ha substituït `js/renderer3d.js` per `js/renderer2d.js`. Cursa, selecció i sala utilitzen Canvas 2D amb vista des de dalt; s'han retirat shaders, WebGL i càmera 3D del codi actiu. No hi havia cap llibreria 3D externa a retirar de les dependències: es conserva `ws` i el lockfile.

La càmera segueix suaument el jugador i s'avança cap al recorregut sense girar el mapa. El paisatge es desa en un canvas per circuit. Es conserven els personatges i cotxes independents, ara amb dibuixos distingibles des de dalt, ambients, variants, obstacles, col·lisions i controls existents. El minimapa fix a baix a la dreta continua mostrant el circuit complet, la meta i les posicions reals, amb número, color i llegenda. La interfície continua íntegrament en català. No s'han afegit nous modes ni funcions de joc.

### Proves realitzades

- `npm.cmd test`: **17 proves superades**: nou de lògica, tres de regressió d'arribada i cinc de servidor. Els recorreguts de regressió utilitzen acceleració i gir sobre la física real, sense forçar `finished`.
- El jugador completa tres voltes per la línia lateral que reproduïa el control perdut, primer i després d'un bot. Es comproven ordre de voltes, exactament tres voltes físiques després de la sortida, arribada única, immobilitat després d'arribar i conservació de temps i posició.
- Meta inicial, sentit invers, controls omesos, salts de posició i absència de combinació de controls entre voltes. Es mantenen les proves de geometria, obstacles, xocolata, bots i recuperació.
- Sales amb **dos i quatre clients WebSocket** condueixen tres voltes autoritatives i coincideixen en resultat, guanyador, temps i posicions. Es comproven missatges posteriors a l'arribada i reinici de sala, a més del rebuig de la cinquena persona, permisos, desconnexió i canvi d'amfitrió. La simulació d'aquests servidors de prova s'accelera; els sockets són reals en un únic ordinador.
- Prova curta en Chrome real amb Canvas 2D: selecció independent, navegació, variants, compte enrere, conducció, mapa real i quatre finestres connectades. El minimapa es comprova també amb les coordenades reals dels corredors i la posició inferior dreta. Sense errors de consola o recursos.
- `node tests/finish-browser.cjs`: **dues curses completes seqüencials en Chrome real amb controls de teclat automatitzats**. A la primera, el jugador arriba **primer en 79,24 s**. A la segona, surt més tard i arriba **segon en 99,26 s**, després d'un bot. Les proves comproven les lectures «1/3», «2/3», «3/3», una única arribada, quatre travesses de la meta comptant la sortida inicial, «Has acabat!», cotxe aturat, temps i posició immutables i reinici de voltes, controls, temps i resultats. No es modifica el progrés des del navegador ni es força una arribada.
- Un primer intent de dues curses simultànies es va interrompre per un timeout de CDP: no es compta com una prova superada. S'ha eliminat treball repetit de projecció de carretera i s'han executat les dues curses seqüencialment amb èxit.
- Revisió visual de les captures reals: cursa 2D, cotxes i personatges, arribada i espera, minimapa i classificació. Captures sota `.tmp/2d-*.png`; reproducció anterior a `.tmp/reproduccio-arribada-abans.png`.
- Comprovació de sintaxi de tots els scripts actius. El codi actiu ja no conté referències al renderer 3D ni peticions de context WebGL. Es conserven les entrades anteriors d'aquest diari.

### Comprovacions pendents

Les curses de navegador descrites són automatitzades, no partides manuals d'una persona. No s'ha provat una LAN física entre ordinadors diferents, ni un lector de pantalla o altres navegadors. Les finestres de Chrome i els clients WebSocket de les proves són locals. Es mantenen les limitacions anteriors de controls només amb teclat i absència de col·lisió física entre karts.

## Carretera més ampla, cinc circuits i monedes · 11 de desembre de 2026

### Canvis implementats

- Es conserva el joc en Canvas 2D, la interfície en català, els quatre personatges i cotxes, solitari amb tres bots, sales de fins a quatre persones, controls i regles de tres voltes.
- La carretera real passa de **98 a 128 unitats (+30,6 %)**. El marge transitable per al centre del kart, els límits de carretera, punts de pas, obstacles, parrilla i línies de navegació dels bots s'adapten a aquest ample. El dibuix, la meta, previsualitzacions i minimapes utilitzen la mateixa geometria.
- Els cinc ambients tenen rutes pròpies: Vall de les Galetes triangular, Fàbrica de Xocolata amb entrada interior profunda, Jardí de Llaminadures amb lòbuls, Port de Caramel amb rectes llargues, dues horquilles amples i zigzags, i Bosc de Cotó de Sucre amb corbes enllaçades i una S ampla. No són rotacions d'un mateix mapa.
- S'utilitza una B-spline cúbica periòdica amb variants deterministes per llavor. Els traçats i la superfície de mapa s'han adaptat per deixar marge al nou ample. La validació exigeix un radi de corba mínim de 72 unitats, separació mínima de 148 unitats entre segments no veïns, parrilla despejada i pas amb marge al voltant dels sòlids. Si una deformació no passa, se'n redueix l'amplitud i es torna a validar.
- En la primera revisió, el bosc contenia un revolt que no admetia aquest ample. S'ha substituït per una S amb espai suficient; no s'ha relaxat el criteri de validació per acceptar-lo. El generador comprova distàncies entre segments i el radi de les corbes, a més de les posicions dels punts.
- Port de Caramel té aigua de refresc amb bombolles, molls i caixes de caramels fora de pista. El bosc té arbres de cotó, piruletes i zones de glassejat fora de pista. El paisatge es continua desant en un canvas per circuit.
- L'amfitrió pot seleccionar els cinc ambients i les variants; el servidor fixa i comparteix el mateix ambient i llavor per a tota la cursa.

### Premi de victòria i persistència

- Una victòria amb resultat definitiu i tres voltes vàlides concedeix **100 monedes virtuals**. Es mostren «Has guanyat!», «+100 monedes» i saldo total als resultats, i saldo al menú. Les altres posicions no mostren cap premi de victòria.
- La celebració de monedes i confeti dura aproximadament un segon i mig. JavaScript i CSS respecten la preferència de moviment reduït i no activen l'animació en aquest cas.
- Nou mòdul `js/wallet.js`: saldo i identificadors de curses ja premiades es desen junts en una única escriptura de `localStorage`, amb la clau `tiny-racers.wallet.v1`. Repetir un resultat o missatge i recarregar no torna a sumar monedes. Els bloquejos del navegador coordinen les pestanyes que comparteixen saldo.
- Les curses en solitari tenen un identificador nou generat amb `crypto.getRandomValues`, també quan es juga des d'una adreça HTTP de la LAN. No depèn de la llavor del mapa ni de repetir les seleccions.
- En grup, el servidor emet una confirmació estable amb cursa, guanyador i import només quan el resultat és definitiu. El client exigeix aquesta confirmació i comprova guanyador, posició i tres voltes abans d'acreditar el saldo local.
- Les derrotes, curses abandonades, missatges sense confirmació i resultats incomplets no donen monedes. Si l'emmagatzematge falla, no es marca el premi com a desat i es mostra un error comprensible.
- El saldo és **local al perfil i origen del navegador**, sense comptes ni sincronització entre dispositius. Una altra adreça, port, navegador o perfil té un altre saldo. Esborrar dades locals esborra saldo i registre. No hi ha compres ni diners reals.

### Proves realment executades

- `npm.cmd test`: **24 proves superades**: deu de lògica/carretera, tres d'arribada, sis de monedes i cinc de servidor.
- **150 variants** dels cinc ambients passen determinisme, radi de corba, separació de segments, obstacles i sortida. Es comprova que una posició lateral de 50 unitats, fora del límit antic del centre del kart, és transitable amb física real, i que fora del límit nou hi ha col·lisió. També es prova un avançament amb dues línies laterals separades i espai per a quatre karts.
- Quatre bots completen tres voltes en **quinze variants dels cinc ambients**, sense recuperacions per bloqueig. Es mantenen meta en sentit correcte, rebuig d'atalls, arribada única i classificació.
- Curses de **dos clients WebSocket a Port de Caramel i quatre al Bosc de Cotó de Sucre**: tots completen tres voltes, comparteixen mapa, resultats, temps i guanyador, i només el guanyador obté 100 monedes. El resultat i la confirmació es contrasten amb l'endpoint; repetir-los i recrear el saldo no duplica el premi. La simulació del servidor de proves s'accelera; els sockets són reals en un únic ordinador.
- Proves del saldo: victòria exacta de 100, una segona victòria independent, derrota, abandonament, resultat incomplet, confirmació absent o incorrecta, recàrrega, missatges repetits, pestanyes concurrents i error d'escriptura sense premi fals.
- `node tests/finish-browser.cjs`, **Chrome real amb controls de teclat automatitzats**: victòria del jugador en **75,11 s**, 100 monedes exactes i una única celebració; després, arribada en quarta posició en **95,14 s**, sense premi addicional. Es mantenen arribada única, immobilitat després d'arribar, temps i posició. Reiniciar, abandonar el reinici, repetir la sol·licitud i recarregar conserven el saldo en 100.
- En la mateixa prova, dos contextos de navegador amb emmagatzematge aïllat completen una cursa multijugador. El servidor confirma el mateix resultat als dos; només el guanyador rep el premi. Dos missatges finals repetits i la recàrrega no sumen més monedes. Amb moviment reduït, cap dels dos contextos activa la celebració.
- `node tests/browser.cjs`: cinc ambients seleccionables, variants, previsualitzacions, compte enrere, conducció, minimapa real a baix a la dreta, sala de quatre i cinquena persona rebutjada. Es comprova la projecció real dels corredors al mapa. Sense errors de consola o recursos.
- Revisió visual de les cinc siluetes a `.tmp/circuits-cinc.png`, escenes reals del port i bosc a `.tmp/scena-port.png` i `.tmp/scena-bosc.png`, i premi a `.tmp/2d-premi-victoria.png`. Les escenes mostren carretera ampla i decoració exterior diferenciada. Abandonar-les tampoc concedeix monedes.
- README i presentació actualitzats. Es conserva íntegrament el diari anterior, `package-lock.json`, exclusions de Git i dependència `ws`. No s'han executat ordres destructives de Git ni publicat aquests canvis.

### Comprovacions pendents

Les curses de navegador descrites són automatitzades, no conducció manual d'una persona. Queden pendents una LAN física entre dispositius, altres navegadors, Wi-Fi real i lector de pantalla. El saldo local no es comparteix entre dispositius; aquesta és la persistència prevista, sense login.

## Augment de velocitat · 14 de desembre de 2026

- Velocitat màxima de 145 a **174 unitats/s (+20 %)** i acceleració de 100 a **115 unitats/s² (+15 %)**, al mòdul de física compartit pel jugador, bots i servidor.
- Frenada de 200 a 240 unitats/s² i gir de 2,5 a 2,75 radians/s. Els bots augmenten un 20 % les velocitats objectiu, miren més lluny i anticipen obstacles i revolts segons la velocitat. La maniobra de marxa enrere per sortir d'un contacte consumeix temps de simulació.
- La xocolata passa de 48 a 57,6 unitats/s per conservar la proporció respecte a la carretera. La comprovació del segment frena també en entrar al bassal. La marxa enrere conserva el límit de 48. Les vores continuen aturant el kart; la versió de partida no permetia conducció exterior amb un límit propi.
- Solitari i servidor utilitzen el mateix acumulador de temps i passos fixos de 25 ms. El temps sobrant es conserva, independentment dels fotogrames o dels intervals del servidor. A màxima velocitat es recorren 4,35 unitats per pas; es mantenen col·lisions contínues, controls ordenats i validació de meta.

### Verificació

- `npm.cmd test`: **31 proves superades**, incloent quatre proves noves de velocitat i determinisme. Comprovació de sintaxi dels scripts modificats i `git diff --check` correctes.
- Es comproven acceleració, màxima, frenada, límit i entrada a xocolata, sortida del bassal i aturada a la vora als cinc circuits.
- A 174 unitats/s, tots els sòlids dels cinc circuits aturen el kart fins i tot en un contacte entre dos extrems lliures del moviment. Els recorreguts de validació de controls registren exactament tres voltes i la meta a màxima velocitat als cinc circuits.
- Els mateixos mòduls carregats com a client i com a servidor produeixen posicions, velocitats, voltes, controls i recuperacions idèntics a 20, 30, 60, 120 i 144 FPS i amb intervals irregulars.
- **60 bots** completen tres voltes en quinze variants dels cinc circuits, sense cap contacte amb vores o obstacles ni recuperació per bloqueig. En la comparació amb la física anterior, el temps mitjà de cursa baixa un 14,6 % a Galetes, 13,7 % a Xocolata, 13,6 % a Llaminadures, 13,8 % al Port i 14,0 % al Bosc. Les dades locals són a `.tmp/speed-baseline.json` i `.tmp/speed-updated.json`.
- Sales de dos o quatre clients WebSocket completen tres voltes als **cinc circuits**, amb mapa, classificació, temps, guanyador i premi coherents entre clients i endpoint. El temps de simulació de les proves està accelerat i els sockets són locals.
- `npm.cmd run test:browser`: seleccions, variants, sortida, controls, Canvas 2D, minimapa, sala de quatre, cinquena persona rebutjada i abandonament, sense errors de consola o recursos.
- `npm.cmd run test:browser:full`: dues curses completes amb teclat automatitzat en Chrome, victòria en **62,47 s** i quarta posició amb sortida retardada en **82,53 s**. Tres voltes, arribada única, immobilitat després de meta, reinici i saldo correctes. També supera la cursa multijugador de dos contextos, confirmació del premi, missatges repetits, recàrrega i moviment reduït.

Les comprovacions de navegador són automatitzades amb Chrome local. La conducció manual i una LAN física entre dispositius continuen pendents.

## Velocitat arcade i servidor antic detectat · 14 de desembre de 2026

### Diagnosi i canvi físic

La configuració del codi era de 174 unitats/s i 115 unitats/s². El fregament de 65 només actuava sense accelerador. Els bots tenien, a més, un objectiu separat de 153,6 que baixava linealment amb el gir de la carretera; no utilitzaven tota la màxima en recta.

S'ha comprovat també el servidor que ja escoltava al port 3000, amb una sala de prova aïllada de dos clients. Tot i servir el fitxer actualitzat, el procés de Node encara tenia carregada la física antiga: els dos cotxes quedaven limitats a **145**. No hi havia connexions actives quan s'ha verificat el procés `node server.js` propietari del port i s'ha reiniciat amb el codi d'aquest projecte. La mateixa prova posterior confirma **261 per als dos clients** a 2,4 segons de cursa. Les sales de prova s'han tancat. El servidor queda executant-se en segon pla i sense finestra; logs locals a `.tmp/arcade-server*.log`.

| Paràmetre compartit | Configuració anterior | Nova |
| --- | ---: | ---: |
| Màxima en carretera, unitats/s | 174 | 261 (+50 %) |
| Acceleració, unitats/s² | 115 | 120 |
| Temps físic fins a la màxima des de repòs | 1,525 s amb passos de 25 ms | 2,175 s |
| Frenada, unitats/s² | 240 | 420 |
| Gir, radians/s | 2,75 | 3,9 |
| Fregament sense accelerador, unitats/s² | 65 | 65 |
| Xocolata, unitats/s | 57,6 | 57,6 |
| Fora de pista | Aturada al límit | Franja de 32 unitats a 85; aturada al límit exterior |

S'elimina la màxima objectiu separada dels bots. Ara calculen una velocitat de revolt segons la curvatura, el gir disponible i la distància de frenada abans del revolt, i poden arribar a la mateixa màxima de 261 que els humans. Els paràmetres són els mateixos en solitari i servidor; no s'han canviat la càmera ni el ritme del rellotge de joc.

La franja exterior permet tornar a la carretera. Els punts de control i meta continuen exigint moviments dins de la carretera i la recuperació desa només posicions segures de carretera. S'han verificat diverses línies laterals lliures: no reben el límit de xocolata ni d'exterior per error.

### Mesura de la mateixa recta

Galetes, variant 1, mateixa posició inicial de la parrilla, accelerador premut i sense gir; es mesuren **300 unitats reals de desplaçament**.

| Condició | Abans, màxima 174 | Després, màxima 261 |
| --- | ---: | ---: |
| Des de repòs, conducció amb teclat en Chrome | 2,468 s | 2,224 s |
| Temps de paret observat en Chrome | 2,457 s | 2,232 s |
| Sortida a màxima, mateixa geometria i física | 1,724 s | 1,149 s |

Les mesures des de repòs inclouen l'acceleració; la reducció és d'aproximadament el 10 %. A velocitat màxima, el mateix tram tarda un terç menys, corresponent a un 50 % més de distància per segon. Les dades són a `.tmp/straight-before-browser.json`, `.tmp/straight-after-browser.json` i `.tmp/straight-physics.json`. La mesura de navegador i la sala de dos clients s'executen a temps real, sense `timeScale` de prova.

### Verificació executada

- **33 proves superades per grups**: deu de lògica/carretera, sis de velocitat, tres d'arribada, sis de monedes i vuit de servidor. Es comproven 2,175 s d'acceleració, frenada anticipada, límits de superfície, sortida i retorn de l'exterior, absència de progrés a l'exterior, col·lisions contínues, controls i tres metes a 261. Client i servidor mantenen resultats idèntics a 20, 30, 60, 120 i 144 FPS i amb intervals irregulars.
- **60 bots en quinze variants dels cinc circuits**: tots completen tres voltes, arriben a 261, no surten de la carretera, no xoquen i no activen recuperacions. El primer grup de simulacions queda a `.tmp/arcade-bots-first.json`.
- **Cinc curses WebSocket**, de dos o quatre clients: tres voltes de tots els participants i coincidència de classificació, temps, guanyador, premi i endpoint. El controlador de proves amb el rellotge multiplicat per deu no reaccionava prou sovint a aquesta velocitat i va fallar; s'ha reduït l'acceleració de les proves Node a tres i s'han repetit els vuit casos de servidor amb èxit. Aquest ajust és només de proves.
- `node tests/speed-browser.cjs --baseline` abans del canvi i `node tests/speed-browser.cjs` després: recta real amb teclat, acord entre temps físic i rellotge real i dues persones a la màxima del servidor, sense errors de consola o recursos. Disponible com a `npm.cmd run test:browser:speed`.
- `npm.cmd run test:browser:full`, versió final amb **servidor a temps real**: jugador primer en **37,89 s** i quart amb sortida retardada en **57,88 s**. Tres voltes, controls, meta única, immobilitat després d'arribar, premi únic, derrota, reinici i recàrrega correctes. Dos contextos independents completen també la cursa multijugador, amb confirmació del premi, missatges repetits i moviment reduït correctes.
- El primer conductor de teclat automatitzat amb mirada massa llarga i esquiva tardana va topar amb un sòlid. La col·lisió el va aturar, sense travessar-lo. S'ha ajustat la mirada i l'esquiva gradual del conductor de proves, i s'han repetit les curses completes amb èxit; no s'han alterat voltes, posicions ni resultat per forçar-les.
- Comprovació de sintaxi dels scripts modificats i `git diff --check` correctes. Es mantenen Canvas 2D, interfície en català, cinc ambients, seleccions, sales, monedes i la resta de funcionalitats.

Les proves de navegador són automatitzades. No s'ha fet conducció manual ni una prova LAN entre dispositius físics. Cal recarregar qualsevol pestanya del joc que encara tingui el JavaScript anterior en memòria.

## Ajust dinàmic de velocitat en solitari · 15 de desembre de 2026

### Regles i implementació

- `startSolo` activa explícitament l'ajuda per a un jugador humà i tres bots. La simulació del servidor continua sense aquesta opció; els corredors multijugador no tenen estat de bonus i mantenen la base de 261 unitats/s.
- La mateixa classificació del HUD, ordenada per arribades, voltes i controls validats, determina la posició del jugador abans de cada pas físic. No s'utilitzen coordenades ni projeccions sense validar per concedir ajuda.
- Si l'humà és primer, la màxima objectiu dels tres bots és **326,25 (+25 %)**; si deixa de ser primer, és **261**. L'humà té objectius de **261, 274,05, 287,10 i 300,15** segons sigui primer, segon, tercer o quart.
- Cada objectiu es calcula sobre la base original capturada de 261. Mai es multiplica la velocitat anterior. Quan canvia la posició, el límit actual s'interpola cap al nou objectiu durant **un segon**, tant a l'alça com a la baixa. Amb l'accelerador premut, la baixada del límit redueix progressivament la velocitat real.
- Els canvis de posició durant una transició parteixen del límit actual i creen una transició nova. No sumen percentatges ni produeixen sobrepassaments. Cada corredor deixa d'actualitzar el bonus quan arriba; una cursa nova inicialitza tots els límits a 261 i tots els multiplicadors a 1.
- La xocolata conserva el límit de 57,6 i l'exterior el de 85. La frenada dels bots continua depenent de la curvatura i la distància disponible, encara que tinguin bonus; l'anticipació d'obstacles permet una mica més de distància quan la màxima creix.
- A 326,25 unitats/s, un pas de 25 ms podria recórrer 8,15625 unitats, superant el límit de 8 del validador. Ara es divideixen els moviments que superarien 7 unitats en subpassos. Es manté el rebuig de salts de posició, les col·lisions contínues i el temps real; s'aturen els subpassos en col·lisionar o arribar. La física sense bonus conserva els passos previs.
- Es manté el dibuix Canvas 2D i la interfície en català. L'estat de bonus només s'exposa als diagnòstics del solitari per comprovar-ne els límits.

### Proves executades

- `npm.cmd test`: **43 proves superades**, incloent les deu noves de `tests/solo-assistance.cjs`, les regressions de carretera, velocitat, arribada i monedes, i els vuit casos de servidor amb curses als cinc circuits.
- Seqüència de posicions **1 → 2 → 3 → 4 → 3 → 2 → 1**, amb objectius correctes per al jugador i bots en tots dos sentits. Es verifica que una volta validada prevalgui sobre la posició física i que unes coordenades avançades no concedeixin una primera posició.
- Transicions de mig segon i un segon amb valors esperats. Retirada del bonus d'un bot que circula a 326,25, amb accelerador premut: el límit i la velocitat baixen fins a 261 sense una retallada instantània. El jugador passa al límit corresponent a la nova posició.
- **20.000 actualitzacions** amb canvis ràpids de classificació: el jugador sempre queda entre 261 i 300,15 i els bots entre 261 i 326,25. Tornar a primer retira l'ajuda del jugador; tornar a quart deixa el seu objectiu exactament en 300,15.
- Congelació individual del bonus després d'arribar, reinici a zero i eliminació de qualsevol estat d'ajuda en crear una simulació sense l'opció de solitari.
- Xocolata i exterior amb bonus màxim, frenada dels bots abans dels revolts, controls i meta a 326,25, col·lisió sense travessar el sòlid i subpassos de com a màxim 7 unitats.
- Mateix resultat de la simulació amb ajuda a **20, 30, 60, 120 i 144 FPS**. Curses amb ajuda als **cinc circuits**, amb canvis de classificació, tots els corredors acabant tres voltes, sense bloquejos ni recuperacions.
- `npm.cmd run test:browser:full`: dues curses completes de Chrome amb teclat automatitzat. En la primera, el jugador arriba **segon en 36,72 s**; es comproven pujades i baixades reals de posició i límits sempre acotats. En la segona, surt amb retard i arriba **quart en 53,44 s**. Bonus congelat després de meta, una única arribada, tres voltes, reinici sense bonus, recàrrega i saldo correctes. Dos contextos independents completen també una cursa multijugador sense estat d'ajuda, amb resultat coherent, premi només al guanyador, missatges repetits i moviment reduït correctes. Sense errors de consola o recursos.
- `npm.cmd run test:browser:speed`: la recta amb teclat manté límits vàlids i el rellotge real; la sala de dos clients confirma **261 i 261**, sense estat d'ajuda, a 2,25 segons de cursa.
- La prova de navegador anterior pressuposava una victòria en la primera cursa. Amb els bots més ràpids mentre l'humà lidera, aquell resultat ja no està garantit. La prova comprova ara la classificació i el premi reals, sense canviar les regles ni forçar una victòria. El controlador de teclat utilitza el límit dinàmic del jugador, evitant frenar-lo artificialment a la base de 261.
- Comprovació de sintaxi dels scripts modificats i `git diff --check` correctes. README actualitzat amb la taula de bonus i la distinció entre solitari i multijugador.

Les curses de navegador descrites són automatitzades en Chrome local; no substitueixen una partida manual ni una LAN física. Cal recarregar la pàgina per carregar el nou codi de solitari.

## Moviment fluid, interpolació i contactes estables · 15 de desembre de 2026

### Diagnosi abans de modificar la conducció

S'ha instrumentat Chrome amb controls de teclat reals i registre de les posicions que rep el renderer. En una recta de Galetes, variant 1, sense col·lisions ni recuperacions, la física avançava en passos de 25 ms però el solitari dibuixava directament el darrer estat físic. Això repetia la mateixa posició entre passos, tot i continuar executant `requestAnimationFrame`.

| Cadència de RAF | Fotogrames repetits abans, amb velocitat superior a 100 | Després |
| --- | ---: | ---: |
| 30 FPS | 0 %; alternança de passos desiguals | 0 %, passos interpolats |
| 60 FPS | 32,9 % | 0 % |
| 120 FPS | 66,3 % | 0 % |

A velocitat base, el desplaçament màxim observat per dibuix passa d'aproximadament 13,05 a 8,7 unitats a 30 FPS, de 6,525 a 4,35 a 60, i de 6,525 a 2,175 a 120. No s'ha reduït la velocitat: ara es reparteix correctament la mateixa distància entre fotogrames. Registres inicials a `.tmp/smooth-before.json` i `.tmp/smooth-after.json`.

La revisió també ha identificat aquestes fonts secundàries:

- La càmera anticipava un punt obtingut del segment més proper del traçat. En canviar de segment, el seu objectiu podia variar a salts. No hi havia arrodoniment enter de coordenades.
- En empatar voltes i controls, la classificació tornava a ordenar per número de kart, podent canviar artificialment el lideratge i el bonus. La transició del bonus ja es reiniciava només quan canviava l'objectiu; el problema eren aquests canvis artificials d'objectiu.
- En xarxa s'acostava cada dibuix a l'últim paquet, sense interpolar una seqüència temporal de snapshots. En la primera prova del nou buffer, el rellotge ancorat a l'última recepció encara reproduïa irregularitats d'arribada. S'ha corregit el rellotge perquè no retrocedeixi i corregeixi la diferència progressivament.
- La col·lisió descartava tot el moviment del pas ràpid. El kart podia quedar a unes dues unitats del sòlid i avançar després amb petits intents en mantenir el gas. A més, la recuperació automàtica del jugador podia recol·locar-lo després d'un bloqueig prolongat.
- El paisatge principal ja estava desat per circuit; no es regenerava tota la geometria a cada dibuix. La base del minimapa sí que es repintava, i diversos textos del HUD es reassignaven encara que fossin iguals.

### Canvis implementats

- Es conserva la simulació de **25 ms**, la màxima base de **261**, els bonus de **300,15** per a l'humà i **326,25** per als bots, acceleració 120, frenada 420, gir 3,9 i límits de xocolata i exterior. No s'ha accelerat el rellotge ni disminuït la velocitat.
- El solitari conserva els estats anterior i actual de cada kart i interpola només el dibuix amb la fracció de temps sobrant. Els angles utilitzen la diferència circular curta, incloent 359° → 0°. Les dades físiques, classificació i validador continuen sent autoritatives.
- El temps de cada avanç es limita a 100 ms i el romanent acumulat a 125 ms. Perdre el focus o ocultar la pàgina neteja tecles i ordres; reprendre reinicia la referència temporal i l'historial visual. El solitari queda pausat; en grup el servidor continua i es resincronitza la presentació amb l'estat recent.
- Els controls compartits filtren pedals amb una constant de **18 ms** i direcció de **35 ms**: resposta ja en el primer pas, aproximadament el 94 % del gir demanat als 100 ms. Es comprova específicament que deixar el gas continua aplicant fregament i no deixa una ordre positiva residual.
- Els empats de progrés validat conserven l'ordre anterior. La posició estable també s'inclou als snapshots perquè HUD, ajuda i clients coincideixin. Es mantenen la transició de bonus d'un segon, la base original, la retirada del bonus i la congelació en arribar.
- Les col·lisions busquen el primer punt segur del segment, amb marge, i aturen el kart allà. No s'eliminen sòlids, límits ni el rebuig de salts de posició. La recuperació automàtica queda reservada als bots; el jugador pot girar i retrocedir sense recol·locacions periòdiques.
- `js/presentation.js` manté un buffer de snapshots: rivals amb marge de 75 ms, jugador local amb 25 ms i una correcció visual breu. L'extrapolació visual local queda limitada a 25 ms i s'atura si el servidor declara velocitat zero o arribada. Les ordres de teclat s'envien immediatament; cap posició dibuixada s'envia com a moviment vàlid al servidor.
- El rellotge de reproducció de xarxa ajusta gradualment la seva diferència amb els paquets. S'ignoren snapshots antics i es limita la memòria del buffer. La prova amb jitter sintètic verifica que els rivals no retrocedeixin ni facin salts per corregir aquest rellotge.
- La càmera segueix la posició interpolada amb anticipació filtrada segons l'angle del kart, sense dependre del canvi de segment ni arrodonir coordenades. Es desen paisatge i base del minimapa; el HUD només modifica textos que han canviat.

### Proves executades

- `npm.cmd test`: **53 proves superades**, incloent les deu de `tests/smooth.cjs`: distància i màxima conservades, dibuix interpolat a 30/60/120, acumulador limitat, pausa, resposta dels controls, fregament sense gas, angles circulars, empats estables, contacte prolongat, impacte ràpid, snapshots i jitter. També passen les curses de bots als cinc circuits, arribada, monedes i els vuit casos de servidor.
- `npm.cmd run test:browser:smooth`: **sis escenaris en Chrome**, solitari i sala de dos clients a 30, 60 i 120 FPS. Rectes, revolts, esquiva d'obstacles i una volta completa amb canvis de posició en tots dos sentits. Es verifica que no es reconstrueixi el circuit durant la cursa i que la càmera conservi coordenades decimals i desplaçament acotat.
- En els sis escenaris, **zero fotogrames repetits** durant moviment lliure per al kart local i, en xarxa, també per al rival. El solitari arriba a 274,05 segons el bonus; els clients multijugador conserven 261 i no tenen estat d'ajuda.
- Contacte amb un sòlid durant més de tres segons mantenint el gas, sense desplaçament a salts ni recuperació del jugador. Després de la correcció, el desplaçament residual mesurat és de **0 a 0,00027 unitats**, enfront d'aproximadament dues unitats en el contacte que va revelar el buit inicial. La pausa de focus del solitari no acumula temps ni manté tecles premudes.
- Resums a `.tmp/smooth-browser.json`, diagnòstics de xarxa i contacte a `.tmp/smooth-online-*.json` i `.tmp/smooth-contact-*.json`, captures a `.tmp/smooth-solo-*.png` i `.tmp/smooth-online-*.png`. Les cadències es controlen dins de RAF i segueixen el rellotge real; no equivalen a refrescar físicament una pantalla de 120 Hz.
- Comprovació addicional de focus en xarxa a les tres cadències: el servidor continua avançant mentre la finestra perd el focus, es deixen d'enviar ordres del conductor de prova i es reprèn amb el buffer visual resincronitzat. L'error visual després de reprendre queda entre aproximadament 6 i 15 unitats, sense recuperar de cop tot el temps absent. Resultats a `.tmp/smooth-browser-focused.json`.
- `npm.cmd run test:browser:full`: dues curses completes amb teclat automatitzat, jugador segon en **36,71 s** i quart amb retard en **53,59 s**. Tres voltes, arribada única, bonus congelat, immobilitat després de meta, reinici, recàrrega i saldo correctes. Dos contextos independents completen també una cursa multijugador a temps real, amb premi només al guanyador, missatges repetits i moviment reduït correctes.
- `npm.cmd run test:browser`: menú i seleccions, cinc ambients, sortida, controls, Canvas 2D, posicions reals del minimapa, sala de quatre, cinquena persona rebutjada i abandonament sense premi. Sense errors de consola o recursos. Comprovació de sintaxi dels scripts modificats i `git diff --check` correctes.
- Servidor local del port 3000 reiniciat amb la versió final, després de verificar-ne el procés i l'absència de partides connectades. El mòdul nou d'interpolació es carrega amb HTTP 200; no hi ha errors al log del servidor. Cal recarregar la pestanya del joc.

### Pendents i límits de la comprovació

Les proves de conducció són automatitzades, no una valoració manual de sensació o latència dels controls. Queden pendents una pantalla física de 120 Hz, equips diferents, Wi-Fi real amb latència i pèrdua de paquets, i navegadors diferents de Chrome. El jitter s'ha provat amb dades sintètiques i irregularitats locals, sense afirmar una validació d'una xarxa física. Es manté el joc en 2D i la interfície en català.
