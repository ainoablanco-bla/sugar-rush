// Ejecutar desde la raíz: node tests/phase2.cjs. No instala dependencias.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(source("js/track.js"), sandbox);
vm.runInContext(source("js/race.js"), sandbox);
const trackFactory = sandbox.window.TinyRacersTrack;
const tracks = Array.from({ length: trackFactory.totalTracks }, (_, index) => trackFactory.createTrack(index));
assert.equal(tracks.length, 3);
assert.equal(new Set(tracks.map((track) => JSON.stringify(track.points))).size, 3);
assert.equal(new Set(tracks.map((track) => JSON.stringify(track.obstacles))).size, 3);
const rules = sandbox.window.TinyRacersRace;
const collisionHalfSize = 10;

function cross(race, track, number, forward = true, offset = 0) {
  const gate = track.gates[number];
  crossLine(race, gate, forward, offset);
}

function crossLine(race, gate, forward = true, offset = 0) {
  const point = (distance) => ({
    x: gate.x + Math.cos(gate.angle) * distance - Math.sin(gate.angle) * offset,
    y: gate.y + Math.sin(gate.angle) * distance + Math.cos(gate.angle) * offset,
  });
  race.update(point(forward ? -3 : 3), point(forward ? 3 : -3));
}

function completeLap(race, track) {
  let from = track.start;
  for (let distance = -25; distance < track.length + 18; distance += 3) {
    const to = track.pointAt(distance);
    race.update(from, to);
    from = to;
  }
}

