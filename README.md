# Tiny Racers

Proyecto de clase **DevChallenge3**: karts en un mundo de dulces pixel art, con juego individual y salas de **2 a 4 jugadores** desde ordenadores distintos. Se conservan los tres circuitos, obstáculos y tres vueltas por ronda. El modo de red usa un servidor Node.js y WebSockets, sin login.

## Ejecutar

Instala Node.js **22 o superior** en el ordenador que hará de servidor. Desde PowerShell, en la carpeta del proyecto:

```powershell
cd C:\Users\ainoa\OneDrive\Escritorio\tiny-racers
npm.cmd ci
npm.cmd start
```

Abre <http://localhost:3000>. Detén el servidor con `Ctrl+C`. La dependencia `ws` está fijada en `package-lock.json`; `node_modules` no se versiona. En otras terminales también puedes usar `npm ci` y `npm start`.

**JUGAR SOL** conserva el modo individual. Este modo también funciona abriendo `index.html` directamente, pero las salas necesitan abrir la página servida por Node; Live Server y el servidor Python anterior no proporcionan WebSockets.

## Conectar dos ordenadores en la misma red

1. Conecta ambos a la misma red local. Solo el ordenador servidor necesita instalar y arrancar Node con los comandos anteriores; debe mantener esa terminal abierta.
2. En otra terminal del servidor ejecuta `ipconfig` y busca la **Dirección IPv4** del adaptador Wi-Fi o Ethernet activo. Ejemplo: `192.168.1.50`.
3. En ambos equipos abre `http://192.168.1.50:3000`, sustituyendo la IP por la real. El servidor también puede usar `http://localhost:3000`. En el segundo equipo, `localhost` apuntaría a ese segundo equipo y no al servidor.
4. Cada persona escribe su nombre. La primera pulsa **CREAR SALA** y comparte el código de cinco caracteres. La otra introduce ese código y pulsa **ENTRAR**.
5. Ambos deben ver la misma lista, con nombres, identificadores J1/J2 y colores distintos. Solo el creador puede pulsar **INICIAR PARTIDA**, habilitado a partir de dos jugadores.
6. La ronda y la cuenta atrás son compartidas. Después de ¡YA!, haz clic en el circuito si perdió el foco y conduce con WASD o flechas. Debes ver los dos karts con su nombre e identificación.
7. Para comprobar una desconexión, cierra una pestaña o pulsa **SORTIR DE LA SALA**. El otro equipo recibe un mensaje y desaparece ese kart. Con menos de dos jugadores, el servidor devuelve la partida a la espera; con dos o más restantes puede continuar. Si sale el creador, el primero que queda asume ese papel.

El servidor escucha en `0.0.0.0:3000`. Si el segundo equipo no puede abrir la página, permite Node.js en el firewall para **redes privadas**, comprueba la IP y evita redes de invitados con aislamiento entre dispositivos. Desde el segundo equipo puedes comprobar el puerto con `Test-NetConnection -ComputerName 192.168.1.50 -Port 3000`.

Si necesitas una regla explícita en Windows, ejecuta **en PowerShell como administrador del servidor**, solo para tu red privada:

```powershell
New-NetFirewallRule -DisplayName "Tiny Racers TCP 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private
```

No se ha modificado automáticamente el firewall. Para repetir pruebas en el mismo ordenador puedes abrir dos pestañas con nombres distintos; eso no sustituye la prueba entre dos equipos físicos.

## Qué comparte el servidor

- Salas en memoria, código, participantes, colores, creador, ronda, salida, hora común de inicio y estado del campeonato.
- Posiciones a unos **20 envíos por segundo**; cada navegador conserva la física existente para su kart e interpola los demás. El servidor comprueba formato, límites básicos de movimiento y obstáculos, y corrige posiciones rechazadas. No hay colisión entre karts en esta fase.
- Reloj sincronizado mediante ping/pong y hora absoluta de salida. En red, cambiar de pestaña detiene tu kart, pero **no pausa la cuenta de los demás**.
- Resultados y puntos provisionales comunicados por los clientes. La ronda espera a que todos los participantes restantes terminen; solo el creador continúa o reinicia para todos. Los tres trazados siguen un orden fijo.
- Mensajes de salida y pérdida del servidor; un latido detecta conexiones que dejan de responder en aproximadamente 20 segundos. Tras una pérdida de conexión debes volver a entrar; no hay recuperación automática de identidad ni de partidas interrumpidas. Si una carrera sigue en marcha, se rechazan las entradas tardías. Las salas vacías se borran y reiniciar el servidor borra todas.

