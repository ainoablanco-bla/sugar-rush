"use strict";

// Transporte WebSocket. La física y el dibujo siguen en game.js.
window.TinyRacersNetwork = (() => {
  let socket = null;
  let room = null;
  let playerId = null;
  let clockOffset = 0;
  let pingTimer = null;
  let lastPositionAt = 0;
  let lastPongAt = 0;
  const handlers = { state: [], notice: [], disconnect: [], connection: [], correction: [] };
  const emit = (event, value) => handlers[event].forEach((callback) => callback(value));

  function send(message) {
    if (socket?.readyState === WebSocket.OPEN && socket.bufferedAmount < 65536) socket.send(JSON.stringify(message));
  }
  function disconnect(message = "Has sortit de la sala.") {
    clearInterval(pingTimer);
    const previous = socket;
    socket = null;
    const wasInRoom = Boolean(room);
    room = null;
    playerId = null;
    previous?.close();
    emit("connection", false);
    if (wasInRoom) emit("disconnect", message);
  }
  function connect(type, name, code = "") {
    if (window.location.protocol === "file:") {
      emit("notice", "Per jugar en xarxa, obre el joc des del servidor: http://localhost:3000.");
      return;
    }
    if (name.trim().length > 20) { emit("notice", "El nombre puede tener como máximo 20 caracteres."); return; }
    disconnect();
    emit("connection", true);
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const connection = new WebSocket(`${protocol}//${window.location.host}/ws`);
    socket = connection;
    clockOffset = 0;
    lastPositionAt = 0;
    connection.addEventListener("open", () => {
      if (socket !== connection) return;
      send({ type: "ping", sentAt: Date.now() });
      send({ type, name, code, carId: window.TinyRacersSelectedCar || "galleta" });
      lastPongAt = Date.now();
      pingTimer = setInterval(() => {
        if (Date.now() - lastPongAt > 15000) {
          disconnect("El servidor no respon. Partida aturada; torna a connectar-te.");
          return;
        }
        send({ type: "ping", sentAt: Date.now() });
      }, 5000);
    });
    connection.addEventListener("message", (event) => {
      if (socket !== connection) return;
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      if (message.type === "pong") {
        lastPongAt = Date.now();
        // Mitad del viaje de ida y vuelta: ambos equipos usan el reloj del servidor.
        clockOffset = message.serverTime - (Date.now() + message.sentAt) / 2;
      } else if (message.type === "joined") playerId = message.playerId;
      else if (message.type === "state") { room = message.room; emit("state", room); }
      else if (message.type === "correction") emit("correction", message);
      else if (message.type === "notice" || message.type === "error") {
        emit("notice", message.message);
        if (message.type === "error" && !room) connection.close();
      }
    });
    connection.addEventListener("error", () => {
      if (socket === connection) emit("notice", "No es pot connectar al servidor. Comprova l'adreça i que estigui en marxa.");
    });
    connection.addEventListener("close", () => {
      if (socket !== connection) return;
      clearInterval(pingTimer);
      const wasInRoom = Boolean(room);
      socket = null;
      room = null;
      playerId = null;
      emit("connection", false);
      if (wasInRoom) emit("disconnect", "Connexió perduda. La partida s'ha aturat. Torna a entrar a una sala.");
    });
  }

  return {
    get room() { return room; },
    get playerId() { return playerId; },
    serverNow: () => Date.now() + clockOffset,
    on(event, callback) { handlers[event].push(callback); },
    create: (name, carId) => { window.TinyRacersSelectedCar = carId || window.TinyRacersSelectedCar; connect("create", name); },
    join: (name, code, carId) => { window.TinyRacersSelectedCar = carId || window.TinyRacersSelectedCar; connect("join", name, code); },
    leave: () => disconnect(),
    start: () => send({ type: "start" }),
    advance: () => send({ type: "advance" }),
    sendPosition(pose, laps, force = false) {
      const now = Date.now();
      if (!room || (!force && now - lastPositionAt < 50)) return;
      lastPositionAt = now;
      const me = room.players.find((player) => player.id === playerId);
      send({ type: "move", matchId: room.matchId, roundIndex: me?.circuitIndex ?? room.roundIndex, x: pose.x, y: pose.y, angle: pose.angle, speed: pose.speed, laps });
    },
    finishRound(hits) {
      const me = room?.players.find((player) => player.id === playerId);
      if (room) send({ type: "finish", matchId: room.matchId, roundIndex: me?.circuitIndex ?? room.roundIndex, hits });
    },
  };
})();
