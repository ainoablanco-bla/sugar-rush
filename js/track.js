"use strict";
(function (root) {
  const catalog = typeof module !== "undefined" && module.exports ? require("./catalog.js") : root.TinyRacersCatalog;
  // Three deliberately different closed routes. The bottom straight holds the grid.
  const layouts = {
    galetes: [[440,650],[690,650],[865,560],[870,380],[760,315],[860,195],[755,100],[520,100],[420,210],[245,100],[115,180],[120,400],[230,535],[230,650]],
    xocolata: [[440,650],[730,650],[865,540],[865,180],[735,100],[605,100],[600,265],[485,335],[380,245],[380,100],[170,100],[105,220],[180,345],[110,490],[235,650]],
    llaminadures: [[440,650],[740,650],[870,540],[800,430],[870,310],[810,150],[665,100],[550,200],[425,100],[250,115],[115,245],[200,355],[110,490],[245,650]],
  };
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const wrap = (n, length) => ((n % length) + length) % length;
  function projection(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const x = a.x + dx * t, y = a.y + dy * t;
    return { x, y, t, distance: Math.hypot(p.x - x, p.y - y) };
  }
  function createTrack(environment = "galetes", seed = 1, attempt = 0) {
    if (typeof environment === "number") environment = catalog.environments[environment % 3].id;
    if (!layouts[environment]) throw new RangeError("Aquest ambient no existeix.");
    seed = (Number(seed) >>> 0) || 1;
    let state = seed;
    const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
    const variation = 16 / (2 ** attempt);
    const controls = layouts[environment].map(([x,y], i) => ({ x: x + (i > 1 && i < layouts[environment].length - 1 ? (random() - .5) * variation : 0), y: y + (i > 1 && i < layouts[environment].length - 1 ? (random() - .5) * variation : 0) }));
    // Periodic Catmull-Rom spline: continuous tangents, no gaps between road pieces.
    const points = [];
    for (let i = 0; i < controls.length; i++) {
      const [a,b,c,d] = [-1,0,1,2].map((j) => controls[wrap(i+j, controls.length)]);
      const steps = Math.ceil(Math.hypot(c.x-b.x,c.y-b.y)/9);
      for (let j = 0; j < steps; j++) {
        const t = j/steps, t2=t*t, t3=t2*t;
        const axis = (key) => .5*((2*b[key])+(-a[key]+c[key])*t+(2*a[key]-5*b[key]+4*c[key]-d[key])*t2+(-a[key]+3*b[key]-3*c[key]+d[key])*t3);
        points.push({x:axis("x"), y:axis("y")});
      }
    }
    let length = 0;
    const segments = points.map((a,i) => { const b=points[(i+1)%points.length]; const size=Math.hypot(b.x-a.x,b.y-a.y); const s={a,b,length:size,distance:length}; length+=size; return s; });
    const halfWidth=49, kartRadius=10;
    function pointAt(distance, offset=0) {
      distance=wrap(distance,length);
      const s=segments.find((v)=>distance<=v.distance+v.length) || segments[0];
      const t=(distance-s.distance)/s.length, angle=Math.atan2(s.b.y-s.a.y,s.b.x-s.a.x);
      return {x:s.a.x+(s.b.x-s.a.x)*t-Math.sin(angle)*offset, y:s.a.y+(s.b.y-s.a.y)*t+Math.cos(angle)*offset, angle, halfWidth, distance};
    }
    function nearest(p) {
      let best={distance:Infinity};
      for (const s of segments) { const hit=projection(p,s.a,s.b); if(hit.distance<best.distance) best={...hit,along:s.distance+hit.t*s.length,angle:Math.atan2(s.b.y-s.a.y,s.b.x-s.a.x)}; }
      return best;
    }
    const obstacles=Array.from({length:8},(_,i)=>{
      const distance=length*(.115+i*.105);
      const offset=(i%2 ? -1:1)*(18+random()*5), p=pointAt(distance,offset);
      return {type:i%3===0?"xocolata":i%3===1?"caramel":"galeta",radius:i%3===0?19:12,distance,offset,x:p.x,y:p.y};
    });
    function solidBetween(from,to,radius=kartRadius) {
      return obstacles.find((o)=>{
        if(o.type==="xocolata") return false;
        const distance=Math.hypot(from.x-o.x,from.y-o.y), away=(from.x-o.x)*(to.x-from.x)+(from.y-o.y)*(to.y-from.y)>0;
        if(distance<=o.radius+radius+.1 && away) return false;
        return projection(o,from,to).distance<o.radius+radius;
      });
    }
    const grid=Array.from({length:4},(_,i)=>({...pointAt(-34-Math.floor(i/2)*44,i%2 ? 18:-18),speed:0}));
    // Ordered checkpoints begin after the grid; crossing the start first gives no lap.
    const passPoints=Array.from({length:Math.ceil(length/32)-1},(_,i)=>pointAt((i+1)*length/Math.ceil(length/32)));
    const track={id:environment,environment,seed,name:catalog.getEnvironment(environment).name,width:1000,height:760,points,segments,length,roadHalfWidth:halfWidth,pointAt,nearest,obstacles,grid,passPoints,start:grid[0],finish:pointAt(0),
      canPlaceKart:(x,y,radius=kartRadius)=>nearest({x,y}).distance<=halfWidth-radius,
      solidBetween,
      chocolateBetween:(from,to,radius=kartRadius)=>obstacles.some((o)=>o.type==="xocolata" && projection(o,from,to).distance<o.radius+radius)};
    track.validation=validate(track);
    if(!track.validation.valid) {
      if(attempt < 4) return createTrack(environment, seed, attempt + 1);
      throw new Error("No s'ha pogut generar un circuit transitable.");
    }
    return track;
  }
  function validate(track) {
    const reasons=[];
    for(const p of track.grid) if(!track.canPlaceKart(p.x,p.y,10)||track.obstacles.some((o)=>Math.hypot(o.x-p.x,o.y-p.y)<o.radius+24)) reasons.push("parrilla");
    // All solids sit in one lateral lane and are separated along the route.
    // Prove a continuous, kart-width path on the opposite side of each obstacle.
    for(let d=0;d<track.length;d+=4) {
      const near=track.obstacles.find((o)=>Math.abs(o.distance-d)<65);
      const offset=near ? -Math.sign(near.offset)*20 : 0;
      const p=track.pointAt(d,offset);
      if(!track.canPlaceKart(p.x,p.y,10)||track.obstacles.some((o)=>o.type!=="xocolata" && Math.hypot(o.x-p.x,o.y-p.y)<o.radius+11)) reasons.push("pas");
    }
    // Reject intersecting / overlapping remote stretches rather than allowing shortcuts.
    for(let i=0;i<track.points.length;i+=3) for(let j=i+3;j<track.points.length;j+=3) {
      const a=track.segments[i].distance,b=track.segments[j].distance;
      if(Math.min(Math.abs(a-b),track.length-Math.abs(a-b))<170) continue;
      if(Math.hypot(track.points[i].x-track.points[j].x,track.points[i].y-track.points[j].y)<101) reasons.push("encreuament");
    }
    return {valid:reasons.length===0,reasons:[...new Set(reasons)]};
  }
  const api={createTrack,createRandomTrack:(seed,environment="galetes")=>createTrack(environment,seed),validate,totalTracks:3,projection,wrap};
  if(typeof module!=="undefined"&&module.exports) module.exports=api;
  root.TinyRacersTrack=api;
})(typeof window!=="undefined"?window:globalThis);
