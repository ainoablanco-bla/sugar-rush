# Esquema breve de exposición · Tiny Racers

1. **Idea inicial:** carreras de karts pixel art en un mundo de dulces, primero en solitario y después con salas sin cuentas.
2. **Herramientas de IA:** lectura del proyecto, apoyo para estructurar cambios, revisión de código y generación de pruebas reproducibles. La IA no sustituyó la comprobación manual pendiente entre ordenadores.
3. **Prompts importantes:** conservar el juego existente; añadir salas WebSocket sin login; compartir circuitos aleatorios; validar vueltas y resultados en servidor; documentar pruebas reales sin inventarlas.
4. **Evolución:** circuito local → vueltas y obstáculos → salas y conducción compartida → semillas de pistas procedimentales, validación autoritativa y endpoint de partida.
5. **Dificultades:** sincronizar la cuenta atrás, distinguir identidad de color, aislar salas, interpolar rivales y validar el recorrido.
6. **Tecnologías:** HTML, CSS, Canvas 2D, JavaScript, Node.js, HTTP y WebSocket mediante `ws`.
7. **Demostración:** iniciar `npm.cmd start`, abrir dos navegadores con la IP LAN, crear y unirse a una sala, iniciar como anfitrión, conducir, completar rondas, enseñar clasificación y consultar `GET /api/matches/:id`.
8. **Limitación:** falta confirmar la prueba física en dos equipos, firewall, latencia y revisión visual final en navegador.
