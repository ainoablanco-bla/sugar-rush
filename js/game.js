"use strict";

(() => {
  const $ = (id) => document.querySelector(`#${id}`);
  const canvas = $("game"); const minimap = $("minimap"); let renderer; let previewRenderer; let rendererError = null;
  try {
    if (!window.TinyRacersRenderer3D?.create) throw new Error("No se ha cargado js/renderer3d.js");
    renderer = window.TinyRacersRenderer3D.create(canvas, minimap);
    previewRenderer = window.TinyRacersRenderer3D.create($("preview-canvas"));
  } catch (error) {
    rendererError = error; console.error("Tiny Racers: fallo al inicializar WebGL", error);
    renderer = { available: false, render() {}, updateMinimap() {}, preview() {} }; previewRenderer = renderer;
  }
  const playButton = $("play-button"); const twoButton = $("two-player-button");
  const menuButton = $("menu-button"); const startScreen = $("start-screen");
  const status = $("game-status"); const trackName = $("track-name");
  const lapCounter = $("lap-counter"); const checkpointCounter = $("checkpoint-counter");
  const roundCounter = $("round-counter"); const scoreCounter = $("score-counter");
  const finishScreen = $("finish-screen"); const finishTitle = $("finish-title");
  const finishSummary = $("finish-summary"); const replayButton = $("replay-button");
  const countdownScreen = $("countdown-screen"); const countdownRound = $("countdown-round");
  const countdownTrack = $("countdown-track"); const countdownNumber = $("countdown-number");
  const standings = $("standings"); const onlineResults = $("online-results");
  const modeLabel = $("mode-label"); const network = window.TinyRacersNetwork;
  const networkPanel = $("network-panel"); const raceBar = document.querySelector(".race-bar");
  function showRaceUi(visible) { if (minimap) minimap.hidden = !visible; if (raceBar) raceBar.hidden = !visible; }
  if (rendererError || !renderer.available) {
    const message = rendererError ? "No se pudo iniciar el motor 3D. Recarga con WebGL habilitado." : "Este navegador no tiene WebGL habilitado.";
    console.error("Tiny Racers WebGL no disponible", rendererError || "WebGL ausente");
    status.textContent = message; playButton.disabled = true; twoButton.disabled = true;
  }
  const carSelection = $("car-selection"); const carName = $("car-name"); const carDescription = $("car-description");
  const carPrev = $("car-prev"); const carNext = $("car-next"); const carConfirm = $("car-confirm");
  const cars = [
    { id: "galleta", name: "Galleta", description: "Chasis crujiente y detalles de chocolate." },
    { id: "gominola", name: "Gominola", description: "Carrocería redondeada y colores vivos." },
    { id: "cupcake", name: "Cupcake", description: "Glaseado alto y decoración de repostería." },
    { id: "baston", name: "Bastón de caramelo", description: "Franjas rojas y blancas y alerón dulce." },
  ];
  let selectedCar = 0; let selectionMode = "solo";
  const physics = { acceleration: 100, braking: 150, friction: 45, maxSpeed: 115, maxReverse: 45, collisionHalfSize: 10, chocolateMaxSpeed: 38, steering: 2.6 };
  const keys = new Set(); const controlKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"]);
  const kart = { x: 0, y: 0, angle: 0, speed: 0 };
  let mode = "menu", playing = false, focused = true, previousTime = null, version = 0;
  let seeds = [], circuitIndex = 0, track = window.TinyRacersTrack.createTrack(0), race = window.TinyRacersRace.create(track);
  let countdown = 0, transitionUntil = 0, totalStart = 0, waitingServer = false, networkRoom = null, networkCircuitKey = null;
  let lastObstacle = null, onChocolate = false, bots = [], finishOrder = [], localFinish = null;
  const remoteKarts = new Map();

  function randomSeeds() { return Array.from({ length: 3 }, () => Math.floor(Math.random() * 0x7fffffff) || 1); }
  function makeTrack(index, seed = seeds[index]) {
    const result = seed ? window.TinyRacersTrack.createRandomTrack(seed) : window.TinyRacersTrack.createTrack(index);
    result.id = index; return result;
  }
  function updateCounters() {
    lapCounter.textContent = `Vuelta ${Math.min(3, circuitIndex + (race.finished ? 1 : 0))}/3`;
    const passed = race.nextGate === 0 ? 3 : race.nextGate - 1;
    checkpointCounter.textContent = race.finished ? "Circuito completado" : `Controles ${passed}/3`;
    roundCounter.textContent = `Vuelta ${Math.min(3, circuitIndex + 1)}/3 · ${track.difficulty}`;
    scoreCounter.textContent = `Tiempo ${Math.max(0, (Date.now() - totalStart) / 1000).toFixed(1)} s`;
  }
  function setStatus(message) { if (status.textContent !== message) status.textContent = message; }
  function render() {
    const sameBots = bots.filter((bot) => bot.circuitIndex === circuitIndex); const sameRemote = [...remoteKarts.values()].filter((rival) => rival.circuitIndex === circuitIndex);
    const me = networkRoom?.players.find((p) => p.id === network.playerId); const rivals = [...sameBots, ...sameRemote];
    renderer.render(track, kart, rivals, me?.carId || cars[selectedCar].id); renderer.updateMinimap(track, kart, rivals);
  }
  function moveZero(value, amount) { return Math.sign(value) * Math.max(0, Math.abs(value) - amount); }
  function drive(dt) {
    const forward = keys.has("KeyW") || keys.has("ArrowUp"); const backward = keys.has("KeyS") || keys.has("ArrowDown");
    const left = keys.has("KeyA") || keys.has("ArrowLeft"); const right = keys.has("KeyD") || keys.has("ArrowRight");
    if (forward !== backward) kart.speed += (forward ? physics.acceleration : -(kart.speed > 0 ? physics.braking : physics.acceleration)) * dt;
    else kart.speed = moveZero(kart.speed, physics.friction * dt);
    kart.speed = Math.max(-physics.maxReverse, Math.min(physics.maxSpeed, kart.speed));
    const steering = Number(right) - Number(left); const grip = lastObstacle ? 1 : Math.min(Math.abs(kart.speed) / 40, 1);
    kart.angle += steering * physics.steering * grip * (Math.sign(kart.speed) || 1) * dt;
    const radius = physics.collisionHalfSize * Math.SQRT2; onChocolate = track.chocolateBetween(kart, kart, radius);
    if (!kart.speed) return;
    const from = { x: kart.x, y: kart.y }; let x = kart.x + Math.cos(kart.angle) * kart.speed * dt; let y = kart.y + Math.sin(kart.angle) * kart.speed * dt;
    if (onChocolate || track.chocolateBetween(kart, { x, y }, radius)) { kart.speed = Math.max(-physics.chocolateMaxSpeed, Math.min(physics.chocolateMaxSpeed, kart.speed)); x = kart.x + Math.cos(kart.angle) * kart.speed * dt; y = kart.y + Math.sin(kart.angle) * kart.speed * dt; }
    const obstacle = track.solidBetween(kart, { x, y }, radius);
    if (!track.canPlaceKart(x, y, physics.collisionHalfSize) || obstacle) { kart.speed = 0; lastObstacle = obstacle || null; return; }
    kart.x = x; kart.y = y; lastObstacle = null; race.update(from, kart);
    if (race.finished) localCircuitComplete();
  }
  function startCircuit(index, networkStart) {
    circuitIndex = index; track = makeTrack(index, networkStart?.seed || seeds[index]); race = window.TinyRacersRace.create(track);
    Object.assign(kart, networkStart?.pose || track.start, { speed: 0 }); keys.clear(); previousTime = null; lastObstacle = null; onChocolate = false; waitingServer = false;
    showRaceUi(true); trackName.textContent = track.name.toUpperCase(); countdownRound.textContent = `VUELTA ${index + 1}/3`; countdownTrack.textContent = track.name; countdownNumber.textContent = "3"; countdown = 3; countdownScreen.hidden = false; canvas.focus({ preventScroll: true });
    updateCounters();
  }
  function localCircuitComplete() {
    if (mode === "online") { waitingServer = true; keys.clear(); network.sendPosition(kart, race.laps, true); network.finishRound(0); setStatus("Circuito completado. Sincronizando la siguiente salida…"); return; }
    if (finishOrder.indexOf("player") < 0 && circuitIndex === 2) { finishOrder.push("player"); localFinish = Date.now() - totalStart; }
    if (circuitIndex < 2) { startCircuit(circuitIndex + 1); setStatus(`¡Vuelta ${circuitIndex}/3 completada! Nueva pista.`); }
    else {
      keys.clear(); finishScreen.hidden = false; onlineResults.hidden = false; finishTitle.textContent = "¡Has terminado!"; finishSummary.textContent = "Los bots siguen corriendo; la clasificación se actualizará al terminar."; onlineResults.textContent = finishOrder.map((id, i) => `${i + 1}. ${id === "player" ? "Tú" : id}`).join("\n"); setStatus("Has completado las tres vueltas. Esperando a los bots…");
    }
  }
  function completeLocal() {
    playing = false; keys.clear(); showRaceUi(false); countdownScreen.hidden = true; finishScreen.hidden = false; standings.hidden = false; onlineResults.hidden = false;
    const order = [...finishOrder]; for (const bot of bots.filter((b) => b.circuitIndex >= 3)) if (!order.includes(bot.id)) order.push(bot.id);
    const names = { player: "Tú" }; bots.forEach((b) => { names[b.id] = b.name; });
    finishTitle.textContent = order[0] === "player" ? "¡HAS GANADO!" : `${names[order[0]] || "Un bot"} gana`;
    const pos = Math.max(1, order.indexOf("player") + 1); finishSummary.textContent = `Tu posición: ${pos}/${bots.length + 1} · Tiempo: ${(localFinish / 1000).toFixed(1)} s`;
    onlineResults.textContent = order.map((id, i) => `${i + 1}. ${names[id] || id}`).join("\n"); replayButton.disabled = false; replayButton.textContent = "VOLVER A JUGAR"; menuButton.hidden = false; setStatus("Carrera terminada");
  }
  function updateBot(bot, dt) {
    if (bot.circuitIndex >= 3) return;
    bot.distance += bot.speed * bot.factor * dt; const currentTrack = makeTrack(bot.circuitIndex, seeds[bot.circuitIndex]);
    const point = currentTrack.pointAt(bot.distance); const lateral = bot.offset; const next = { x: point.x - Math.sin(point.angle) * lateral, y: point.y + Math.cos(point.angle) * lateral, angle: point.angle, speed: bot.speed * bot.factor };
    const from = { ...bot.pose }; bot.pose = next; bot.race.update(from, next);
    if (bot.race.finished) { if (bot.circuitIndex === 2) { bot.circuitIndex = 3; finishOrder.push(bot.id); } else { bot.circuitIndex += 1; bot.distance = -28; bot.race = window.TinyRacersRace.create(makeTrack(bot.circuitIndex, seeds[bot.circuitIndex])); bot.pose = makeTrack(bot.circuitIndex, seeds[bot.circuitIndex]).start; } }
  }
  function updateBots(dt) { bots.forEach((bot) => updateBot(bot, dt)); if (localFinish && bots.every((bot) => bot.circuitIndex >= 3)) completeLocal(); }
  function updateCountdown(dt) { countdown = Math.max(0, countdown - dt); countdownNumber.textContent = countdown ? String(Math.ceil(countdown)) : "¡YA!"; if (!countdown) { countdownScreen.hidden = true; keys.clear(); } }
  function updateOnlineCountdown() { if (transitionUntil && Date.now() < transitionUntil) { countdownNumber.textContent = "¡YA!"; countdownScreen.hidden = false; keys.clear(); return; } transitionUntil = 0; const remaining = (networkRoom.startAt - network.serverNow()) / 1000; countdownNumber.textContent = remaining > 0 ? String(Math.min(3, Math.ceil(remaining))) : "¡YA!"; countdownScreen.hidden = remaining < -0.65; if (remaining <= 0) keys.clear(); }
  function frame(time, currentVersion) {
    if (!playing || currentVersion !== version) return; const dt = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, 0.05); previousTime = time;
    if (mode === "online") { updateOnlineCountdown(); if (!waitingServer && networkRoom.phase === "racing" && network.serverNow() >= networkRoom.startAt) { drive(dt); network.sendPosition(kart, race.laps); } else { keys.clear(); kart.speed = 0; } }
    else if (countdown > 0) { if (focused && !document.hidden && document.activeElement === canvas) updateCountdown(dt); }
    else { drive(dt); updateBots(dt); }
    for (const remote of remoteKarts.values()) if (remote.target) { remote.x += (remote.target.x - remote.x) * Math.min(1, dt * 15); remote.y += (remote.target.y - remote.y) * Math.min(1, dt * 15); remote.angle += Math.atan2(Math.sin(remote.target.angle - remote.angle), Math.cos(remote.target.angle - remote.angle)) * Math.min(1, dt * 15); }
    updateCounters(); render(); window.requestAnimationFrame((next) => frame(next, currentVersion));
  }
  function beginSolo() {
    mode = "solo"; networkPanel.hidden = true; carSelection.hidden = true; modeLabel.textContent = "1 JUGADOR · 3 BOTS"; seeds = randomSeeds(); bots = [0, 1, 2].map((i) => ({ id: `B${i + 1}`, name: `Bot ${i + 1}`, carId: cars[(i + 1) % cars.length].id, circuitIndex: 0, distance: -28 - i * 18, offset: (i - 1) * 13, speed: 78 + i * 8, factor: 0.93 + i * 0.05, pose: makeTrack(0, seeds[0]).start, race: window.TinyRacersRace.create(makeTrack(0, seeds[0])) }));
    finishOrder = []; localFinish = null; totalStart = Date.now(); startCircuit(0); playing = true; startScreen.hidden = true; finishScreen.hidden = true; const currentVersion = ++version; window.requestAnimationFrame((time) => frame(time, currentVersion));
  }
  function startOnlineCircuit(room, me) { const index = me.circuitIndex || 0; startCircuit(index, { seed: room.trackSeeds[index], pose: me.spawn || me.pose }); if (index > 0) transitionUntil = Date.now() + 700; }
  function showOnlineFinal(room) { playing = false; showRaceUi(false); finishScreen.hidden = false; countdownScreen.hidden = true; standings.hidden = false; onlineResults.hidden = false; const ranking = [...room.players].sort((a, b) => (a.finishTime || Infinity) - (b.finishTime || Infinity) || b.circuitIndex - a.circuitIndex || a.id.localeCompare(b.id)); const me = ranking.find((p) => p.id === network.playerId); finishTitle.textContent = ranking[0]?.id === network.playerId ? "¡HAS GANADO!" : `${ranking[0]?.name || "Otro piloto"} gana`; finishSummary.textContent = `Tu posición: ${ranking.indexOf(me) + 1}/${ranking.length}`; onlineResults.textContent = ranking.map((p, i) => `${i + 1}. ${p.name} (${p.id}) · ${p.finished ? "finalizado" : "no finalizado"}`).join("\n"); replayButton.disabled = false; replayButton.textContent = "VOLVER A JUGAR"; menuButton.hidden = false; }
  function receiveRoom(room) {
    const previous = networkRoom; networkRoom = room; const me = room.players.find((p) => p.id === network.playerId); if (!me) return;
    mode = "online"; modeLabel.textContent = `2 JUGADORES · SALA ${room.code}`;
    if (room.phase === "lobby") { playing = false; showRaceUi(false); startScreen.hidden = false; finishScreen.hidden = true; networkPanel.hidden = false; setStatus("Sala de espera: el anfitrión inicia la carrera."); render(); return; }
    if (room.phase === "finished") { showOnlineFinal(room); return; }
    carSelection.hidden = true;
    const key = `${room.matchId}:${me.circuitIndex}`; if (key !== networkCircuitKey) { networkCircuitKey = key; startOnlineCircuit(room, me); playing = true; startScreen.hidden = true; finishScreen.hidden = true; const currentVersion = ++version; window.requestAnimationFrame((time) => frame(time, currentVersion)); }
    const same = new Set(); for (const player of room.players) { if (player.id === network.playerId || !player.pose || player.circuitIndex !== me.circuitIndex) continue; same.add(player.id); const old = remoteKarts.get(player.id); if (old) { old.target = player.pose; old.circuitIndex = player.circuitIndex; old.carId = player.carId; } else remoteKarts.set(player.id, { ...player.pose, target: player.pose, circuitIndex: player.circuitIndex, carId: player.carId || "galleta", color: player.color, name: player.name, id: player.id }); }
    for (const id of remoteKarts.keys()) if (!same.has(id)) remoteKarts.delete(id);
  }
  function refreshSelection() { const car = cars[selectedCar]; carName.textContent = car.name; carDescription.textContent = car.description; previewRenderer.preview(car.id); }
  function openSelection(nextMode) { selectionMode = nextMode; showRaceUi(false); carSelection.hidden = false; startScreen.hidden = true; if (nextMode === "online") networkPanel.hidden = false; refreshSelection(); }
  playButton.addEventListener("click", () => openSelection("solo"));
  twoButton?.addEventListener("click", () => openSelection("online"));
  carPrev?.addEventListener("click", () => { selectedCar = (selectedCar + cars.length - 1) % cars.length; refreshSelection(); });
  carNext?.addEventListener("click", () => { selectedCar = (selectedCar + 1) % cars.length; refreshSelection(); });
  carConfirm?.addEventListener("click", () => { window.TinyRacersSelectedCar = cars[selectedCar].id; carSelection.hidden = true; if (selectionMode === "solo") beginSolo(); else setStatus("Crea una sala o únete con su código. El coche elegido aparecerá en carrera."); });
  replayButton.addEventListener("click", () => { if (mode === "online") network.start(); else beginSolo(); }); menuButton?.addEventListener("click", () => { playing = false; ++version; network?.leave(); networkRoom = null; mode = "menu"; showRaceUi(false); finishScreen.hidden = true; carSelection.hidden = true; startScreen.hidden = false; networkPanel.hidden = true; modeLabel.textContent = "MENÚ PRINCIPAL"; });
  window.addEventListener("keydown", (event) => { if (playing && document.activeElement === canvas && controlKeys.has(event.code)) { event.preventDefault(); if (!countdown) keys.add(event.code); } });
  window.addEventListener("keyup", (event) => { keys.delete(event.code); if (playing && controlKeys.has(event.code)) event.preventDefault(); });
  window.addEventListener("blur", () => { focused = false; keys.clear(); }); window.addEventListener("focus", () => { focused = true; }); document.addEventListener("visibilitychange", () => { if (document.hidden) keys.clear(); });
  network?.on("state", receiveRoom); network?.on("correction", (message) => { if (networkRoom && message.roundIndex === (networkRoom.players.find((p) => p.id === network.playerId)?.circuitIndex ?? 0)) Object.assign(kart, message.pose, { speed: 0 }); }); network?.on("disconnect", () => { networkRoom = null; playing = false; startScreen.hidden = false; finishScreen.hidden = true; mode = "menu"; setStatus("Conexión perdida. Puedes volver al menú o jugar con bots."); });
  if (networkPanel) networkPanel.hidden = true; if (carSelection) carSelection.hidden = true; showRaceUi(false); standings.hidden = true; finishScreen.hidden = true; render();
})();