for (const track of tracks) {
  assert(track.canPlaceKart(track.start.x, track.start.y, collisionHalfSize));
  // Recorremos toda la línea central. Muestreamos también la caja del kart.
  for (let distance = 0; distance < track.length; distance += 3) {
    const point = track.pointAt(distance);
    assert(track.canPlaceKart(point.x, point.y, collisionHalfSize), `${track.name}: camino bloqueado`);
    for (const dx of [-collisionHalfSize, 0, collisionHalfSize]) {
      for (const dy of [-collisionHalfSize, 0, collisionHalfSize]) assert(track.isRoad(point.x + dx, point.y + dy));
    }
  }
  assert(!track.canPlaceKart(320, 300, collisionHalfSize)); // Jardín interior.
  assert(!track.canPlaceKart(0, 0, collisionHalfSize));
  // También muestreamos posiciones apartadas del centro, cerca de ambos bordes.
  for (let y = 12; y < track.height; y += 12) {
    for (let x = 12; x < track.width; x += 12) {
      if (!track.canPlaceKart(x, y, collisionHalfSize)) continue;
      for (const dx of [-collisionHalfSize, 0, collisionHalfSize]) {
        for (const dy of [-collisionHalfSize, 0, collisionHalfSize]) assert(track.isRoad(x + dx, y + dy));
      }
    }
  }

  const race = rules.create(track);
  // Recorrido continuo con pasos menores que un fotograma de movimiento.
  let from = track.start;
  for (let distance = -21; distance <= track.length * 3 + 18; distance += 3) {
    const to = track.pointAt(distance);
    race.update(from, to);
    from = to;
    const expectedLaps = Math.max(0, Math.min(3, Math.floor((distance - 12) / track.length)));
    assert.equal(race.laps, expectedLaps); // La salida no cuenta como vuelta.
  }
  assert.equal(race.laps, 3);
  assert.equal(race.finished, true);
  cross(race, track, 0);
  assert.equal(race.laps, 3); // El resultado queda congelado.

  // Curvas por ambos lados: evita volver a contar cruces de un tramo vecino.
  for (const offset of [-14, -8, 8, 14]) {
    const lateral = rules.create(track);
    const positionAt = (distance) => {
      const point = track.pointAt(distance);
      return { x: point.x - Math.sin(point.angle) * offset, y: point.y + Math.cos(point.angle) * offset };
    };
    let previous = positionAt(-28);
    for (let distance = -25; distance < track.length + 18; distance += 3) {
      const next = positionAt(distance);
      lateral.update(previous, next);
      previous = next;
    }
    assert.equal(lateral.laps, 1, `${track.name}: recorrido lateral válido rechazado`);
  }

  const repeated = rules.create(track);
  for (let i = 0; i < 20; i += 1) {
    cross(repeated, track, 0);
    cross(repeated, track, 0, false);
  }
  assert.equal(repeated.laps, 0);

  const shortcut = rules.create(track);
  for (const number of [1, 2, 3, 0]) cross(shortcut, track, number);
  assert.equal(shortcut.laps, 0); // Tocar solo las marcas visibles no basta.
  assert.equal(shortcut.nextPass, 0);
  for (const skipped of [0, Math.floor(track.passPoints.length / 2), track.passPoints.length - 1]) {
    const cut = rules.create(track);
    let from = track.start;
    for (let distance = -25; distance < track.length + 18; distance += 3) {
      const to = track.pointAt(distance);
      const mark = track.passPoints[skipped];
      // Saltamos la validación de un solo paso interno durante un recorrido completo.
      if (Math.abs(distance - mark.distance) > mark.halfWidth + 10) cut.update(from, to);
      from = to;
    }
    assert.equal(cut.laps, 0, `${track.name}: un paso interno omitido ha contado`);
  }

  const reverse = rules.create(track);
  from = track.start;
  for (let distance = -27; distance > -track.length * 2; distance -= 3) {
    const to = track.pointAt(distance);
    reverse.update(from, to);
    from = to;
  }
  assert.equal(reverse.laps, 0); // Dos recorridos completos en sentido contrario.

  const ordered = rules.create(track);
  cross(ordered, track, 1);
  cross(ordered, track, 3); // Falta el control 2.
  cross(ordered, track, 0);
  assert.equal(ordered.laps, 0);
  assert.equal(ordered.nextGate, 1);
  cross(ordered, track, 1);
  cross(ordered, track, 1, false);
  cross(ordered, track, 1);
  assert.equal(ordered.nextGate, 2); // Oscilar no permite saltarse el control 2.
  cross(ordered, track, 0);
  cross(ordered, track, 1, true, track.roadHalfWidth + 1);
  assert.equal(ordered.nextGate, 1); // La prolongación de la línea no cuenta.
  for (const number of [1, 2, 3]) cross(ordered, track, number, false);
  assert.equal(ordered.nextGate, 1);
  for (const number of [1, 2, 3]) cross(ordered, track, number);
  assert.equal(ordered.nextGate, 0);
  cross(ordered, track, 3, false); // Retroceder invalida el progreso.
  cross(ordered, track, 0);
  assert.equal(ordered.laps, 0);

  for (let lap = 1; lap <= 3; lap += 1) {
    completeLap(ordered, track);
    assert.equal(ordered.laps, lap);
    assert.equal(ordered.finished, lap === 3);
  }
  // Quedarse quieto en una línea no repite el cruce.
  const stationary = rules.create(track);
  stationary.update(track.gates[1], track.gates[1]);
  assert.equal(stationary.nextGate, 1);
  console.log(`OK: geometría, recorrido de 3 vueltas y reglas de ${track.name}`);
}

