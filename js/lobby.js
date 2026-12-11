"use strict";

(() => {
  const network = window.TinyRacersNetwork;
  const name = document.querySelector("#player-name");
  const code = document.querySelector("#join-code");
  const create = document.querySelector("#create-room");
  const join = document.querySelector("#join-room");
  const start = document.querySelector("#start-room");
  const leave = document.querySelector("#leave-room");
  const roomLabel = document.querySelector("#room-code");
  const participants = document.querySelector("#participants");
  const notice = document.querySelector("#network-notice");
  let connecting = false;
  let previousList = "";
  let previousPhase = null;

  function refresh(room) {
    const inside = Boolean(room);
    create.disabled = join.disabled = connecting || inside;
    name.disabled = code.disabled = connecting || inside;
    leave.hidden = !inside && !connecting;
    start.hidden = !inside;
    start.disabled = !inside || room.hostId !== network.playerId || room.players.length < 2 || room.phase !== "lobby";
    roomLabel.textContent = inside ? `SALA ${room.code}` : "SENSE SALA";
    const list = inside ? room.players.map(({ id, name, carId, color, circuitIndex, finished }) => ({ id, name, carId, color, circuitIndex, finished, host: id === room.hostId })) : [];
    const serialized = JSON.stringify(list);
    if (serialized === previousList) return;
    previousList = serialized;
    participants.replaceChildren();
    for (const player of list) {
      const item = document.createElement("li");
      const badge = document.createElement("span");
      badge.className = "player-badge";
      badge.style.backgroundColor = player.color;
      badge.textContent = player.id;
      item.append(badge, document.createTextNode(` ${player.name}${player.id === network.playerId ? " (tú)" : ""}${player.host ? " · creador" : ""} · ${player.carId || "galleta"} · ${player.finished ? "meta" : `vuelta ${Math.min(3, (player.circuitIndex || 0) + 1)}/3`}`));
      participants.append(item);
    }
  }
  create.addEventListener("click", () => { notice.textContent = "Connectant…"; network.create(name.value, window.TinyRacersSelectedCar); });
  join.addEventListener("click", () => { notice.textContent = "Connectant…"; network.join(name.value, code.value, window.TinyRacersSelectedCar); });
  start.addEventListener("click", () => network.start());
  leave.addEventListener("click", () => { network.leave(); refresh(null); notice.textContent = "Has sortit de la sala."; });
  network.on("connection", (value) => { connecting = value; if (!network.room) previousPhase = null; refresh(network.room); });
  network.on("state", (room) => {
    connecting = false;
    if (notice.textContent === "Connectant…") notice.textContent = "Sala connectada. Comparteix el codi i espera l'inici del creador.";
    if (room.phase === "countdown" && previousPhase !== "countdown") notice.textContent = "Compte enrere compartit. Prepara't per sortir!";
    previousPhase = room.phase;
    refresh(room);
  });
  network.on("notice", (message) => { notice.textContent = message; });
  network.on("disconnect", (message) => { notice.textContent = message; refresh(null); });
  refresh(null);
})();
