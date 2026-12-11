"use strict";

window.TinyRacersRace = (() => {
  const totalLaps = 1;

  function crossing(gate, from, to, halfWidth) {
    const dx = Math.cos(gate.angle); const dy = Math.sin(gate.angle);
    const before = (from.x - gate.x) * dx + (from.y - gate.y) * dy;
    const after = (to.x - gate.x) * dx + (to.y - gate.y) * dy;
    const forward = before < 0 && after >= 0; const backward = before >= 0 && after < 0;
    if (!forward && !backward) return null;
    const time = before / (before - after);
    const x = from.x + (to.x - from.x) * time; const y = from.y + (to.y - from.y) * time;
    const across = -(x - gate.x) * dy + (y - gate.y) * dx;
    return Math.abs(across) <= halfWidth ? { number: gate.number, forward, time } : null;
  }

  function passingPoint(point, from, to) {
    const dx = to.x - from.x; const dy = to.y - from.y;
    if (dx * Math.cos(point.angle) + dy * Math.sin(point.angle) <= 0) return null;
    const length = dx * dx + dy * dy || 1;
    const time = Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / length));
    const distance = Math.hypot(from.x + time * dx - point.x, from.y + time * dy - point.y);
    return distance <= point.halfWidth - 10 ? { number: point.number, time } : null;
  }

  function create(track) {
    const race = { laps: 0, nextGate: 1, nextPass: 0, finished: false,
      update(from, to) {
        if (race.finished) return;
        const marks = track.gates.map((gate) => ({ ...gate, internal: false }));
        const nextPass = track.passPoints[race.nextPass];
        if (nextPass) marks.push({ ...nextPass, internal: true });
        const hits = marks.map((mark) => {
          const hit = mark.internal ? passingPoint(mark, from, to) : crossing(mark, from, to, mark.halfWidth);
          return hit ? { ...hit, internal: mark.internal } : null;
        }).filter(Boolean).sort((a, b) => a.time - b.time);
        for (const hit of hits) {
          if (hit.internal) { if (hit.number === race.nextPass) race.nextPass += 1; continue; }
          if (!hit.forward || hit.number !== race.nextGate) { race.nextGate = 1; race.nextPass = 0; continue; }
          if (hit.number === 0) {
            if (race.nextPass === track.passPoints.length) race.laps = 1;
            race.finished = race.laps === 1; race.nextGate = 1; race.nextPass = 0;
          } else race.nextGate = (hit.number + 1) % track.gates.length;
          if (race.finished) break;
        }
      },
    };
    return race;
  }
  return { create, totalLaps, createChampionship: () => ({ roundIndex: 0, score: 0, results: [], finished: false }) };
})();
