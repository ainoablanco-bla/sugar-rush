/* Cada circuito comparte su geometría entre el dibujo y las colisiones. */
"use strict";

const TinyRacersTrack = (() => {
  const width = 720;
  const height = 450;
  // El tercer valor opcional de un punto es su semianchura: estrecha la pista.
  const layouts = [
    { name: "Val de Vainilla", difficulty: "SUAU", halfWidth: 44, points: [
      [320, 376], [590, 376], [650, 320], [650, 278], [590, 232],
      [650, 174], [650, 112], [604, 70], [420, 70, 34],
      [220, 70], [114, 70], [70, 118], [70, 312], [124, 376],
    ], checkpoints: [[5, 0.5], [8, 0.5], [11, 0.5]], obstacles: [
      ["xocolata", 0.10, 0, 25], ["candy", 0.36, 14, 13], ["cookie", 0.73, -14, 14],
    ] },
    { name: "Circuit de Cacao", difficulty: "MIJA", halfWidth: 40, points: [
      [320, 376], [588, 376], [650, 314], [650, 112], [604, 64],
      [474, 64], [464, 160], [410, 212], [354, 160], [344, 64],
      [118, 64], [70, 112], [70, 200, 32], [124, 246, 32],
      [70, 302], [70, 334], [112, 376],
    ], checkpoints: [[2, 0.5], [9, 0.5], [11, 0.5]], obstacles: [
      ["xocolata", 0.08, -5, 26], ["candy", 0.20, 13, 13],
      ["cookie", 0.46, -13, 14], ["xocolata", 0.62, 6, 25], ["candy", 0.87, -13, 13],
    ] },
    { name: "Fàbrica de Galetes", difficulty: "DIFÍCIL", halfWidth: 38, points: [
      [320, 376], [574, 376], [650, 320], [650, 242], [590, 198],
      [650, 142], [628, 82], [580, 66], [522, 120], [470, 66],
      [406, 66], [390, 180], [330, 232], [270, 180], [254, 66],
      [180, 66], [140, 110], [180, 164], [122, 220, 29],
      [70, 300, 29], [110, 376],
    ], checkpoints: [[2, 0.5], [9, 0.5], [19, 0.5]], obstacles: [
      ["cookie", 0.08, 14, 14], ["xocolata", 0.18, -7, 26],
      ["candy", 0.32, -14, 13], ["xocolata", 0.43, 6, 25],
      ["cookie", 0.58, 14, 14], ["candy", 0.72, -14, 13], ["xocolata", 0.91, 0, 26],
    ] },
  ];

  function distanceToSegment(x, y, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    if (dx === 0 && dy === 0) return Math.hypot(x - a.x, y - a.y);
    // t = 0 está en a; t = 1 está en b. Limitamos la proyección al segmento.
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - (a.x + t * dx), y - (a.y + t * dy));
  }

  function createTrack(index) {
    const layout = layouts[index];
    if (!layout) throw new RangeError("Ronda inexistent");
    const points = layout.points.map(([x, y, halfWidth = layout.halfWidth]) => ({ x, y, halfWidth }));
    const segments = points.map((a, i) => {
      const b = points[(i + 1) % points.length]; // Cierra la última curva.
      return { a, b, length: Math.hypot(b.x - a.x, b.y - a.y) };
    });
    const length = segments.reduce((sum, segment) => sum + segment.length, 0);
    // Marcas visibles en tramos rectos: su línea no cruza otra parte de la chicane.
    const gateDistances = [12, ...layout.checkpoints.map(([index, fraction]) =>
      segments.slice(0, index).reduce((sum, segment) => sum + segment.length, 0) + segments[index].length * fraction)];

    function pointAt(distance) {
      distance = ((distance % length) + length) % length;
      for (const segment of segments) {
        if (distance <= segment.length) {
          const t = distance / segment.length;
          return {
            x: segment.a.x + (segment.b.x - segment.a.x) * t,
            y: segment.a.y + (segment.b.y - segment.a.y) * t,
            angle: Math.atan2(segment.b.y - segment.a.y, segment.b.x - segment.a.x),
            halfWidth: segment.a.halfWidth + (segment.b.halfWidth - segment.a.halfWidth) * t,
          };
        }
        distance -= segment.length;
      }
    }

    // Positivo dentro de la carretera; negativo fuera. Dibujo y choque lo comparten.
    function roadClearance(x, y) {
      let clearance = -Infinity;
      for (const { a, b, length: segmentLength } of segments) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (segmentLength * segmentLength)));
        const radius = a.halfWidth + (b.halfWidth - a.halfWidth) * t;
        const distance = Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
        clearance = Math.max(clearance, radius - distance);
      }
      return clearance;
    }

    const obstacles = layout.obstacles.map(([type, fraction, offset, radius]) => {
      const point = pointAt(length * fraction);
      return {
        type, radius, distance: length * fraction,
        x: point.x - Math.sin(point.angle) * offset,
        y: point.y + Math.cos(point.angle) * offset,
      };
    });
    const track = {
      id: index, name: layout.name, difficulty: layout.difficulty,
      width, height, roadHalfWidth: layout.halfWidth, points, length, pointAt, obstacles,
      start: pointAt(-28),
      // La meta está un poco después de la unión inicial para quedar en una recta.
      gates: gateDistances.map((distance, number) => ({ ...pointAt(distance), number, distance })),
      // Pasos internos cada 50 px como máximo. No añaden marcas a la pantalla.
      passPoints: Array.from({ length: Math.ceil(length / 50) - 1 }, (_, i) => {
        const distance = 12 + length * (i + 1) / Math.ceil(length / 50);
        return { ...pointAt(distance), number: i, distance };
      }),
      isRoad: (x, y) => roadClearance(x, y) >= 0,
      canPlaceKart: (x, y, halfSize) => roadClearance(x, y) >= halfSize * Math.SQRT2,
      // Contacto durante todo el desplazamiento, también en reversa.
      solidBetween: (from, to, radius) => obstacles.find((obstacle) => {
        if (obstacle.type === "xocolata") return false;
        const contactRadius = obstacle.radius + radius;
        const startDistance = Math.hypot(from.x - obstacle.x, from.y - obstacle.y);
        const movingAway = (from.x - obstacle.x) * (to.x - from.x) + (from.y - obstacle.y) * (to.y - from.y) > 0;
        // Si está justo en contacto, debe poder separarse sin quedar pegado.
        if (startDistance <= contactRadius && movingAway) return false;
        return distanceToSegment(obstacle.x, obstacle.y, from, to) <= contactRadius;
      }),
      chocolateBetween: (from, to, radius) => obstacles.some((obstacle) =>
        obstacle.type === "xocolata" && distanceToSegment(obstacle.x, obstacle.y, from, to) <= obstacle.radius + radius),
      draw: (ctx) => draw(ctx, track, roadClearance),
      drawGates: (ctx, nextGate) => drawGates(ctx, track, nextGate),
    };
    return track;
  }

  // Generador determinista: el servidor comparte la semilla y cada navegador
  // reconstruye exactamente la misma pista sin enviar un mapa enorme.
  function createRandomTrack(seed) {
    let state = (Number(seed) >>> 0) || 1;
    const random = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
    const points = Array.from({ length: 16 }, (_, i) => {
      const angle = -Math.PI / 2 + i * Math.PI * 2 / 16;
      const wobble = 0.9 + random() * 0.2;
      return [360 + Math.cos(angle) * 270 * wobble, 225 + Math.sin(angle) * 160 * wobble];
    });
    const obstacles = [];
    for (let i = 0; i < 6; i += 1) {
      const types = ["cookie", "candy", "xocolata"];
      obstacles.push([types[i % types.length], 0.12 + i * 0.13, (random() < 0.5 ? -1 : 1) * (10 + random() * 7), types[i % 3 === 0 ? 2 : 1]]);
    }
    const layout = { name: "Pista sorpresa", difficulty: "ALEATORIA", halfWidth: 42, points,
      checkpoints: [[4, 0.5], [8, 0.5], [12, 0.5]], obstacles };
    const previous = layouts.push(layout) - 1;
    const track = createTrack(previous);
    layouts.pop();
    track.id = `random-${Number(seed) >>> 0}`;
    track.seed = Number(seed) >>> 0;
    track.name = `Pista sorpresa ${String(track.seed).slice(-4)}`;
    return track;
  }

  function rect(ctx, color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function candyTree(ctx, x, y, color) {
    rect(ctx, "#93bcaa", x - 9, y + 19, 25, 5);
    rect(ctx, "#b9877c", x + 1, y, 5, 22);
    rect(ctx, "#ffedda", x + 1, y, 2, 20);
    rect(ctx, "#775969", x - 10, y - 15, 26, 20);
    rect(ctx, "#775969", x - 6, y - 19, 18, 28);
    rect(ctx, color, x - 10, y - 12, 23, 15);
    rect(ctx, color, x - 6, y - 16, 15, 22);
    rect(ctx, "#fff3e5", x - 6, y - 12, 8, 4);
    rect(ctx, "#fff3e5", x - 6, y - 8, 4, 5);
    rect(ctx, "#ffffff66", x + 5, y, 4, 3);
  }

  function gumdrop(ctx, x, y, color) {
    rect(ctx, "#99c3aa", x - 3, y + 10, 19, 4);
    rect(ctx, color, x, y, 11, 13);
    rect(ctx, color, x + 3, y - 4, 5, 4);
    rect(ctx, color, x - 3, y + 6, 17, 7);
    rect(ctx, "#fff4dc", x + 2, y + 1, 3, 4);
  }

  function draw(ctx, track, roadClearance) {
    // Un píxel lógico mide 2 × 2: bordes escalonados y textura de galleta.
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        const clearance = roadClearance(x, y);
        const crumb = (x * 13 + y * 7) % 59;
        let color = crumb < 5 ? "#b7dbbd" : "#c7e5c7";
        if (clearance >= -2) {
          color = (Math.floor(x / 9) + Math.floor(y / 9)) % 2 ? "#fff1db" : "#ed98af";
        }
        if (clearance >= 0) {
          color = crumb < 6 ? "#cc966e" : crumb > 53 ? "#edc294" : "#deb084";
        }
        rect(ctx, color, x, y, 2, 2);
      }
    }

    // Marcas centrales que siguen el trazado elegido.
    for (let distance = 0; distance < track.length; distance += 26) {
      const point = track.pointAt(distance);
      ctx.save();
      ctx.translate(Math.round(point.x), Math.round(point.y));
      ctx.rotate(point.angle);
      rect(ctx, "#f7dbac", -4, -1, 8, 2);
      ctx.restore();
    }

    // Decoración del jardín interior y de las esquinas. No son obstáculos físicos.
    candyTree(ctx, 26, 29, "#efa0ba");
    candyTree(ctx, width - 30, 35, "#b7a5d8");
    candyTree(ctx, 27, height - 30, "#b7a5d8");
    candyTree(ctx, width - 27, height - 30, "#efa0ba");
    for (let y = 120; y <= 300; y += 75) {
      for (let x = 170; x <= 550; x += 95) {
        if (roadClearance(x, y) > -40) continue;
        if ((x + y) % 3 === 0) candyTree(ctx, x, y, "#efa0ba");
        else gumdrop(ctx, x, y, "#91c5c0");
      }
    }

    // Confeti de azúcar: posiciones fijas, sin azar entre fotogramas.
    const sprinkles = [[14, 102], [462, 175], [65, 17], [388, 280], [89, 282], [403, 15], [197, 146], [291, 179], [156, 155], [322, 163], [250, 99], [240, 187]];
    sprinkles.forEach(([x, y], index) => {
      if (!track.isRoad(x, y)) rect(ctx, index % 2 ? "#f6fbde" : "#eaa9b9", x, y, 4, 2);
    });
    track.obstacles.forEach((obstacle) => drawObstacle(ctx, obstacle));
  }

  function drawGates(ctx, track, nextGate) {
    track.gates.forEach((gate) => {
      const color = gate.number === nextGate ? "#496d70" : "#a87580";
      ctx.save();
      ctx.translate(gate.x, gate.y);
      ctx.rotate(gate.angle);
      for (let y = -gate.halfWidth; y < gate.halfWidth; y += 4) {
        if (gate.number === 0) {
          for (let col = 0; col < 3; col += 1) {
            rect(ctx, (Math.round(y + gate.halfWidth) + col * 4) % 8 ? "#66515b" : "#fff4dc", col * 4 - 6, y, 4, 4);
          }
        } else {
          rect(ctx, color, -2, y, 4, 2);
        }
      }
      // Flecha de píxeles: indica el sentido válido del cruce.
      rect(ctx, "#fff4dc", -27, -2, 12, 4);
      rect(ctx, "#fff4dc", -19, -6, 4, 12);
      rect(ctx, "#fff4dc", -15, -2, 4, 4);
      ctx.restore();
      ctx.font = "bold 10px monospace";
      ctx.fillStyle = "#49364f";
      ctx.fillText(gate.number === 0 ? "META" : String(gate.number), gate.x + 8, gate.y - 8);
    });
  }

  function drawObstacle(ctx, obstacle) {
    const { x, y, radius, type } = obstacle;
    // Siluetas de píxeles que representan su área circular de contacto.
    for (let dy = -radius; dy < radius; dy += 2) {
      for (let dx = -radius; dx < radius; dx += 2) {
        if (dx * dx + dy * dy > radius * radius) continue;
        let color;
        if (type === "xocolata") color = dy < -radius / 2 ? "#a66b4e" : "#694237";
        else if (type === "cookie") color = Math.abs(dx) + Math.abs(dy) > radius ? "#b67a50" : "#ecc28b";
        else color = Math.floor((dx + dy + radius * 2) / 5) % 2 ? "#fff1d7" : "#df679b";
        rect(ctx, color, Math.round(x + dx), Math.round(y + dy), 2, 2);
      }
    }
    if (type === "cookie") {
      [[-6, -5], [4, -4], [-1, 5]].forEach(([dx, dy]) => rect(ctx, "#785047", Math.round(x + dx), Math.round(y + dy), 3, 3));
    } else if (type === "xocolata") {
      rect(ctx, "#bf8960", Math.round(x - 11), Math.round(y - 10), 10, 2);
      rect(ctx, "#bf8960", Math.round(x + 6), Math.round(y + 6), 6, 2);
    } else {
      rect(ctx, "#f7c2d3", Math.round(x - 5), Math.round(y - 8), 6, 3);
    }
  }

  return { createTrack, createRandomTrack, totalTracks: layouts.length };
ºººº})();

// La misma geometría sirve en el navegador y en el servidor Node.
if (typeof window !== "undefined") window.TinyRacersTrack = TinyRacersTrack;
if (typeof module !== "undefined") module.exports = TinyRacersTrack;
