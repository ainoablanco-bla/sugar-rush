const test = require("node:test");
const assert = require("node:assert/strict");
const { WebSocket } = require("ws");
const { createGameServer } = require("../server.js");

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function openClient(address) {
  const socket = new WebSocket(`ws://${address}/ws`); const messages = [];
  socket.on("message", (data) => messages.push(JSON.parse(data)));
  await new Promise((resolve, reject) => { socket.once("open", resolve); socket.once("error", reject); });
  return { socket, messages, get room() { return messages.filter((m) => m.type === "state").at(-1)?.room; } };
}
async function until(predicate) { for (let i = 0; i < 100; i += 1) { if (predicate()) return; await wait(10); } throw new Error("timeout"); }

test("dos clientes comparten tres semillas, salidas, circuito individual y alias temporal", async (t) => {
  const game = createGameServer({ countdownMs: 30, tickMs: 10 });
  await new Promise((resolve) => game.server.listen(0, "127.0.0.1", resolve));
  const address = `127.0.0.1:${game.server.address().port}`; const a = await openClient(address); const b = await openClient(address);
  t.after(async () => { a.socket.terminate(); b.socket.terminate(); await game.close(); });
  a.socket.send(JSON.stringify({ type: "create", name: "", carId: "cupcake" })); await until(() => a.room);
  assert.equal(a.room.players[0].name, "Jugador 1"); const code = a.room.code;
  assert.equal(a.room.players[0].carId, "cupcake");
  b.socket.send(JSON.stringify({ type: "join", name: "Berta", code })); await until(() => b.room?.players.length === 2);
  a.socket.send(JSON.stringify({ type: "start" })); await until(() => a.room.phase === "racing");
  assert.equal(a.room.trackSeeds.length, 3); assert.equal(a.room.players[0].circuitIndex, 0); assert.notDeepEqual(a.room.players[0].spawn, a.room.players[1].spawn);
  const old = a.room.matchId; a.socket.send(JSON.stringify({ type: "finish", matchId: old, roundIndex: 0, hits: 0 })); await wait(30);
  assert.equal(a.room.players[0].circuitIndex, 0); // El cliente no puede declararse ganador.
  const response = await fetch(`http://${address}/api/matches/${old}`); assert.equal(response.status, 200); const match = await response.json(); assert.equal(match.round, 1);
});

test("cada sala es independiente y los identificadores desconocidos devuelven 404", async (t) => {
  const game = createGameServer(); await new Promise((resolve) => game.server.listen(0, "127.0.0.1", resolve));
  const address = `127.0.0.1:${game.server.address().port}`; const a = await openClient(address); const b = await openClient(address);
  t.after(async () => { a.socket.terminate(); b.socket.terminate(); await game.close(); });
  a.socket.send(JSON.stringify({ type: "create", name: "A" })); b.socket.send(JSON.stringify({ type: "create", name: "B" })); await until(() => a.room && b.room);
  assert.notEqual(a.room.code, b.room.code); assert.equal(a.room.players.length, 1); assert.equal(b.room.players.length, 1);
  assert.equal((await fetch(`http://${address}/api/matches/no-existe`)).status, 404);
});
