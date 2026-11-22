// DOM/Canvas mínimo: ejecuta los scripts reales sin instalar un navegador.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

module.exports = function createGame(startFor) {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  const run = (file) => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), sandbox);
  run("js/track.js");
  run("js/race.js");
  const state = {};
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
  const ids = ["game", "play-button", "start-screen", "game-status", "track-name", "lap-counter", "checkpoint-counter", "round-counter", "score-counter", "finish-screen", "finish-title", "finish-summary", "finish-hint", "replay-button", "countdown-screen", "countdown-round", "countdown-track", "countdown-number", "standings", "final-score"];
  for (let i = 0; i < 3; i += 1) ids.push(`result-row-${i}`, `result-track-${i}`, `result-points-${i}`);
  for (const id of ids) {
    elements[id] = element();
  }
  const context = new Proxy({}, {
    get(target, key) {
      if (key === "translate") return (x, y) => { state.position = { x, y }; };
      if (key === "rotate") return (angle) => { state.angle = angle; };
      return target[key] ?? (() => {});
    },
  });
  elements.game.getContext = () => context;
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