**Pendientes para la siguiente fase:** generación aleatoria compartida y validación de vueltas/llegada/ganador en el servidor. Actualmente los clientes calculan sus vueltas y notifican el final; los puntos de red no constituyen una clasificación competitiva validada. Se muestran los resultados sin declarar ganador.

## Controles

| Acción | WASD | Flechas |
| --- | --- | --- |
| Acelerar | W | ↑ |
| Frenar y después retroceder | S | ↓ |
| Girar a la izquierda | A | ← |
| Girar a la derecha | D | → |

El kart necesita moverse para girar; si está bloqueado por un borde o un obstáculo puede girar también parado. Al soltar el acelerador pierde velocidad. Cambiar de ventana o pestaña limpia las teclas y detiene tu kart. Haz clic en el canvas para recuperar el control. Se necesita teclado; no hay controles táctiles.

Los bordes exterior e interior impiden salir de la pista. Se mantiene el borde visual fino de glaseado de 2 píxeles y el radio de colisión del kart de unos 14 píxeles.

## Campeonato y obstáculos

Las rondas siguen un orden fijo para aumentar la dificultad y garantizar que nunca se repita circuito dentro del campeonato:

| Ronda | Circuito | Trazado | Obstáculos | Anchura de pista |
| --- | --- | --- | --- | --- |
| 1 | Val de Vainilla | Rectas largas, chicane lateral y estrechamiento gradual | 1 charco, 1 caramelo, 1 galleta | 88 px; mínimo 68 |
| 2 | Circuit de Cacao | Horquilla hacia el interior y chicane izquierda | 2 charcos, 2 caramelos, 1 galleta | 80 px; mínimo 64 |
| 3 | Fàbrica de Galetes | Varias curvas cerradas, eses y paso estrecho | 3 charcos, 2 caramelos, 2 galletas | 76 px; mínimo 58 |

Cada pista tiene puntos de trazado y posiciones de obstáculos propios. La interfaz muestra nombre, dificultad, ronda, vueltas, controles y puntos.

Antes de cada ronda se muestran su número, su nombre y la cuenta **3, 2, 1, ¡YA!**. Durante los números se ignoran aceleración, reversa y giro. En individual la cuenta se pausa al perder foco; en red avanza según el reloj compartido del servidor. Las teclas pulsadas durante la cuenta no quedan almacenadas para la salida.

- **Chocolate:** tocar el charco limita la velocidad a 38 px/s, también en reversa. Se puede atravesar; al salir vuelve la aceleración habitual hasta 115 px/s hacia delante.
- **Caramelos y galletas:** son sólidos. El contacto detiene el desplazamiento y pone la velocidad a cero. Puedes girar parado y retroceder para salir, incluso si estás exactamente en contacto; hay espacio para esquivarlos. La salida tiene una zona libre de obstáculos.
- Los árboles y dulces del jardín siguen siendo decoración. Los obstáculos físicos están sobre la carretera.

Se mantienen los controles visibles **1 → 2 → 3 → META**, colocados en rectas para evitar cruces falsos de tramos cercanos. Se añaden **zonas de paso internas**, espaciadas unos 50 píxeles a lo largo del trazado y recorridas en orden y hacia delante. No aparecen nuevas marcas ni instrucciones en la pista. Estas zonas permiten conducir por ambos lados de las curvas, pero impiden sumar una vuelta visitando solo los tres controles mediante un atajo.

El primer paso por meta al salir no suma vuelta. Un cruce inverso o fuera de orden reinicia el progreso de la vuelta actual; las vueltas completadas se conservan. Repetir la meta sin recorrer el circuito o saltarse una zona interna no puntúa.

Cada ronda termina al completar **tres vueltas válidas**. Se conceden **100 puntos más una bonificación de hasta 50**, que baja 5 puntos por cada choque con un caramelo o galleta. Mantener el acelerador contra el mismo obstáculo cuenta como un solo contacto hasta separarse de él. Chocolate y bordes no descuentan puntos.

