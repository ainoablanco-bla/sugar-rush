const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const tracks = require("../js/track.js");

const seeds = [101, 202, 303];
const generated = seeds.map((seed) => tracks.createRandomTrack(seed));
assert.equal(new Set(generated.map((track) => JSON.stringify(track.points))).size, 3);
for (const track of generated) {
  assert(track.canPlaceKart(track.start.x, track.start.y, 10));
  assert.equal(track.obstacles.length, 6);
  assert(track.obstacles.every((obstacle) => track.isRoad(obstacle.x, obstacle.y)));
}
console.log("OK: tres circuitos aleatorios distintos y salidas válidas");

const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, "../js/race.js"), "utf8"), sandbox);
for (const track of generated) {
  const race = sandbox.window.TinyRacersRace.create(track);
  let from = track.pointAt(-28);
  for (let distance = -25; distance < track.length + 20; distance += 3) {
    const to = track.pointAt(distance); race.update(from, to); from = to;
  }
  assert.equal(race.laps, 1);
  assert.equal(race.finished, true);
}
console.log("OK: una vuelta válida termina un circuito");

const createGame = require("./game-harness.cjs");
const game = createGame();
game.click("play-button");
game.click("car-confirm");
game.step(1);
assert.equal(game.elements["start-screen"].hidden, true);
assert.match(game.elements["round-counter"].textContent, /Vuelta 1\/3/);
game.step(220);
assert.equal(game.elements["mode-label"].textContent, "1 JUGADOR · 3 BOTS");
console.log("OK: solitario inicia tres bots identificados");
