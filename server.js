"use strict";

const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { randomInt } = require("node:crypto");
const { WebSocketServer, WebSocket } = require("ws");
const tracks = require("./js/track.js");

const colors = ["#e9769c", "#60bcca", "#aa88d5", "#e3aa45"];
const files = ["index.html", "css/styles.css", "js/track.js", "js/race.js", "js/renderer3d.js", "js/network.js", "js/lobby.js", "js/game.js"];
const mime = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };

function createGameServer({ countdownMs = 3000, tickMs = 50, heartbeatMs = 10000 } = {}) {
  const rooms = new Map();
  const matches = new Map();
  const circuits = Array.from({ length: tracks.totalTracks }, (_, index) => tracks.createTrack(index));
  const server = http.createServer(async (request, response) => {
    const match = new URL(request.url, "http://localhost").pathname.match(/^\/api\/matches\/([A-Za-z0-9-]+)$/);
    if (request.method === "GET" && match) {
      const saved = matches.get(match[1]);
      if (!saved) { response.writeHead(404, { "Content-Type": "application/json" }).end(JSON.stringify({ error: "Partida desconocida" })); return; }
      response.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }).end(JSON.stringify(saved));
      return;
    }
    let file;
    try { file = new URL(request.url, "http://localhost").pathname.slice(1) || "index.html"; }
    catch { response.writeHead(400).end(); return; }
    // Solo se publican los archivos del juego; nunca .env, .git ni node_modules.
    if (!["GET", "HEAD"].includes(request.method) || !files.includes(file)) {
      response.writeHead(404).end("No trobat");
      return;
    }
    try {
      const content = await fs.readFile(path.join(__dirname, file));
      response.writeHead(200, { "Content-Type": `${mime[path.extname(file)]}; charset=utf-8`, "Cache-Control": "no-store" });
      response.end(request.method === "HEAD" ? undefined : content);
    } catch { response.writeHead(500).end("No s'ha pogut carregar el joc"); }
  });
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  server.on("upgrade", (request, socket, head) => {
    if (request.url !== "/ws") { socket.destroy(); return; }
    // El navegador debe conectar desde la página servida por este mismo equipo.
    if (request.headers.origin) {
      try {
        if (new URL(request.headers.origin).host !== request.headers.host) { socket.destroy(); return; }
      } catch { socket.destroy(); return; }
    }
    wss.handleUpgrade(request, socket, head, (ws) => wss.emit("connection", ws));
  });

  function send(socket, message) {
    if (socket.readyState === WebSocket.OPEN && socket.bufferedAmount < 65536) socket.send(JSON.stringify(message));
  }
  function broadcast(room, message) {
    for (const player of room.players.values()) send(player.socket, message);
  }
  function snapshot(room) {
    return {
      type: "state", serverTime: Date.now(),
      room: {
        code: room.code, hostId: room.hostId, phase: room.phase,
        roundIndex: room.roundIndex, circuitIndex: room.roundIndex, matchId: room.matchId, startAt: room.startAt,
        trackSeed: room.trackSeeds?.[room.roundIndex] || 0, trackSeeds: room.trackSeeds || [], deadline: room.deadline,
        players: [...room.players.values()].map(({ socket, lastMoveAt, ...player }) => player),
      },
    };
  }
  const publish = (room) => broadcast(room, snapshot(room));
  const notice = (room, message) => broadcast(room, { type: "notice", message });

  function makeCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code;
    do { code = Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join(""); } while (rooms.has(code));
    return code;
  }

  function startPlayerCircuit(room, player, index, slot = 0) {
    const track = room.tracks[index];
    const point = track.pointAt(-28 - Math.floor(slot / 2) * 34);
    const offset = slot % 2 === 0 ? -16 : 16;
    player.circuitIndex = index;
    player.spawn = { x: point.x - Math.sin(point.angle) * offset, y: point.y + Math.cos(point.angle) * offset, angle: point.angle, speed: 0 };
    player.pose = { ...player.spawn };
    player.laps = index;
    player.finished = false;
    player.serverRace = createServerRace(track);
    player.lastMoveAt = room.startAt;
  }

  function startRound(room) {
    room.phase = "countdown";
    room.startAt = Date.now() + countdownMs;
    [...room.players.values()].forEach((player, index) => startPlayerCircuit(room, player, 0, index));
    publish(room);
  }

  function checkRoundFinished(room) {
    if (room.phase === "racing" && ([...room.players.values()].every((player) => player.finished) || Date.now() >= room.deadline)) {
      for (const player of room.players.values()) if (!player.finished) player.results.push({ points: 0, status: "no finalizado" });
      room.phase = "finished";
      saveMatch(room);
      publish(room);
    }
  }

  function saveMatch(room) {
    if (!room.matchId) return;
    const ranking = [...room.players.values()].map((player) => ({ id: player.id, name: player.name, circuitIndex: player.circuitIndex || 0, progress: player.serverRace?.nextPass || 0, score: player.score, finished: player.finished, finishTime: player.finishTime || null, results: player.results })).sort((a, b) => {
      if (a.finished !== b.finished) return a.finished ? -1 : 1;
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      return b.circuitIndex - a.circuitIndex || b.progress - a.progress || a.id.localeCompare(b.id);
    });
    matches.set(String(room.matchId), { id: String(room.matchId), status: room.phase, round: Math.max(room.roundIndex + 1, ...ranking.map((item) => item.circuitIndex + 1)), participants: ranking, standings: ranking, winner: room.phase === "finished" ? ranking[0]?.id || null : null, updatedAt: new Date().toISOString() });
  }

  // Validador pequeño y determinista del recorrido. Solo avanza al siguiente
  // punto de paso y exige cruzar la meta en sentido correcto; el cliente no
  // puede declarar vueltas o ganador enviando un número distinto.
  function createServerRace(track) {
    const nearest = (pose) => {
      let best = 0; let distance = Infinity;
      for (let d = 0; d < track.length; d += 8) {
        const point = track.pointAt(d);
        const value = Math.hypot(pose.x - point.x, pose.y - point.y);
        if (value < distance) { distance = value; best = d; }
      }
      return best;
    };
    return { laps: 0, finished: false, nextPass: 0, distance: null, update(from, to) {
      if (this.finished) return;
      const current = nearest(to);
      if (this.distance === null) { this.distance = nearest(from); return; }
      const advanced = current >= this.distance ? current - this.distance : current + track.length - this.distance;
      if (advanced > 0 && advanced < track.length * 0.35) {
        const previousDistance = this.distance;
        this.distance = current;
        while (this.nextPass < track.passPoints.length && Math.hypot(to.x - track.passPoints[this.nextPass].x, to.y - track.passPoints[this.nextPass].y) < track.passPoints[this.nextPass].halfWidth - 8) this.nextPass += 1;
        if (this.nextPass === track.passPoints.length && current < 35 && previousDistance > track.length - 80) {
          this.laps += 1; this.nextPass = 0; this.distance = current;
          if (this.laps >= 3) this.finished = true;
        }
      }
    } };
  }

  wss.on("connection", (socket) => {
    let room = null;
    let player = null;
    socket.alive = true;
    socket.on("pong", () => { socket.alive = true; });
    socket.on("error", () => {}); // El cierre notifica y limpia la sala.
    const error = (message) => send(socket, { type: "error", message });

    function leave() {
      if (!room || !player) return;
      const previousRoom = room;
      previousRoom.players.delete(player.id);
      notice(previousRoom, `${player.name} (${player.id}) s'ha desconnectat.`);
      if (previousRoom.players.size === 0) rooms.delete(previousRoom.code);
      else {
        if (previousRoom.hostId === player.id) {
          previousRoom.hostId = previousRoom.players.keys().next().value;
          notice(previousRoom, `${player.name} ha sortit. El primer participant restant és ara el creador de la sala.`);
        }
        // La desconexión no bloquea al piloto restante: puede acabar esta
        // ronda solo y los no conectados quedan fuera de la clasificación.
        if (previousRoom.phase !== "lobby" && previousRoom.players.size === 0) previousRoom.phase = "finished";
        else checkRoundFinished(previousRoom);
        publish(previousRoom);
      }
      room = null;
      player = null;
    }
    socket.on("close", leave);
    socket.on("message", (data, isBinary) => {
      let message;
      try { if (isBinary) throw new Error(); message = JSON.parse(data.toString()); }
      catch { error("Missatge no vàlid."); return; }
      if (!message || typeof message !== "object") { error("Missatge no vàlid."); return; }
      if (message.type === "ping") {
        if (Number.isFinite(message.sentAt)) send(socket, { type: "pong", sentAt: message.sentAt, serverTime: Date.now() });
        return;
      }
      if (message.type === "leave") { leave(); send(socket, { type: "left" }); return; }
      if (message.type === "create" || message.type === "join") {
        if (room) { error("Ja ets en una sala."); return; }
        let name = typeof message.name === "string" ? message.name.trim().replace(/[\x00-\x1f]/g, "") : "";
        if (name.length > 20) { error("El nom puede tener como máximo 20 caracteres."); return; }
        let target;
        if (message.type === "create") {
          if (rooms.size >= 100) { error("Servidor ple. Prova-ho més tard."); return; }
          const code = makeCode();
          target = { code, hostId: null, phase: "lobby", roundIndex: 0, matchId: 0, startAt: 0, deadline: 0, nextId: 1, players: new Map() };
          rooms.set(code, target);
        } else {
          const code = typeof message.code === "string" ? message.code.trim().toUpperCase() : "";
          target = rooms.get(code);
          if (!target) { error("No existeix cap sala amb aquest codi."); return; }
          if (target.phase !== "lobby") { error("La partida ja ha començat. Espera una nova sala."); return; }
          if (target.players.size >= colors.length) { error("Sala plena: màxim 4 jugadors."); return; }
        }
        room = target;
        if (!name) name = `Jugador ${room.nextId}`;
        const color = colors.find((value) => ![...room.players.values()].some((item) => item.color === value));
        const carId = ["galleta", "gominola", "cupcake", "baston"].includes(message.carId) ? message.carId : "galleta";
        player = {
          id: `J${room.nextId++}`, name, carId, color, pose: null, spawn: null,
          laps: 0, finished: false, score: 0, results: [], socket, lastMoveAt: 0,
        };
        room.players.set(player.id, player);
        if (!room.hostId) room.hostId = player.id;
        send(socket, { type: "joined", playerId: player.id });
        publish(room);
        return;
      }
      if (!room || !player) { error("Primer crea una sala o entra amb un codi."); return; }
      if (message.type === "start" || message.type === "advance") {
        if (room.hostId !== player.id) { error("Només el creador pot continuar."); return; }
        if (room.players.size < (message.type === "start" ? 2 : 1)) { error(message.type === "start" ? "Calen almenys dos jugadors." : "No queda cap pilot actiu."); return; }
        if (message.type === "start") {
          if (!["lobby", "finished"].includes(room.phase)) { error("La partida ja està en marxa."); return; }
          room.roundIndex = 0;
          room.matchId += 1;
          room.trackSeeds = Array.from({ length: 3 }, () => randomInt(1, 0x7fffffff));
          room.tracks = room.trackSeeds.map((seed) => tracks.createRandomTrack(seed));
          for (const item of room.players.values()) { item.score = 0; item.results = []; }
        } else { error("La carrera cambia de circuito automáticamente para cada piloto."); return; }
        room.deadline = Date.now() + countdownMs + 180000;
        startRound(room);
        saveMatch(room);
      } else if (message.type === "move") {
        if (room.phase !== "racing" || Date.now() < room.startAt || player.finished || message.matchId !== room.matchId || message.roundIndex !== player.circuitIndex) return;
        const { x, y, angle, speed, laps } = message;
        if (![x, y, angle, speed].every(Number.isFinite) || Math.abs(angle) > 100000 || Math.abs(speed) > 115 || !Number.isInteger(laps) || laps < 0 || laps > 3) return;
        const track = room.tracks[player.circuitIndex];
        const elapsed = Math.max(0, (Date.now() - player.lastMoveAt) / 1000);
        if (Math.hypot(x - player.pose.x, y - player.pose.y) > Math.min(100, elapsed * 140 + 8) ||
            !track.canPlaceKart(x, y, 10) || track.solidBetween(player.pose, { x, y }, 10 * Math.SQRT2)) {
          send(socket, { type: "correction", matchId: room.matchId, roundIndex: room.roundIndex, pose: player.pose });
          return;
        }
        player.serverRace.update(player.pose, { x, y });
        if (laps !== player.serverRace.laps) { send(socket, { type: "correction", matchId: room.matchId, roundIndex: room.roundIndex, pose: player.pose }); return; }
        player.pose = { x, y, angle, speed };
        player.laps = player.serverRace.laps;
        player.lastMoveAt = Date.now();
        if (player.serverRace.finished) { saveMatch(room); }
      } else if (message.type === "finish") {
        if (room.phase !== "racing" || player.finished || message.matchId !== room.matchId || message.roundIndex !== room.roundIndex) return;
        if (!Number.isInteger(message.hits) || message.hits < 0 || message.hits > 10000 || !player.serverRace?.finished) return;
        const points = 100 + Math.max(0, 50 - message.hits * 5);
        player.results.push({ points, hits: message.hits });
        player.score += points;
        player.pose.speed = 0;
        if (player.circuitIndex < 2) {
          startPlayerCircuit(room, player, player.circuitIndex + 1, [...room.players.keys()].indexOf(player.id));
        } else {
          player.finished = true;
          player.finishTime = Date.now();
          player.laps = 3;
        }
        checkRoundFinished(room);
        publish(room);
      }
    });
  });

  const tick = setInterval(() => {
    for (const room of rooms.values()) {
      if (room.phase === "countdown" && Date.now() >= room.startAt) room.phase = "racing";
      if (room.phase === "racing") checkRoundFinished(room);
      if (["countdown", "racing"].includes(room.phase)) publish(room);
    }
  }, tickMs);
  const heartbeat = setInterval(() => {
    for (const socket of wss.clients) {
      if (!socket.alive) { socket.terminate(); continue; }
      socket.alive = false;
      socket.ping();
    }
  }, heartbeatMs);

  return {
    server,
    close() {
      clearInterval(tick);
      clearInterval(heartbeat);
      for (const socket of wss.clients) socket.terminate();
      wss.close();
      return new Promise((resolve) => server.close(resolve));
    },
  };
}

if (require.main === module) {
  const game = createGameServer();
  const port = Number(process.env.PORT || 3000);
  game.server.on("error", (error) => { console.error(`No se puede iniciar: ${error.message}`); process.exitCode = 1; game.close(); });
  game.server.listen(port, "0.0.0.0", () => console.log(`Tiny Racers: http://localhost:${port} · En otro equipo: http://IP_DEL_SERVIDOR:${port}`));
}

module.exports = { createGameServer };
