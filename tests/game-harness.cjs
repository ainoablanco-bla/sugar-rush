// DOM/Canvas mínimo: ejecuta los scripts reales sin instalar un navegador.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

module.exports = function createGame(startFor, network) {
  const sandbox = { window: { __TINY_RACERS_TEST_FIXED_TRACKS__: true } };
  vm.createContext(sandbox);
  const run = (file) => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), sandbox);
  run("js/track.js");
  run("js/race.js");
  run("js/renderer3d.js");
  const state = {};
  if (network) sandbox.window.TinyRacersNetwork = network;
  const createTrack = sandbox.window.TinyRacersTrack.createTrack;
  sandbox.window.TinyRacersTrack.createTrack = (index) => {
    const track = createTrack(index);
    if (startFor) track.start = startFor(track);
    // El paisaje se comprueba aparte; aquí interesan la física y la interfaz.
    track.draw = () => {};
    track.drawGates = () => {};
    return track;
  };
  const createRace = sandbox.window.TinyRacersRace.create;
  sandbox.window.TinyRacersRace.create = (track) => {
    state.track = track;
    state.race = createRace(track);
    return state.race;
  };
  function element() {
    return {
      hidden: false, textContent: "", listeners: {},
      addEventListener(type, callback) { this.listeners[type] = callback; },
      focus() {
        document.activeElement?.listeners.blur?.();
        document.activeElement = this;
      },
    };
  }
  const elements = {};
  const ids = ["game", "minimap", "preview-canvas", "play-button", "two-player-button", "menu-button", "network-panel", "car-selection", "car-name", "car-description", "car-prev", "car-next", "car-confirm", "start-screen", "game-status", "track-name", "lap-counter", "checkpoint-counter", "round-counter", "score-counter", "finish-screen", "finish-title", "finish-summary", "finish-hint", "replay-button", "countdown-screen", "countdown-round", "countdown-track", "countdown-number", "standings", "final-score", "mode-label", "online-results"];
  for (let i = 0; i < 3; i += 1) ids.push(`result-row-${i}`, `result-track-${i}`, `result-points-${i}`);
  for (const id of ids) {
    elements[id] = element();
  }
  const context = new Proxy({}, {
    get(target, key) {
      if (key === "translate") return (x, y) => { state.position = { x, y }; state.drawnKarts?.push({ x, y }); };
      if (key === "rotate") return (angle) => { state.angle = angle; };
      if (key === "drawImage") return () => { state.labels = []; state.drawnKarts = []; };
      if (key === "fillText") return (label) => { state.labels.push(label); };
      return target[key] ?? (() => {});
    },
  });
  for (const id of ["game", "minimap", "preview-canvas"]) elements[id].getContext = (kind) => kind === "2d" ? context : null;
  const document = {
    activeElement: null, hidden: false, listeners: {},
    querySelector: (selector) => elements[selector.slice(1)],
    createElement: () => ({ getContext: () => context }),
    addEventListener(type, callback) { this.listeners[type] = callback; },
  };
  const frames = [];
  const listeners = {};
  sandbox.document = document;
  sandbox.window.requestAnimationFrame = (callback) => frames.push(callback);
  sandbox.window.addEventListener = (type, callback) => { listeners[type] = callback; };
  run("js/game.js");
  let time = 0;
  return {
    state, elements, frames, document, listeners,
    click: (id) => elements[id].listeners.click(),
    key: (type, code) => listeners[type]({ code, preventDefault() {} }),
    step(count, fps = 60) {
      for (let i = 0; i < count; i += 1) {
        time += 1000 / fps;
        frames.shift()?.(time);
      }
    },
  };
};
