"use strict";

window.TinyRacersRace = (() => {
  const totalLaps = 3;

  function crossing(gate, from, to, halfWidth) {
    const dx = Math.cos(gate.angle);
    const dy = Math.sin(gate.angle);
    // Distancia con signo respecto a la línea, siguiendo el sentido de carrera.
    const before = (from.x - gate.x) * dx + (from.y - gate.y) * dy;
    const after = (to.x - gate.x) * dx + (to.y - gate.y) * dy;
    const forward = before < 0 && after >= 0;
    const backward = before >= 0 && after < 0;
    if (!forward && !backward) return null;

    // Intersección del desplazamiento con la marca: evita contar por proximidad.
    const time = before / (before - after);
    const x = from.x + (to.x - from.x) * time;
    const y = from.y + (to.y - from.y) * time;
    const across = -(x - gate.x) * dy + (y - gate.y) * dx;
    if (Math.abs(across) > halfWidth) return null;
    return { number: gate.number, forward, time };
  }

  function passingPoint(point, from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    if (dx * Math.cos(point.angle) + dy * Math.sin(point.angle) <= 0) return null;
    const time = Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy)));
    const distance = Math.hypot(from.x + time * dx - point.x, from.y + time * dy - point.y);
    // Una zona de paso permite tomar una curva por dentro o por fuera sin
    // obligar a pisar su línea central. Los pasos siguen siendo obligatorios.
    return distance <= point.halfWidth - 10 ? { number: point.number, forward: true, time } : null;
  }

  function create(track) {
    const race = {
      laps: 0,
      nextGate: 1,
      nextPass: 0,
      finished: false,
      update(from, to) {
        if (race.finished) return;
        const marks = track.gates.map((gate) => ({ ...gate, internal: false }));
        const nextPass = track.passPoints[race.nextPass];
        // Cada movimiento mide como máximo 5,75 px; los pasos distan unos 50.
        // Solo hace falta comprobar el siguiente paso interno pendiente.
        if (nextPass) marks.push({ ...nextPass, internal: true });
        const crossings = marks
          .map((gate) => {
            const hit = gate.internal ? passingPoint(gate, from, to) : crossing(gate, from, to, gate.halfWidth);
            return hit ? { ...hit, internal: gate.internal } : null;
          })
          .filter(Boolean)
          .sort((a, b) => a.time - b.time);

        for (const gate of crossings) {
          if (gate.internal) {
            if (gate.forward && gate.number === race.nextPass) race.nextPass += 1;
            continue;
          }
          if (!gate.forward || gate.number !== race.nextGate) {
            // Un cruce inverso o fuera de orden obliga a empezar por el control 1.
            race.nextGate = 1;
            race.nextPass = 0;
            continue;
          }
          if (gate.number === 0) {
            // Cruzar solo las marcas visibles tomando un atajo no es una vuelta.
            if (race.nextPass === track.passPoints.length) race.laps += 1;
            race.finished = race.laps === totalLaps;
            race.nextGate = 1;
            race.nextPass = 0;
            if (race.finished) break;
          } else {
            race.nextGate = (gate.number + 1) % track.gates.length;
          }
        }
      },
    };
    return race;
  }

  function createChampionship() {
    return {
      roundIndex: 0,
      score: 0,
      results: [],
      finished: false,
      completeRound(hits) {
        // Registrar una llegada dos veces no debe duplicar los puntos.
        if (this.finished || this.results.length > this.roundIndex) return;
        const points = 100 + Math.max(0, 50 - hits * 5);
        this.results.push({ points, hits });
        this.score += points;
        this.finished = this.roundIndex === 2;
      },
      nextRound() {
        if (this.finished || this.results.length !== this.roundIndex + 1) return false;
        this.roundIndex += 1;
        return true;
      },
    };
  }

  return { create, createChampionship, totalLaps };
})();
