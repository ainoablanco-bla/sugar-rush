"use strict";
(function (root) {
  const catalog = typeof module !== "undefined" && module.exports ? require("./catalog.js") : root.TinyRacersCatalog;
  // Distinct silhouettes: triangle, loading-bay notch, clover, harbour hairpins,
  // and a winding forest S. The first/last controls keep the start straight.
  const layouts = {
    galetes: [[650,1050],[1100,1050],[1430,840],[1320,540],[1080,180],[810,110],[520,360],[250,580],[160,860],[360,1050]],
    xocolata: [[650,1080],[1150,1080],[1450,850],[1450,250],[1200,110],[990,110],[970,420],[790,570],[600,420],[590,110],[300,110],[140,350],[240,630],[140,850],[390,1080]],
    llaminadures: [[650,1100],[1050,1100],[1430,940],[1460,680],[1200,530],[1440,300],[1160,100],[890,300],[610,100],[260,210],[160,470],[400,650],[170,890],[390,1100]],
    port: [[650,1000],[1130,1000],[1430,940],[1540,740],[1400,540],[1170,530],[1020,280],[810,500],[600,260],[400,450],[220,450],[100,650],[170,900],[360,1000]],
    bosc: [[650,1420],[1050,1420],[1400,1050],[1300,750],[1000,650],[900,350],[900,100],[450,100],[200,350],[350,600],[650,800],[580,980],[150,1120],[150,1420],[350,1420]],
  };
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const wrap = (n, length) => ((n % length) + length) % length;
  function projection(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const x = a.x + dx * t, y = a.y + dy * t;
    return { x, y, t, distance: Math.hypot(p.x - x, p.y - y) };
  }
  function segmentDistance(a,b,c,d){
    const side=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
    if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0)return 0;
    return Math.min(projection(a,c,d).distance,projection(b,c,d).distance,projection(c,a,b).distance,projection(d,a,b).distance);
  }
  function createTrack(environment = "galetes", seed = 1, attempt = 0) {
    if (typeof environment === "number") environment = catalog.environments[environment % catalog.environments.length].id;
    if (!layouts[environment]) throw new RangeError("Aquest ambient no existeix.");
    seed = (Number(seed) >>> 0) || 1;
    let state = seed;
    const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
    const variation = 24 / (2 ** attempt);
    const controls = layouts[environment].map(([x,y], i) => ({ x: x + (i > 1 && i < layouts[environment].length - 1 ? (random() - .5) * variation : 0), y: y + (i > 1 && i < layouts[environment].length - 1 ? (random() - .5) * variation : 0) }));
    // Periodic cubic B-spline rounds the enlarged road's corners without cusps.
    const points = [];
    for (let i = 0; i < controls.length; i++) {
      const [a,b,c,d] = [-1,0,1,2].map((j) => controls[wrap(i+j, controls.length)]);
      const steps = Math.ceil(Math.hypot(c.x-b.x,c.y-b.y)/9);
      for (let j = 0; j < steps; j++) {
        const t = j/steps, t2=t*t, t3=t2*t;
        const axis = (key) => ((1-t)**3*a[key]+(3*t3-6*t2+4)*b[key]+(-3*t3+3*t2+3*t+1)*c[key]+t3*d[key])/6;
        points.push({x:axis("x"), y:axis("y")});
      }
    }
    let length = 0;
    const segments = points.map((a,i) => { const b=points[(i+1)%points.length]; const size=Math.hypot(b.x-a.x,b.y-a.y); const s={a,b,length:size,distance:length}; length+=size; return s; });
    const halfWidth=64, kartRadius=10;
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
      const offset=(i%2 ? -1:1)*(halfWidth*.38+random()*5), p=pointAt(distance,offset);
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
    const grid=Array.from({length:4},(_,i)=>({...pointAt(-34-Math.floor(i/2)*44,i%2 ? 24:-24),speed:0}));
    // Ordered checkpoints begin after the grid; crossing the start first gives no lap.
    const passPoints=Array.from({length:Math.ceil(length/32)-1},(_,i)=>pointAt((i+1)*length/Math.ceil(length/32)));
    const track={id:environment,environment,seed,name:catalog.getEnvironment(environment).name,width:1700,height:environment==="bosc"?1600:1280,points,segments,length,roadHalfWidth:halfWidth,pointAt,nearest,obstacles,grid,passPoints,start:grid[0],finish:pointAt(0),
      canPlaceKart:(x,y,radius=kartRadius)=>nearest({x,y}).distance<=halfWidth-radius,
      // A slow 32-unit shoulder permits recovery; only the road validates progress.
      canDriveKart:(x,y,radius=kartRadius)=>nearest({x,y}).distance<=halfWidth+32-radius,
      solidBetween,
      chocolateBetween:(from,to,radius=kartRadius)=>obstacles.some((o)=>o.type==="xocolata" && projection(o,from,to).distance<o.radius+radius)};
    track.validation=validate(track);
    if(!track.validation.valid) {
      if(attempt < 4) return createTrack(environment, seed, attempt + 1);
      throw new Error("No s'ha pogut generar un circuit transitable.",{cause:track.validation});
    }
    return track;
  }
  function validate(track) {
    const reasons=[];let minRadius=Infinity,minSeparation=Infinity;
    for(const p of track.grid) if(!track.canPlaceKart(p.x,p.y,10)||track.obstacles.some((o)=>Math.hypot(o.x-p.x,o.y-p.y)<o.radius+24)) reasons.push("parrilla");
    // All solids sit in one lateral lane and are separated along the route.
    // Prove a continuous, kart-width path on the opposite side of each obstacle.
    for(let d=0;d<track.length;d+=4) {
      const near=track.obstacles.find((o)=>Math.abs(o.distance-d)<80);
      const offset=near ? -Math.sign(near.offset)*track.roadHalfWidth*.4 : 0;
      const p=track.pointAt(d,offset);
      if(!track.canPlaceKart(p.x,p.y,10)||track.obstacles.some((o)=>o.type!=="xocolata" && Math.hypot(o.x-p.x,o.y-p.y)<o.radius+11)) reasons.push("pas");
    }
    // Reject intersecting / overlapping remote stretches rather than allowing shortcuts.
    // The inside edge must also remain regular in bends, without folding over.
    for(let i=0;i<track.points.length;i+=2){
      const a=track.points[(i-3+track.points.length)%track.points.length],b=track.points[i],c=track.points[(i+3)%track.points.length];
      const area=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x));
      if(area>1e-8){const radius=Math.hypot(b.x-a.x,b.y-a.y)*Math.hypot(c.x-b.x,c.y-b.y)*Math.hypot(c.x-a.x,c.y-a.y)/(2*area);minRadius=Math.min(minRadius,radius);if(radius<track.roadHalfWidth+8)reasons.push("corba");}
    }
    for(let i=0;i<track.points.length;i+=3) for(let j=i+3;j<track.points.length;j+=3) {
      const a=track.segments[i].distance,b=track.segments[j].distance;
      if(Math.min(Math.abs(a-b),track.length-Math.abs(a-b))<Math.PI*track.roadHalfWidth+30) continue;
      const separation=segmentDistance(track.points[i],track.points[(i+3)%track.points.length],track.points[j],track.points[(j+3)%track.points.length]);minSeparation=Math.min(minSeparation,separation);
      if(separation<track.roadHalfWidth*2+20) reasons.push("encreuament");
    }
    return {valid:reasons.length===0,reasons:[...new Set(reasons)],minRadius,minSeparation};
  }
  const api={createTrack,createRandomTrack:(seed,environment="galetes")=>createTrack(environment,seed),validate,totalTracks:catalog.environments.length,projection,wrap};
  if(typeof module!=="undefined"&&module.exports) module.exports=api;
  root.TinyRacersTrack=api;
})(typeof window!=="undefined"?window:globalThis);