const kartRadius = collisionHalfSize * Math.SQRT2;
for (const track of tracks) {
  assert.equal(track.obstacles.length, 3 + track.id * 2);
  assert(!track.solidBetween(track.start, track.start, kartRadius));
  assert(!track.chocolateBetween(track.start, track.start, kartRadius));
  for (const obstacle of track.obstacles) {
    assert(Math.hypot(obstacle.x - track.start.x, obstacle.y - track.start.y) > obstacle.radius + kartRadius + 60);
  }
  for (const obstacle of track.obstacles) {
    assert(track.isRoad(obstacle.x, obstacle.y));
    const a = { x: obstacle.x - 60, y: obstacle.y };
    const b = { x: obstacle.x + 60, y: obstacle.y };
    if (obstacle.type === "xocolata") {
      assert(track.chocolateBetween(a, b, kartRadius));
      assert(track.chocolateBetween(obstacle, obstacle, kartRadius));
    } else {
      assert.equal(track.solidBetween(a, b, kartRadius), obstacle);
      assert.equal(track.solidBetween(b, a, kartRadius), obstacle);
      assert.equal(track.solidBetween(obstacle, obstacle, kartRadius), obstacle);
      assert(!track.solidBetween(a, a, kartRadius));
      const contact = { x: obstacle.x + obstacle.radius + kartRadius, y: obstacle.y };
      assert(!track.solidBetween(contact, { x: contact.x + 3, y: contact.y }, kartRadius));
      assert(track.solidBetween(contact, { x: contact.x - 3, y: contact.y }, kartRadius));
    }
  }

  // Buscar un camino LOCAL alrededor de cada sólido, con el tamaño real del kart.
  // Así no basta con que quede accesible dando la vuelta por el resto del mapa.
  const step = 4;
  const columns = track.width / step;
  const rows = Math.ceil(track.height / step);
  const free = new Uint8Array(columns * rows);
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const point = { x: col * step, y: row * step };
      free[row * columns + col] = track.canPlaceKart(point.x, point.y, collisionHalfSize) &&
        !track.solidBetween(point, point, kartRadius);
    }
  }
  function nearestCell(point) {
    let best = -1;
    let bestDistance = 10;
    for (let i = 0; i < free.length; i += 1) {
      if (!free[i]) continue;
      const distance = Math.hypot((i % columns) * step - point.x, Math.floor(i / columns) * step - point.y);
      if (distance < bestDistance) { best = i; bestDistance = distance; }
    }
    assert(best >= 0, `${track.name}: no cabe el kart cerca del obstáculo`);
    return best;
  }
  for (const obstacle of track.obstacles.filter((item) => item.type !== "xocolata")) {
    const start = nearestCell(track.pointAt(obstacle.distance - 60));
    const goal = nearestCell(track.pointAt(obstacle.distance + 60));
    const seen = new Set([start]);
    const queue = [start];
    for (let head = 0; head < queue.length && !seen.has(goal); head += 1) {
      const cell = queue[head];
      for (const next of [cell - columns, cell + columns, cell - 1, cell + 1]) {
        if (!free[next] || seen.has(next)) continue;
        const x = (next % columns) * step;
        const y = Math.floor(next / columns) * step;
        if (Math.hypot(x - obstacle.x, y - obstacle.y) > 110) continue;
        seen.add(next);
        queue.push(next);
      }
    }
    assert(seen.has(goal), `${track.name}: ${obstacle.type} bloquea todo el paso`);
  }
  console.log(`OK: contactos y espacio para esquivar ${track.obstacles.length} obstáculos en ronda ${track.id + 1}`);
}

const championship = rules.createChampionship();
assert.equal(championship.nextRound(), false);
for (let index = 0; index < 3; index += 1) {
  assert.equal(championship.roundIndex, index);
  championship.completeRound(index * 3);
  const score = championship.score;
  championship.completeRound(0);
  assert.equal(championship.score, score); // Una llegada no se premia dos veces.
  assert.equal(championship.nextRound(), index < 2);
}
assert.equal(championship.score, 405);
assert.equal(championship.finished, true);
assert.equal(championship.roundIndex, 2);
const penalized = rules.createChampionship();
penalized.completeRound(100);
assert.equal(penalized.score, 100);
console.log("OK: tres rondas, puntos conservados, penalización y sin cuarta ronda");