Entre rondas aparece una tabla con los circuitos completados y sus puntos. Al pulsar **SEGÜENT RONDA**, se carga el siguiente trazado y sus obstáculos, con una nueva cuenta atrás. El kart vuelve a la salida con velocidad cero; se reinician teclas, controles, pasos internos, vueltas y choques de la ronda. Se conserva la puntuación acumulada.

Tras la tercera ronda, en individual aparece la **clasificación final local** con el total y el desglose de las tres carreras. En red aparecen los resultados de los participantes sin asignar un ganador; el creador puede reiniciar el campeonato para todos. **TORNAR A JUGAR** reinicia ronda, puntos, resultados, cuenta atrás y estado del kart. Recargar una página conectada cierra su conexión y abandona la sala.

## Estructura y decisiones

```text
tiny-racers/
├── index.html              # Canvas, pantallas y marcadores
├── server.js               # HTTP, salas, WebSockets y estado compartido
├── package.json            # Arranque, pruebas y dependencia ws
├── package-lock.json       # Instalación reproducible
├── css/styles.css          # Paleta pastel y adaptación de tamaño
├── js/
│   ├── track.js            # Trazados, estrechamientos, obstáculos y dibujo
│   ├── race.js             # Pasos internos, vueltas y puntos del campeonato
│   ├── network.js          # Conexión, mensajes, latidos y reloj de red
│   ├── lobby.js            # Crear/unirse, participantes y controles del creador
│   └── game.js             # Cuenta atrás, física, rondas y clasificación
├── tests/
│   ├── phase2.cjs          # Reglas, geometría, pasos libres e integración
│   ├── game-harness.cjs    # DOM/Canvas simulado para ejecutar el juego real
│   └── multiplayer.cjs    # Servidor y varios clientes WebSocket reales
├── docs/diario-ia.md        # Historial y pruebas realizadas/pendientes
└── README.md
```

Los scripts clásicos se cargan con `defer`: track, race, network, game y lobby. No se necesita compilación. `track.js` también exporta la geometría para reutilizarla desde Node. El servidor publica solo los archivos del juego, nunca `.env`, `.git` ni `node_modules`.

En `track.js`, los puntos se unen en un circuito cerrado. El tercer valor opcional de un punto indica su semianchura; se interpola para crear estrechamientos graduales. `roadClearance` calcula el espacio respecto al borde para compartir geometría entre dibujo y colisiones. `pointAt(distance)` sitúa salida, marcas y obstáculos a lo largo del recorrido. Los obstáculos se definen por tipo, fracción del recorrido, desplazamiento lateral y radio.

El contacto usa la distancia del obstáculo a todo el segmento recorrido por el kart, sumando ambos radios. Esto evita atravesar un sólido entre dos fotogramas o en marcha atrás. Si el kart ya está en contacto, se permite moverse alejándose del obstáculo. El estado de chocolate se comprueba en la posición actual después de mover: desaparece al dejar de tocar el charco y la aceleración habitual vuelve en el siguiente fotograma.

`race.js` conserva tres vueltas por carrera y `createChampionship()`, que acumula resultados y evita premiar dos veces la misma ronda. `nextPass` guarda la siguiente zona interna pendiente; solo se suma una vuelta con todos los pasos y controles recorridos. `game.js` coordina `startChampionship`, `startRound`, `updateCountdown` y `finishRace`. La cuenta utiliza el mismo bucle de animación y no aplica física mientras sus números están activos.

El lienzo lógico pasa a **720 × 450** para dar espacio a curvas y obstáculos; conserva la proporción 8:5 y el escalado `pixelated`. El arte sigue hecho con rectángulos originales. El fondo solo se recalcula al cargar pista; el kart y las marcas se dibujan cada fotograma. El límite de tiempo por fotograma sigue siendo 0,05 s.

## Cómo probar

