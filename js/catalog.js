"use strict";
(function (root) {
  const characters = [
    { id: "nora", name: "Nora de Nata", color: "#fff1d2", accent: "#ee6f9e", shape: "cream", description: "Una pilot de nata amb un barret de cirera." },
    { id: "roc", name: "Roc de Cacau", color: "#8c513d", accent: "#f7bd65", shape: "chocolate", description: "Un explorador de xocolata amb casc daurat." },
    { id: "ona", name: "Ona de Gelea", color: "#55c8b0", accent: "#733f9c", shape: "jelly", description: "Una corredora de gelea amb ulleres violetes." },
    { id: "pol", name: "Pol de Menta", color: "#d8eff1", accent: "#e65370", shape: "mint", description: "Un pilot de menta amb una gorra de caramel." },
  ];
  const cars = [
    { id: "galeta", name: "Galeta de Xocolata", color: "#c99256", accent: "#58372f", description: "Xassís rectangular de galeta i tauletes de xocolata." },
    { id: "gominola", name: "Gominola", color: "#e978b7", accent: "#873f9c", description: "Carrosseria arrodonida de gelea i aleró violeta." },
    { id: "cupcake", name: "Cupcake", color: "#a48add", accent: "#fff1d2", description: "Base de magdalena, nata i una cirera." },
    { id: "basto", name: "Bastó de Caramel", color: "#f5ebe1", accent: "#e85a72", description: "Dos bastons llargs amb franges vermelles i blanques." },
  ];
  const environments = [
    { id: "galetes", name: "Vall de les Galetes", ground: "#b5d3a1", road: "#c69660", edge: "#fff0d3", sky: "#b9dfe9", decor: "#d6a467" },
    { id: "xocolata", name: "Fàbrica de Xocolata", ground: "#a57b87", road: "#855849", edge: "#f5cc94", sky: "#d8c1da", decor: "#633b35" },
    { id: "llaminadures", name: "Jardí de Llaminadures", ground: "#a4d5bb", road: "#c39bbd", edge: "#fff5db", sky: "#bae4e1", decor: "#ee82ad" },
    { id: "port", name: "Port de Caramel", ground: "#8ecbd3", road: "#d2ad79", edge: "#fff1c9", decor: "#a96b4b" },
    { id: "bosc", name: "Bosc de Cotó de Sucre", ground: "#a8bdad", road: "#d6b1cc", edge: "#fff5ec", decor: "#eeb3d2" },
  ];
  const colors = ["#ee668b", "#287aaf", "#8554b2", "#b97612"];
  const api = { characters, cars, environments, colors, getCharacter: (id) => characters.find((c) => c.id === id) || characters[0], getCar: (id) => cars.find((c) => c.id === id) || cars[0], getEnvironment: (id) => environments.find((c) => c.id === id) || environments[0] };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.TinyRacersCatalog = api;
})(typeof window !== "undefined" ? window : globalThis);
