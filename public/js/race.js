"use strict";
(function (root) {
  function create(track) {
    let lastPose = null, lastRoad = null;
    // Progress is measured on the road ribbon, not on independent tangent planes.
    // Nearby planes can intersect inside a legal corner and be crossed out of order.
    return {
      laps: 0, nextPass: 0, finished: false, finishTime: null, finishPosition: null,
      update(from, to, elapsed = 0, dt = 0) {
        if (this.finished) return;
        const movement = Math.hypot(to.x - from.x, to.y - from.y);
        if (!Number.isFinite(movement) || movement < 1e-8) return;
        // At 261 units/s, a 25 ms physics step moves at most 6.525 units.
        // Larger displacements are rejected as teleports.
        if (movement > 8) return;
        const fromRoad = lastPose && lastPose.x === from.x && lastPose.y === from.y ? lastRoad : track.nearest(from);
        const toRoad = track.nearest(to);
        lastPose = {x: to.x, y: to.y}; lastRoad = toRoad;
        if (fromRoad.distance > track.roadHalfWidth - 10 || toRoad.distance > track.roadHalfWidth - 10) return;
        if (movement > 4 && !track.canPlaceKart((from.x + to.x) / 2, (from.y + to.y) / 2, 10)) return;
        const a = fromRoad.along, b = toRoad.along;
        let forward = b - a;
        if (forward < -track.length / 2) forward += track.length;
        if (forward > track.length / 2) forward -= track.length;
        // Projection can jump around the inside of a tight bend. This bound covers
        // the local road width but cannot award a remote stretch of the circuit.
        if (forward > 0 && forward <= Math.PI * track.roadHalfWidth + movement * 4) {
          while (this.nextPass < track.passPoints.length) {
            const gate = track.passPoints[this.nextPass];
            const distance = (gate.distance - a + track.length) % track.length;
            if (distance > forward + 1e-6) break;
            this.nextPass++;
          }
        }
        const gate = track.finish, c = Math.cos(gate.angle), s = Math.sin(gate.angle);
        const before = (from.x - gate.x) * c + (from.y - gate.y) * s;
        const after = (to.x - gate.x) * c + (to.y - gate.y) * s;
        if (before < 0 && after >= 0) {
          const fraction = before / (before - after);
          const x = from.x + (to.x - from.x) * fraction;
          const y = from.y + (to.y - from.y) * fraction;
          if (Math.abs(-(x - gate.x) * s + (y - gate.y) * c) > track.roadHalfWidth - 10 + 1e-6) return;
          if (this.nextPass === track.passPoints.length && forward >= 0) {
            this.laps++;
            if (this.laps === 3) {
              this.finished = true;
              this.finishTime = elapsed - dt + dt * fraction;
            }
          }
          // An incomplete lap cannot borrow checkpoints from the next lap.
          this.nextPass = 0;
        }
      },
    };
  }
  function registerFinishes(runners) {
    let count = runners.filter((r) => r.race.finishPosition !== null).length;
    const arrivals = runners.filter((r) => r.race.finished && r.race.finishPosition === null)
      .sort((a, b) => a.race.finishTime - b.race.finishTime || a.number - b.number);
    for (const runner of arrivals) runner.race.finishPosition = ++count;
    // Keep the previous order when validated progress is tied. Kart number is
    // only the initial grid order, never a repeated artificial overtake.
    standings(runners).forEach((runner,index)=>{runner.race.rank=index+1;});
  }
  function standings(runners) {
    return [...runners].sort((a, b) => {
      if (a.race.finished !== b.race.finished) return a.race.finished ? -1 : 1;
      if (a.race.finished) {
        if (a.race.finishPosition != null && b.race.finishPosition != null) return a.race.finishPosition - b.race.finishPosition;
        return a.race.finishTime - b.race.finishTime || a.number - b.number;
      }
      return b.race.laps - a.race.laps || b.race.nextPass - a.race.nextPass || (a.race.rank??a.number) - (b.race.rank??b.number);
    });
  }
  const api = { create, registerFinishes, standings, totalLaps: 3 };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.TinyRacersRace = api;
})(typeof window !== "undefined" ? window : globalThis);