// Validar las llamadas de dibujo reales, sin afirmar una revisión visual.
for (const track of tracks) {
  const colors = new Set();
  const ctx = {
    fillRect(...values) { assert(values.every(Number.isFinite)); colors.add(this.fillStyle); },
    translate(...values) { assert(values.every(Number.isFinite)); },
    rotate(angle) { assert(Number.isFinite(angle)); },
    fillText(text, x, y) { assert(Number.isFinite(x) && Number.isFinite(y)); },
    save() {}, restore() {},
  };
  track.draw(ctx);
  track.drawGates(ctx, 1);
  for (const color of ["#694237", "#df679b", "#ecc28b"]) assert(colors.has(color));
}
console.log("OK: dibujo de las tres pistas y tipos de obstáculos sin coordenadas inválidas");

const createGame = require("./game-harness.cjs");
function finishRound(game) {
  // Preparación de llegada: las tres vueltas reales se prueban por separado arriba.
  game.state.race.laps = 2;
  game.state.race.nextGate = 0;
  game.state.race.nextPass = game.state.track.passPoints.length;
  game.key("keydown", "KeyW");
  game.step(120);
  assert(game.state.race.finished);
  assert.equal(game.frames.length, 0);
}
function reachRound(game, index) {
  game.click("play-button");
  game.step(241);
  for (let i = 0; i < index; i += 1) {
    finishRound(game);
    game.click("replay-button");
    game.step(241);
  }
}

const game = createGame();
assert.equal(game.frames.length, 0);
game.click("play-button");
game.click("play-button");
assert.equal(game.frames.length, 1);
game.step(1);
const loadedTracks = [];
for (let round = 0; round < 3; round += 1) {
  const { track, race } = game.state;
  loadedTracks.push(JSON.stringify(track.points));
  assert.equal(track.id, round);
  assert.equal(game.elements["track-name"].textContent, track.name.toUpperCase());
  assert(game.elements["round-counter"].textContent.includes(`RONDA ${round + 1} / 3`));
  assert.equal(race.laps, 0);
  assert.equal(race.nextGate, 1);
  assert.equal(race.nextPass, 0);
  assert(Math.hypot(game.state.position.x - track.start.x, game.state.position.y - track.start.y) <= 1);
  assert.equal(game.document.activeElement, game.elements.game);
  const stopped = { ...game.state.position };
  const startAngle = game.state.angle;
  assert.equal(game.elements["countdown-number"].textContent, "3");
  assert.equal(game.elements["countdown-track"].textContent, track.name);
  assert.equal(game.elements["countdown-round"].textContent, `RONDA ${round + 1} / 3`);
  game.key("keydown", "KeyW");
  game.key("keydown", "KeyA");
  game.step(61);
  assert.equal(game.elements["countdown-number"].textContent, "2");
  assert.deepEqual(game.state.position, stopped);
  assert.equal(game.state.angle, startAngle);
  game.key("keydown", "KeyS");
  game.key("keydown", "KeyD");
  game.step(60);
  assert.equal(game.elements["countdown-number"].textContent, "1");
  assert.deepEqual(game.state.position, stopped);
  game.step(60);
  assert.equal(game.elements["countdown-number"].textContent, "¡YA!");
  assert.equal(game.state.angle, startAngle);
  game.step(10);
  assert.deepEqual(game.state.position, stopped); // Sin velocidad ni teclas heredadas.
  finishRound(game);
  assert.equal(game.elements["score-counter"].textContent, `PUNTS ${(round + 1) * 150}`);
  assert.equal(game.elements["lap-counter"].textContent, "VOLTES 3 / 3");
  assert.equal(game.elements["finish-screen"].hidden, false);
  assert.equal(game.elements["standings"].hidden, round < 2);
  for (let i = 0; i <= round; i += 1) {
    assert.equal(game.elements[`result-row-${i}`].hidden, false);
    assert(game.elements[`result-track-${i}`].textContent.includes(tracks[i].name));
    assert.equal(game.elements[`result-points-${i}`].textContent, "150");
  }
  if (round === 2) assert.equal(game.elements["final-score"].textContent, "450");
  assert.equal(game.document.activeElement, game.elements["replay-button"]);
  if (round < 2) assert.match(game.elements["replay-button"].textContent, /SEG[ÜU]ENT RONDA/);
  else assert.equal(game.elements["replay-button"].textContent, "TORNAR A JUGAR");
  game.click("replay-button");
  game.click("replay-button"); // No puede saltarse una ronda por doble pulsación.
  game.step(1);
}
assert.equal(new Set(loadedTracks).size, 3);
assert.equal(game.state.track.id, 0);
assert.equal(game.elements["score-counter"].textContent, "PUNTS 0");
assert.equal(game.state.race.laps, 0);
assert.equal(game.elements["finish-screen"].hidden, true);
assert.equal(game.elements["standings"].hidden, true);
assert.equal(game.elements["final-score"].textContent, "");
for (let i = 0; i < 3; i += 1) {
  assert.equal(game.elements[`result-row-${i}`].hidden, true);
  assert.equal(game.elements[`result-points-${i}`].textContent, "");
}
game.step(240);
game.key("keydown", "ArrowUp");
game.step(12);
assert(game.state.position.x > game.state.track.start.x);
game.listeners.blur();
const stopped = { ...game.state.position };
game.step(10);
assert.deepEqual(game.state.position, stopped);
game.key("keydown", "KeyW");
game.step(6);
game.document.hidden = true;
game.document.listeners.visibilitychange();
const hidden = { ...game.state.position };
game.step(10);
assert.deepEqual(game.state.position, hidden);
console.log("OK: interfaz real, pistas distintas por ronda, reinicios, puntos y foco");