1. **Salida y cuenta atrás:** pulsa JUGAR SOL o inicia desde una sala con dos jugadores. Comprueba ronda y nombre antes de 3, 2, 1, ¡YA! Mantén W/A o flechas durante los números: no debe moverse ni girar. En red, compara ambas pantallas y verifica que perder foco en una no detiene la cuenta de la otra.
2. **Obstáculos:** conduce sobre un charco y observa la reducción de velocidad; sal de él y comprueba que puedes acelerar otra vez. Choca con un caramelo y con una galleta: deben detenerte. Mantén W contra ellos, gira parado y retrocede con S para escapar. Prueba también las flechas.
3. **Pasos y curvas:** completa cada circuito, utilizando ambos lados para esquivar sólidos. Prueba las chicanes, las horquillas y los estrechamientos; los bordes deben seguir impidiendo salir de la pista.
4. **Vueltas:** al salir, la meta debe mantener 0/3. Recorre el circuito completo y sus controles antes de cruzarla. Repite la meta hacia delante/atrás sin hacer el circuito: no debe sumar vueltas. Intenta cortar una chicane y omitir parte del recorrido: no debe aceptar la vuelta si faltan pasos internos.
5. **Cambio de ronda:** completa tres vueltas y revisa la tabla de resultados. Pulsa SEGÜENT RONDA. Comprueba el nombre nuevo, el trazado y obstáculos diferentes, la cuenta atrás, la salida libre y los contadores a cero. Los puntos deben conservarse. Repite para la tercera ronda.
6. **Puntuación:** una ronda sin choques con sólidos suma 150 puntos. Un solo contacto suma 145; mantener el acelerador contra el mismo sólido no debe restar más. La bonificación nunca baja de cero.
7. **Final y reinicio:** después de tres rondas debe aparecer la clasificación final con el total y los tres resultados, sin una cuarta ronda. TORNAR A JUGAR vuelve a ronda 1, puntos 0, controles y vueltas 0, resultados anteriores borrados y una nueva cuenta atrás.
8. **Regresión:** cambia de pestaña con una tecla pulsada y vuelve; comprueba parada y recuperación del foco. Revisa botones con Tab/Enter, consola F12, tamaños de ventana y distintos navegadores. En ventanas pequeñas la tarjeta de resultados permite desplazamiento vertical.

## Pruebas automáticas realizadas

Desde la raíz:

```powershell
npm.cmd test
```

La batería pasó con los scripts reales y DOM/Canvas simulado. Comprueba tres trazados y distribuciones distintos; límites, zona de salida libre y paso local alrededor de cada sólido; vueltas completas por el centro y por ambos lados, pasos internos omitidos, sentido inverso y meta repetida; cuenta 3/2/1/YA a 30/60/120 FPS con posición/orientación inmóviles y pausa al perder foco/visibilidad; transición de las tres rondas, puntos acumulados, tablas, clasificación y reinicio completo. También prueba los nueve sólidos a 30/60/120 FPS, separación desde contacto exacto, giro y salida marcha atrás, y los seis charcos con recuperación de aceleración al salir.

Las siete pruebas de red abren un servidor HTTP/WebSocket y clientes reales en puertos locales. Comprueban salas y códigos, colores/identificadores, mínimo de dos y máximo de cuatro, permisos del creador, aislamiento, hora compartida, bloqueo antes de salida, intercambio de posiciones, correcciones básicas, tres rondas, puntos provisionales, reinicio, entradas tardías, cambio de creador y limpieza al desconectar. También se ejecutan `network.js`, `lobby.js` y `game.js` con DOM/Canvas simulado: dos clientes conducen, dibujan ambos karts y pasan de ronda. Se comprueban pérdida del servidor, timeout y rutas HTTP privadas.

Para las llegadas de la integración se prepara el estado con dos vueltas, los controles y los pasos internos completados y se conduce hasta meta. Las tres vueltas completas se verifican por separado en las reglas mediante posiciones del recorrido; no se afirma haber conducido todo el campeonato con teclado.

**Pendiente en navegador y dos ordenadores físicos:** confirmar acceso por IP/firewall, movimiento y latencia bajo Wi-Fi real, cuenta atrás en ambas pantallas, cierre de pestaña y pérdida real de red, las tres rondas completas, presentación de sala/resultados, consola, foco, accesibilidad y navegadores distintos. Las conexiones automáticas se probaron dentro de un solo ordenador y no renderizan CSS.

El punto de continuación y las tareas pendientes para la próxima sesión están documentados al final de `docs/diario-ia.md`.

## Implementación actual: pistas aleatorias y resultados validados

