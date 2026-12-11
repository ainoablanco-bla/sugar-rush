"use strict";

// Renderer WebGL pequeño y autónomo. Los circuitos siguen siendo la geometría
// compartida de track.js; aquí se convierten a carretera y volúmenes 3D.
window.TinyRacersRenderer3D = (() => {
  const carStyles = {
    galleta: { body: "#d79b62", trim: "#694237", accent: "#ecc28b" },
    gominola: { body: "#e76a9b", trim: "#8e3f73", accent: "#ffd36e" },
    cupcake: { body: "#9b80d2", trim: "#6e547e", accent: "#fff1d7" },
    baston: { body: "#ef5d67", trim: "#fff4dc", accent: "#b94865" },
  };
  const hex = (value) => { const n = parseInt(value.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function multiply(a, b) { const out = new Float32Array(16); for (let c = 0; c < 4; c += 1) for (let r = 0; r < 4; r += 1) out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return out; }
  function perspective(fov, aspect, near, far) { const f = 1 / Math.tan(fov / 2); return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]); }
  function lookAt(eye, target) { const z = norm(sub(eye, target)); const x = norm(cross([0, 1, 0], z)); const y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -x[0] * eye[0] - x[1] * eye[1] - x[2] * eye[2], -y[0] * eye[0] - y[1] * eye[1] - y[2] * eye[2], -z[0] * eye[0] - z[1] * eye[1] - z[2] * eye[2], 1]); }
  function translation(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
  function scale(x, y, z) { return new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]); }
  function rotationY(angle) { const c = Math.cos(angle); const s = Math.sin(angle); return new Float32Array([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1]); }
  function model(x, y, z, angle, sx, sy, sz) { return multiply(multiply(translation(x, y, z), rotationY(angle)), scale(sx, sy, sz)); }
  function world(point) { return [point.x - 360, 0, point.y - 225]; }
  function create(canvas, minimap) {
    const gl = canvas.getContext("webgl", { antialias: false }) || canvas.getContext("experimental-webgl");
    if (!gl) return { available: false, render() {}, updateMinimap() {}, preview() {} };
    const vertex = "attribute vec3 a_position; uniform mat4 u_matrix; void main(){gl_Position=u_matrix*vec4(a_position,1.0);}";
    const fragment = "precision mediump float; uniform vec3 u_color; void main(){gl_FragColor=vec4(u_color,1.0);}";
    const compile = (type, source) => { const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader); return shader; };
    const program = gl.createProgram(); gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex)); gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment)); gl.linkProgram(program);
    const position = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, position); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,-1, 1,-1,-1, -1,1,-1, 1,1,-1, -1,-1,1, 1,-1,1, -1,1,1, 1,1,1]), gl.STATIC_DRAW);
    const indices = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0,1,2,2,1,3,4,6,5,5,6,7,0,4,1,1,4,5,2,3,6,6,3,7,0,2,4,4,2,6,1,5,3,3,5,7]), gl.STATIC_DRAW);
    const aPosition = gl.getAttribLocation(program, "a_position"); const uMatrix = gl.getUniformLocation(program, "u_matrix"); const uColor = gl.getUniformLocation(program, "u_color");
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    function drawBox(matrix, color, view) { gl.uniformMatrix4fv(uMatrix, false, multiply(view, matrix)); gl.uniform3fv(uColor, hex(color)); gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0); }
    function drawKart(pose, style, view, local = false) {
      const car = carStyles[style] || carStyles.galleta; const p = world(pose); const angle = pose.angle;
      drawBox(model(p[0], 2.2, p[2], angle, 13, 2.5, 7), car.body, view);
      drawBox(model(p[0] - Math.cos(angle) * 2, 5, p[2] - Math.sin(angle) * 2, angle, 7, 3.2, 5), car.accent, view);
      for (const [dx, dz] of [[-8,-6],[-8,6],[8,-6],[8,6]]) { const x = p[0] + Math.cos(angle) * dx - Math.sin(angle) * dz; const z = p[2] + Math.sin(angle) * dx + Math.cos(angle) * dz; drawBox(model(x, 1.4, z, angle, 2.2, 2, 1.6), car.trim, view); }
      if (style === "baston") drawBox(model(p[0], 7, p[2], angle, 2, 3, 6), car.trim, view);
      if (style === "cupcake") drawBox(model(p[0], 7.5, p[2], angle, 5, 1.5, 4), car.body, view);
      if (local) drawBox(model(p[0], 8.8, p[2], angle, 1, 0.4, 1), "#ffffff", view);
    }
    function render(track, localPose, rivals, localStyle = "galleta") {
      const forward = [Math.cos(localPose.angle), 0, Math.sin(localPose.angle)]; const p = world(localPose);
      const eye = [p[0] - forward[0] * 62, 38, p[2] - forward[2] * 62]; const target = [p[0] + forward[0] * 65, 0, p[2] + forward[2] * 65]; const view = multiply(perspective(Math.PI / 3, canvas.width / canvas.height, 1, 3000), lookAt(eye, target));
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0.55, 0.78, 0.7, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, position); gl.enableVertexAttribArray(aPosition); gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
      drawBox(model(0, -3, 0, 0, 900, 2, 700), "#a9d8b2", view);
      for (let i = 0; i < track.points.length; i += 1) { const a = track.points[i]; const b = track.points[(i + 1) % track.points.length]; const dx = b.x - a.x; const dz = b.y - a.y; const length = Math.hypot(dx, dz); const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; const w = (a.halfWidth + b.halfWidth) / 2; const m = world(mid); drawBox(model(m[0], 0, m[2], Math.atan2(dz, dx), length / 2, 1.5, w), "#d7a170", view); drawBox(model(m[0], 1.6, m[2], Math.atan2(dz, dx), length / 2, 0.35, w + 1), "#fff0d0", view); }
      for (const obstacle of track.obstacles) { const o = world(obstacle); drawBox(model(o[0], obstacle.type === "xocolata" ? 1 : 5, o[2], 0, obstacle.radius, obstacle.type === "xocolata" ? 1 : 5, obstacle.radius), obstacle.type === "xocolata" ? "#57342d" : obstacle.type === "cookie" ? "#ecc28b" : "#df679b", view); }
      for (const rival of rivals) drawKart(rival.pose, rival.carId, view, false); drawKart(localPose, localStyle, view, true);
    }
    function updateMinimap(track, localPose, rivals) {
      if (!minimap) return; const m = minimap.getContext("2d"); const sx = minimap.width / track.width; const sy = minimap.height / track.height; m.clearRect(0, 0, minimap.width, minimap.height); m.fillStyle = "#49364f"; m.fillRect(0, 0, minimap.width, minimap.height); m.lineWidth = Math.max(5, track.roadHalfWidth * 2 * sx); m.strokeStyle = "#d7a170"; m.beginPath(); track.points.forEach((point, i) => { const x = point[0] * sx; const y = point[1] * sy; if (!i) m.moveTo(x, y); else m.lineTo(x, y); }); m.closePath(); m.stroke(); m.lineWidth = 2; m.strokeStyle = "#fff0d0"; m.stroke(); const dot = (pose, color, local) => { const x = pose.x * sx; const y = pose.y * sy; m.save(); m.translate(x, y); m.rotate(pose.angle); m.fillStyle = color; m.strokeStyle = local ? "#ffffff" : "#1c1425"; m.lineWidth = local ? 3 : 1; m.beginPath(); m.moveTo(7, 0); m.lineTo(-5, -4); m.lineTo(-5, 4); m.closePath(); m.fill(); m.stroke(); m.restore(); }; dot(localPose, "#fff4dc", true); rivals.forEach((rival) => dot(rival.pose, rival.color || "#ef6a8f", false));
    }
    function preview(style) { const pose = { x: 360, y: 225, angle: -0.3 }; const view = multiply(perspective(Math.PI / 4, canvas.width / canvas.height, 1, 1000), lookAt([0, 25, 70], [0, 5, 0])); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0.99, 0.85, 0.78, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, position); gl.enableVertexAttribArray(aPosition); gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices); drawBox(model(0, -3, 0, 0, 35, 2, 25), "#d7a170", view); drawKart(pose, style, view, true); }
    return { available: true, render, updateMinimap, preview, styles: carStyles };
  }
  return { create, styles: carStyles };
})();