for (const fps of [30, 60, 120]) {
  const countdownGame = createGame();
  countdownGame.click("play-button");
  countdownGame.step(1, fps);
  const initial = { ...countdownGame.state.position };
  countdownGame.key("keydown", "ArrowUp");
  countdownGame.key("keydown", "ArrowRight");
  countdownGame.step(fps + 1, fps);
  assert.equal(countdownGame.elements["countdown-number"].textContent, "2");
  assert.deepEqual(countdownGame.state.position, initial);
  countdownGame.step(fps, fps);
  assert.equal(countdownGame.elements["countdown-number"].textContent, "1");
  assert.deepEqual(countdownGame.state.position, initial);
  countdownGame.step(fps, fps);
  assert.equal(countdownGame.elements["countdown-number"].textContent, "¡YA!");
  assert.deepEqual(countdownGame.state.position, initial);
  countdownGame.key("keydown", "ArrowUp");
  countdownGame.step(fps / 2, fps);
  assert(countdownGame.state.position.x > initial.x);
}
const pausedCountdown = createGame();
pausedCountdown.click("play-button");
pausedCountdown.step(1);
pausedCountdown.listeners.blur();
pausedCountdown.step(240);
assert.equal(pausedCountdown.elements["countdown-number"].textContent, "3");
pausedCountdown.listeners.focus();
pausedCountdown.document.hidden = true;
pausedCountdown.step(240);
assert.equal(pausedCountdown.elements["countdown-number"].textContent, "3");
pausedCountdown.document.hidden = false;
pausedCountdown.step(61);
assert.equal(pausedCountdown.elements["countdown-number"].textContent, "2");
console.log("OK: cuenta 3/2/1/YA a 30/60/120 FPS, kart inmóvil y pausa sin foco/visibilidad");

function approach(track, obstacle) {
  // Buscar un lugar de salida válido junto al obstáculo para probar el contacto.
  for (let i = 0; i < 32; i += 1) {
    const angle = i * Math.PI / 16;
    const distance = obstacle.radius + kartRadius + 12;
    const start = {
      x: obstacle.x - Math.cos(angle) * distance,
      y: obstacle.y - Math.sin(angle) * distance, angle,
    };
    let valid = true;
    for (let d = 0; d < 12; d += 2) {
      const point = { x: start.x + Math.cos(angle) * d, y: start.y + Math.sin(angle) * d };
      if (!track.canPlaceKart(point.x, point.y, collisionHalfSize) || track.solidBetween(point, point, kartRadius)) valid = false;
    }
    if (valid) return start;
  }
  throw new Error(`No hay aproximación libre a ${obstacle.type}`);
}