Cada campeonato crea tres semillas nuevas. `createRandomTrack(seed)` genera puntos de una pista cerrada, cambia radios, curvas y obstáculos, comprueba la salida y usa la misma semilla en todos los clientes de una sala.

En una sala el servidor conserva el progreso de cada piloto: movimiento permitido, zonas de paso, sentido de la meta y tres vueltas. El cliente no puede enviar una vuelta o proclamarse ganador. Una ronda termina cuando llegan todos o tras tres minutos; los demás aparecen como `no finalizado`. El desempate es determinista: puntuación y después identificador estable (`J1`, `J2`, ...).

El estado temporal se consulta con `GET /api/matches/:id`. Devuelve `status`, `round`, `participants`, `standings` y `winner` cuando termina. El resultado se conserva mientras el proceso Node siga activo; no hay base de datos.

La prueba LAN entre dos ordenadores físicos debe hacerse abriendo `http://IP_LOCAL_DEL_SERVIDOR:3000` en el segundo ordenador: nunca `localhost`, porque allí apuntaría al propio segundo ordenador.

## Reglas actuales de la carrera

La pantalla inicial ofrece **1 jugador** y **2 jugadores**. El modo de 1 jugador crea tres bots con identificadores `B1`, `B2` y `B3`, velocidades distintas y la misma validación de trazado que el piloto local. El modo de 2 jugadores muestra crear/unirse a sala y no usa cuentas.

Ahora hay una sola carrera de tres vueltas: cada vuelta usa uno de los tres circuitos generados al principio. Cada piloto cambia de circuito al completar su propia vuelta; la posición y los rivales de otros circuitos no se mezclan. El tiempo total no se reinicia. La clasificación prioriza circuito completado, después zonas de paso y finalmente el tiempo de llegada. El servidor conserva al ganador y marca `no finalizado` al vencer el límite.

Los resultados se consultan con `GET /api/matches/:id` y contienen `status`, `round`, `participants`, `standings` y `winner`. Las salas mantienen la misma secuencia de semillas para todos los clientes. Las pantallas antiguas de puntos y de avance manual entre rondas ya no forman parte del flujo actual.

### Pruebas actuales

```powershell
npm.cmd ci
npm.cmd test
```

`tests/phase2.cjs` se ha actualizado: comprueba tres mapas aleatorios, una vuelta válida por circuito y la aparición de los tres bots mediante el juego real sobre DOM/Canvas simulado. La comprobación visual en navegador y la conexión LAN entre dos equipos deben distinguirse de esas simulaciones.

## Versión 3D actual

La carrera usa WebGL nativo mediante [js/renderer3d.js](./js/renderer3d.js), sin CDN ni login. La carretera, los bordes, obstáculos y karts se dibujan como volúmenes 3D; la cámara se coloca detrás y por encima del kart local y sigue su orientación suavemente. Los cuatro modelos son Galleta, Gominola, Cupcake y Bastón de caramelo. Comparten prestaciones, pero cambian carrocería, ruedas y decoración.

El flujo es: menú → selección 3D de coche → carrera local con tres bots o sala de 2 jugadores → resultado. El minimapa fijo de la esquina usa el trazado real del circuito actual, meta, orientación del jugador y rivales del mismo circuito. El jugador local se marca con un borde claro además del color.

El servidor sigue siendo el responsable de las semillas, la validación, los cambios individuales de circuito y el ganador. El `carId` elegido se envía al crear o unirse a la sala y se comparte en los estados WebSocket.

Si el navegador no ofrece WebGL, la carrera 3D no puede renderizarse; se debe usar un navegador moderno con WebGL habilitado. Esta comprobación de compatibilidad no se puede sustituir por el canvas simulado de Node.

### Verificación de esta versión

- `npm.cmd test`: pruebas de semillas, reglas de una vuelta, bots, dos clientes, carencia de llegada falsa, aislamiento de salas y endpoint.
- Navegador integrado: menú 1/2 jugadores, selección de Galleta, previsualización WebGL, arranque de pista aleatoria, cámara 3D/minimapa y ausencia de errores de consola observables.
- Pendiente real: completar manualmente las tres vueltas con teclado, probar los cuatro modelos conduciendo, y verificar una carrera WebGL entre dos ordenadores físicos de la misma red.
