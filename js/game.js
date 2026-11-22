"use strict";

(() => {
  const canvas = document.querySelector("#game");
  const ctx = canvas.getContext("2d");
  const playButton = document.querySelector("#play-button");
  const startScreen = document.querySelector("#start-screen");
  const status = document.querySelector("#game-status");
  const trackName = document.querySelector("#track-name");
  const lapCounter = document.querySelector("#lap-counter");
  const checkpointCounter = document.querySelector("#checkpoint-counter");
  const roundCounter = document.querySelector("#round-counter");
  const scoreCounter = document.querySelector("#score-counter");
  const finishScreen = document.querySelector("#finish-screen");
  const finishTitle = document.querySelector("#finish-title");
  const finishSummary = document.querySelector("#finish-summary");
  const finishHint = document.querySelector("#finish-hint");
  const replayButton = document.querySelector("#replay-button");
  const countdownScreen = document.querySelector("#countdown-screen");
  const countdownRound = document.querySelector("#countdown-round");
  const countdownTrack = document.querySelector("#countdown-track");
  const countdownNumber = document.querySelector("#countdown-number");
  const standings = document.querySelector("#standings");
  const finalScore = document.querySelector("#final-score");
  let championship = window.TinyRacersRace.createChampionship();
  let track = window.TinyRacersTrack.createTrack(0);
  let race = window.TinyRacersRace.create(track);

  if (!ctx) {
    status.textContent = "Canvas 2D no está disponible en este navegador.";
    playButton.disabled = true;
    return;
  }

  // Ajustes en píxeles por segundo y radianes por segundo.
  const physics = {
    acceleration: 100,
    braking: 150,
    friction: 45,
    maxSpeed: 115,
    maxReverse: 45,
    collisionHalfSize: 10, // Radio de colisión de unos 14 px, ajustado al kart.
    chocolateMaxSpeed: 38,
    steering: 2.6,
  };
  const kart = { ...track.start, speed: 0 };
  const keys = new Set();
  const controlKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"]);
  let playing = false;
  let previousTime = null;
  let touchingBoundary = false;
  let lastObstacle = null;
  let roundHits = 0;
  let onChocolate = false;
  let countdownRemaining = 0;
  let goRemaining = 0;
  let windowFocused = true;

  // Guardamos el paisaje y lo recalculamos solo al elegir un circuito.
  const background = document.createElement("canvas");
  background.width = track.width;
  background.height = track.height;
  track.draw(background.getContext("2d"));
  ctx.imageSmoothingEnabled = false;

  function updateCounters() {
    lapCounter.textContent = `VOLTES ${race.laps} / ${window.TinyRacersRace.totalLaps}`;
    const passed = race.nextGate === 0 ? 3 : race.nextGate - 1;
    checkpointCounter.textContent = race.finished ? "¡3 VOLTES COMPLETADES!" : `CONTROLS ${passed} / 3`;
    roundCounter.textContent = `RONDA ${championship.roundIndex + 1} / 3 · ${track.difficulty}`;
    scoreCounter.textContent = `PUNTS ${championship.score}`;
    updateStatus();
  }

  function updateStatus() {
    let message;
    if (countdownRemaining > 0) message = "Prepara't per sortir";
    else if (race.finished) message = championship.finished ? "¡Campeonat completat!" : "¡Ronda completada!";
    else if (lastObstacle) message = lastObstacle.type === "candy" ? "¡Caramel! Gira o retrocedeix" : "¡Galeta! Gira o retrocedeix";
    else if (onChocolate) message = "Xocolata: velocitat reduïda";
    else message = race.nextGate === 0 ? "Creua la META seguint la fletxa" : `Segueix les flechas fins al control ${race.nextGate}`;
    if (status.textContent !== message) status.textContent = message;
  }

  function drawKart() {
    ctx.save();
    ctx.translate(Math.round(kart.x), Math.round(kart.y));
    ctx.rotate(kart.angle);

    const block = (color, x, y, width, height) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, width, height);
    };

    // El morro apunta a la derecha cuando angle = 0.
    block("#684d5e44", -8, -6, 20, 16);
    block("#493b50", -7, -8, 5, 4);
    block("#493b50", 4, -8, 5, 4);
    block("#493b50", -7, 4, 5, 4);
    block("#493b50", 4, 4, 5, 4);
    block("#a94b73", -10, -6, 4, 12);
    block("#e9769c", -7, -5, 17, 10);
    block("#ffaec0", -5, -5, 13, 2);
    block("#fff1d7", 4, -4, 4, 8);
    block("#71506b", -4, -4, 6, 8);
    block("#f4d683", -3, -3, 5, 6);
    block("#fff0c6", -2, -3, 3, 2);
    block("#a94b73", 9, -3, 2, 6);
    ctx.restore();
  }

  function render() {
    ctx.drawImage(background, 0, 0);
    track.drawGates(ctx, race.finished ? -1 : race.nextGate);
    drawKart();
  }

  function moveTowardsZero(value, amount) {
    return Math.sign(value) * Math.max(0, Math.abs(value) - amount);
  }

  function update(dt) {
    const forward = keys.has("KeyW") || keys.has("ArrowUp");
    const backward = keys.has("KeyS") || keys.has("ArrowDown");
    const left = keys.has("KeyA") || keys.has("ArrowLeft");
    const right = keys.has("KeyD") || keys.has("ArrowRight");

    if (forward !== backward) {
      if (forward) {
        kart.speed += physics.acceleration * dt;
      } else {
        // S primero frena; al mantenerla pulsada comienza la marcha atrás.
        kart.speed -= (kart.speed > 0 ? physics.braking : physics.acceleration) * dt;
      }
    } else {
      kart.speed = moveTowardsZero(kart.speed, physics.friction * dt);
    }

    kart.speed = Math.max(-physics.maxReverse, Math.min(physics.maxSpeed, kart.speed));

    // Contra un borde se permite girar incluso parado para poder salir.
    // Al retroceder se mantiene el sentido inverso del giro.
    const steering = Number(right) - Number(left);
    const grip = touchingBoundary ? 1 : Math.min(Math.abs(kart.speed) / 40, 1);
    const direction = Math.sign(kart.speed) || 1;
    kart.angle += steering * physics.steering * grip * direction * dt;

    const radius = physics.collisionHalfSize * Math.SQRT2;
    // Se consulta también en reposo: el efecto refleja el contacto actual.
    onChocolate = track.chocolateBetween(kart, kart, radius);
    if (kart.speed !== 0) {
      const previousPosition = { x: kart.x, y: kart.y };
      let nextX = kart.x + Math.cos(kart.angle) * kart.speed * dt;
      let nextY = kart.y + Math.sin(kart.angle) * kart.speed * dt;
      const crossesChocolate = track.chocolateBetween(kart, { x: nextX, y: nextY }, radius);
      if (onChocolate || crossesChocolate) {
        kart.speed = Math.max(-physics.chocolateMaxSpeed, Math.min(physics.chocolateMaxSpeed, kart.speed));
        nextX = kart.x + Math.cos(kart.angle) * kart.speed * dt;
        nextY = kart.y + Math.sin(kart.angle) * kart.speed * dt;
      }
      const obstacle = track.solidBetween(kart, { x: nextX, y: nextY }, radius);
      if (track.canPlaceKart(nextX, nextY, physics.collisionHalfSize) && !obstacle) {
        kart.x = nextX;
        kart.y = nextY;
        onChocolate = track.chocolateBetween(kart, kart, radius);
        touchingBoundary = false;
        lastObstacle = null;
        const previousGate = race.nextGate;
        const previousLaps = race.laps;
        race.update(previousPosition, kart);
        if (previousGate !== race.nextGate || previousLaps !== race.laps) updateCounters();
        if (race.finished) finishRace();
      } else {
        // Un contacto continuado cuenta como un único choque para la puntuación.
        if (obstacle && obstacle !== lastObstacle) roundHits += 1;
        lastObstacle = obstacle || null;
        // Rechazar solo el desplazamiento: la posición sigue siendo válida.
        kart.speed = 0;
        touchingBoundary = true;
      }
    }
    if (!race.finished) updateStatus();
  }

  function frame(time) {
    // dt es el tiempo transcurrido en segundos. El límite evita saltos al volver a la pestaña.
    const dt = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    if (countdownRemaining > 0) {
      // La cuenta se pausa al perder el foco; el kart no recibe física ni teclas.
      if (windowFocused && !document.hidden && document.activeElement === canvas) updateCountdown(dt);
    } else {
      if (goRemaining > 0) {
        goRemaining -= dt;
        if (goRemaining <= 0) countdownScreen.hidden = true;
      }
      update(dt);
    }
    render();
    if (playing) window.requestAnimationFrame(frame);
  }

  function updateCountdown(dt) {
    countdownRemaining = Math.max(0, countdownRemaining - dt);
    const label = countdownRemaining > 0 ? String(Math.ceil(countdownRemaining)) : "¡YA!";
    if (countdownNumber.textContent !== label) countdownNumber.textContent = label;
    if (countdownRemaining === 0) {
      keys.clear();
      goRemaining = 0.65;
      updateStatus();
    }
  }

  function startChampionship() {
    if (playing) return;
    championship = window.TinyRacersRace.createChampionship();
    startRound();
  }

  function startRound() {
    track = window.TinyRacersTrack.createTrack(championship.roundIndex);
    race = window.TinyRacersRace.create(track);
    Object.assign(kart, track.start, { speed: 0 });
    touchingBoundary = false;
    lastObstacle = null;
    roundHits = 0;
    onChocolate = false;
    releaseControls();
    countdownRemaining = 3;
    goRemaining = 0;
    countdownRound.textContent = `RONDA ${championship.roundIndex + 1} / 3`;
    countdownTrack.textContent = track.name;
    countdownNumber.textContent = "3";
    countdownScreen.hidden = false;
    standings.hidden = true;
    for (let i = 0; i < 3; i += 1) {
      document.querySelector(`#result-row-${i}`).hidden = true;
      document.querySelector(`#result-track-${i}`).textContent = "";
      document.querySelector(`#result-points-${i}`).textContent = "";
    }
    finalScore.textContent = "";
    track.draw(background.getContext("2d"));
    trackName.textContent = track.name.toUpperCase();
    updateCounters();
    playing = true;
    startScreen.hidden = true;
    finishScreen.hidden = true;
    canvas.focus({ preventScroll: true });
    window.requestAnimationFrame(frame);
  }

  function finishRace() {
    playing = false;
    releaseControls();
    championship.completeRound(roundHits);
    countdownScreen.hidden = true;
    updateCounters();
    const points = championship.results[championship.roundIndex].points;
    finishTitle.textContent = championship.finished ? "CLASSIFICACIÓ FINAL" : "RESULTATS DE RONDA";
    finishSummary.textContent = `Ronda ${championship.roundIndex + 1}: +${points} punts · Total: ${championship.score}`;
    replayButton.textContent = championship.finished ? "TORNAR A JUGAR" : "SEGÜENT RONDA";
    finishHint.textContent = championship.finished ? "TRES CIRCUITS COMPLETATS" :
      `PROPERA: ${window.TinyRacersTrack.createTrack(championship.roundIndex + 1).name.toUpperCase()}`;
    championship.results.forEach((result, i) => {
      document.querySelector(`#result-row-${i}`).hidden = false;
      document.querySelector(`#result-track-${i}`).textContent = `${i + 1}. ${window.TinyRacersTrack.createTrack(i).name}`;
      document.querySelector(`#result-points-${i}`).textContent = String(result.points);
    });
    standings.hidden = !championship.finished;
    finalScore.textContent = String(championship.score);
    finishScreen.hidden = false;
    replayButton.focus({ preventScroll: true });
  }

  playButton.addEventListener("click", startChampionship);
  replayButton.addEventListener("click", () => {
    if (playing) return;
    if (championship.finished) startChampionship();
    else if (championship.nextRound()) startRound();
  });

  // Las teclas solo controlan el juego cuando el canvas tiene el foco.
  window.addEventListener("keydown", (event) => {
    if (!playing || document.activeElement !== canvas || !controlKeys.has(event.code)) return;
    event.preventDefault();
    if (countdownRemaining > 0) return;
    keys.add(event.code);
  });
  window.addEventListener("keyup", (event) => {
    keys.delete(event.code);
    if (playing && document.activeElement === canvas && controlKeys.has(event.code)) event.preventDefault();
  });

  function releaseControls() {
    keys.clear();
    kart.speed = 0;
    previousTime = null;
  }

  canvas.addEventListener("blur", releaseControls);
  window.addEventListener("blur", () => {
    windowFocused = false;
    releaseControls();
  });
  window.addEventListener("focus", () => {
    windowFocused = true;
    previousTime = null;
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) releaseControls();
  });

  trackName.textContent = track.name.toUpperCase();
  render();
})();