for (const track of tracks) {
  for (const obstacle of track.obstacles.filter((item) => item.type !== "xocolata")) {
    for (const fps of [30, 60, 120]) {
      const start = approach(track, obstacle);
      const collisionGame = createGame((loaded) => loaded.id === track.id ? start : loaded.start);
      reachRound(collisionGame, track.id);
      collisionGame.key("keydown", "KeyW");
      collisionGame.step(fps * 2, fps);
      const position = { ...collisionGame.state.position };
      assert(Math.hypot(position.x - obstacle.x, position.y - obstacle.y) >= obstacle.radius + kartRadius - 1);
      assert.match(collisionGame.elements["game-status"].textContent, /¡Caramel!|¡Galeta!/);
      collisionGame.step(fps, fps);
      assert.deepEqual(collisionGame.state.position, position); // No atraviesa ni manteniendo W.
      collisionGame.key("keyup", "KeyW");
      const angle = collisionGame.state.angle;
      collisionGame.key("keydown", "KeyA");
      collisionGame.step(6);
      collisionGame.key("keyup", "KeyA");
      assert.notEqual(collisionGame.state.angle, angle); // Giro estando bloqueado.
      collisionGame.key("keydown", "KeyS");
      collisionGame.step(20);
      const escaped = collisionGame.state.position;
      assert(Math.hypot(escaped.x - obstacle.x, escaped.y - obstacle.y) > Math.hypot(position.x - obstacle.x, position.y - obstacle.y));
    }
  }
  console.log(`OK: choques reales con sólidos y recuperación a 30/60/120 FPS en ronda ${track.id + 1}`);
}

for (const track of tracks) {
  for (const obstacle of track.obstacles.filter((item) => item.type === "xocolata")) {
    const point = track.pointAt(obstacle.distance);
    // Elegimos una dirección de salida libre; algunos charcos están en una curva.
    let heading;
    for (let i = 0; i < 32; i += 1) {
      const angle = point.angle + i * Math.PI / 16;
      let clear = true;
      for (let distance = 0; distance <= 65; distance += 2) {
        const p = { x: obstacle.x + Math.cos(angle) * distance, y: obstacle.y + Math.sin(angle) * distance };
        if (!track.canPlaceKart(p.x, p.y, collisionHalfSize) || track.solidBetween(p, p, kartRadius)) clear = false;
      }
      if (clear) { heading = angle; break; }
    }
    assert.notEqual(heading, undefined, "El charco no tiene una salida libre");
    const slowGame = createGame((loaded) => loaded.id === track.id ? { x: obstacle.x, y: obstacle.y, angle: heading } : loaded.start);
    reachRound(slowGame, track.id);
    slowGame.key("keydown", "KeyW");
    slowGame.step(30);
    const from = { ...slowGame.state.position };
    slowGame.step(12);
    const distance = Math.hypot(slowGame.state.position.x - from.x, slowGame.state.position.y - from.y);
    assert(distance > 5 && distance < 9, `${track.name}: el chocolate no limita a 38 px/s`);
    assert.equal(slowGame.elements["game-status"].textContent, "Xocolata: velocitat reduïda");
    let frames = 0;
    while (slowGame.elements["game-status"].textContent === "Xocolata: velocitat reduïda" && frames < 120) {
      slowGame.step(1);
      frames += 1;
    }
    assert(frames < 120, `${track.name} (${obstacle.x}, ${obstacle.y}): el efecto de chocolate sigue activo después de salir`);
    const outside = { ...slowGame.state.position };
    slowGame.step(12);
    const recovered = Math.hypot(slowGame.state.position.x - outside.x, slowGame.state.position.y - outside.y);
    assert(recovered >= 9, "No se recupera la aceleración fuera del charco");
  }
}
console.log("OK: los seis charcos ralentizan al tocar y recuperan aceleración al salir");
