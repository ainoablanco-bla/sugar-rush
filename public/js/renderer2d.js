"use strict";
window.TinyRacersRenderer2D = (() => {
  const C = window.TinyRacersCatalog;
  function route(ctx, track) {
    ctx.beginPath();
    track.points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath();
  }
  function roundRect(ctx, x, y, w, h, radius, fill, stroke) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, radius);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
  }
  function circle(ctx, x, y, radius, fill, stroke) {
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
  }
  function obstacle(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y);
    if (o.type === "xocolata") {
      ctx.fillStyle = "#57342c"; ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const a = i / 24 * Math.PI * 2, r = o.radius * (1 + Math.sin(a * 3) * .1);
        i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(r, 0);
      }
      ctx.fill(); ctx.strokeStyle = "#bd8d65"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(-4, -5, 7, 3, -.3, Math.PI, Math.PI * 1.8); ctx.stroke();
    } else if (o.type === "galeta") {
      circle(ctx, 0, 0, o.radius, "#dbab70", "#83553c");
      for (const [x, y] of [[-5,-4],[4,-5],[1,5]]) roundRect(ctx,x,y,4,3,1,"#684134");
    } else {
      ctx.fillStyle = "#fff1d2";
      for (const side of [-1,1]) {
        ctx.beginPath(); ctx.moveTo(side * 7,-5); ctx.lineTo(side * 18,-8);
        ctx.lineTo(side * 16,0); ctx.lineTo(side * 18,8); ctx.lineTo(side * 7,5); ctx.fill();
      }
      circle(ctx,0,0,o.radius,"#ed6f9f","#a23d6c");
      ctx.strokeStyle="#fff1d2"; ctx.lineWidth=4; ctx.beginPath();ctx.moveTo(-5,-9);ctx.lineTo(5,9);ctx.stroke();
    }
    ctx.restore();
  }
  function kart(ctx, runner, local = false) {
    const p = runner.pose, car = C.getCar(runner.carId), character = C.getCharacter(runner.characterId);
    ctx.save(); ctx.translate(p.x,p.y);ctx.rotate(p.angle);
    if (local) {roundRect(ctx,-21,-15,43,30,10,"#fff8e4","#453648");}
    ctx.fillStyle="#30293d44";ctx.beginPath();ctx.ellipse(1,3,20,12,0,0,Math.PI*2);ctx.fill();
    for(const x of [-11,8])for(const y of [-12,7])roundRect(ctx,x,y,7,5,2,"#342f40");
    if(car.id==="galeta"){
      roundRect(ctx,-17,-9,34,18,4,car.color,car.accent);
      roundRect(ctx,6,-8,9,16,2,car.accent);
      for(const [x,y]of [[-12,-6],[-7,5],[0,-5]])circle(ctx,x,y,1.7,car.accent);
    }else if(car.id==="gominola"){
      ctx.fillStyle=car.color;ctx.beginPath();ctx.ellipse(0,0,18,11,0,0,Math.PI*2);ctx.fill();
      roundRect(ctx,-17,-13,4,26,2,car.accent);
      ctx.strokeStyle="#ffd5ed";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(5,-3,8,5,-.4,Math.PI,Math.PI*1.8);ctx.stroke();
    }else if(car.id==="cupcake"){
      circle(ctx,0,0,14,car.color,car.accent);
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2;circle(ctx,Math.cos(a)*10,Math.sin(a)*10,4,car.accent);}
      circle(ctx,8,-2,3,"#e95070");
    }else{
      for(const y of [-6,6]){
        ctx.lineWidth=6;ctx.strokeStyle=car.color;ctx.lineCap="round";
        ctx.beginPath();ctx.moveTo(-17,y);ctx.lineTo(12,y);ctx.quadraticCurveTo(20,y,17,y-5);ctx.stroke();
        ctx.strokeStyle=car.accent;ctx.lineWidth=3;
        for(let x=-15;x<15;x+=7){ctx.beginPath();ctx.moveTo(x-1,y-2);ctx.lineTo(x+2,y+2);ctx.stroke();}
      }
      roundRect(ctx,-13,-5,9,10,2,car.accent);
    }
    // Top view: the seated pilot and headgear are independent from the chassis.
    circle(ctx,-4,0,6,character.color,character.accent);
    if(character.shape==="cream"){
      for(let i=0;i<5;i++){const a=i/5*Math.PI*2;circle(ctx,-4+Math.cos(a)*4,Math.sin(a)*4,3,"#fff7dd");}
      circle(ctx,-6,-2,2,character.accent);
    }else if(character.shape==="chocolate"){
      roundRect(ctx,-10,-6,12,12,3,character.accent,character.color);
      roundRect(ctx,-8,-4,7,8,1,character.color);
    }else if(character.shape==="jelly"){
      ctx.strokeStyle=character.accent;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(0,5);ctx.stroke();
    }else{
      ctx.strokeStyle=character.accent;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-8,-4);ctx.lineTo(-1,4);ctx.stroke();
    }
    for(const y of [-2,2])circle(ctx,1,y,.9,"#302a3d");
    ctx.restore();
  }
  function background(track) {
    const canvas=document.createElement("canvas");canvas.width=track.width;canvas.height=track.height;
    const ctx=canvas.getContext("2d"),env=C.getEnvironment(track.environment);
    ctx.fillStyle=env.ground;ctx.fillRect(0,0,canvas.width,canvas.height);
    if(track.environment==="port"){
      for(let y=65;y<track.height;y+=105)for(let x=70;x<track.width;x+=120){
        if(track.nearest({x,y}).distance<track.roadHalfWidth+25)continue;
        ctx.strokeStyle="#d1f4ec";ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,13,.1,Math.PI-.1);ctx.stroke();
        circle(ctx,x+24,y+17,3,"#dbf7eb");circle(ctx,x-18,y-12,2,"#dcf7ed");
      }
    }
    for(let d=0,index=0;d<track.length;d+=78,index++){
      const p=track.pointAt(d,(index%2?1:-1)*(track.roadHalfWidth+38));
      if(track.nearest(p).distance<track.roadHalfWidth+17)continue;
      ctx.save();ctx.translate(p.x,p.y);
      if(track.environment==="galetes"){
        circle(ctx,0,0,17,"#d4a165","#94633e");
        for(const [x,y]of [[-6,-6],[5,-4],[-1,6]])roundRect(ctx,x,y,5,4,1,"#77503b");
      }else if(track.environment==="xocolata"){
        roundRect(ctx,-17,-13,34,26,3,"#633b35","#e0b58a");
        ctx.strokeStyle="#ab7858";ctx.lineWidth=2;
        for(let x=-7;x<17;x+=11){ctx.beginPath();ctx.moveTo(x,-11);ctx.lineTo(x,11);ctx.stroke();}
        ctx.beginPath();ctx.moveTo(-15,0);ctx.lineTo(15,0);ctx.stroke();
      }else if(track.environment==="port"){
        // Docks and candy crates remain entirely outside the driveable road.
        roundRect(ctx,-27,-12,54,24,2,"#ab7b54","#70523b");
        ctx.strokeStyle="#dfbb83";ctx.lineWidth=2;
        for(let x=-20;x<=20;x+=10){ctx.beginPath();ctx.moveTo(x,-10);ctx.lineTo(x,10);ctx.stroke();}
        roundRect(ctx,-10,-10,20,20,2,index%2?"#e895ae":"#f6d173","#755044");
        ctx.strokeStyle="#fff0c7";ctx.beginPath();ctx.moveTo(-8,-8);ctx.lineTo(8,8);ctx.moveTo(8,-8);ctx.lineTo(-8,8);ctx.stroke();
        circle(ctx,-25,0,3,"#674d41");circle(ctx,25,0,3,"#674d41");
      }else if(track.environment==="bosc"){
        ctx.fillStyle="#fff6ea99";ctx.beginPath();ctx.ellipse(0,8,31,20,.3,0,Math.PI*2);ctx.fill();
        roundRect(ctx,-3,-3,6,34,2,"#c29b82");
        if(index%3){
          for(const [x,y,r]of [[-11,-9,15],[11,-9,15],[0,-23,18],[0,0,17]])circle(ctx,x,y,r,index%2?"#edb0cf":"#bca9df");
          ctx.strokeStyle="#fff1ed";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-20,9,Math.PI,Math.PI*1.8);ctx.stroke();
        }else{circle(ctx,0,-13,17,"#e9cd87","#fff5dc");ctx.strokeStyle="#dc8cb7";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-13,10,0,Math.PI*1.7);ctx.stroke();}
      }else{
        roundRect(ctx,-2,-1,4,24,1,"#fff1d2");
        circle(ctx,0,-3,17,index%3?"#ef88b5":"#8c80d4","#fff0d6");
        ctx.strokeStyle="#fff0d6";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-3,8,0,Math.PI*1.6);ctx.stroke();
      }
      ctx.restore();
    }
    ctx.lineJoin="round";ctx.lineCap="round";
    route(ctx,track);ctx.lineWidth=track.roadHalfWidth*2+9;ctx.strokeStyle="#eb86a7";ctx.stroke();
    ctx.setLineDash([14,14]);route(ctx,track);ctx.strokeStyle=env.edge;ctx.stroke();ctx.setLineDash([]);
    route(ctx,track);ctx.strokeStyle=env.road;ctx.lineWidth=track.roadHalfWidth*2;ctx.stroke();
    route(ctx,track);ctx.strokeStyle=env.edge;ctx.lineWidth=1.6;ctx.setLineDash([10,16]);ctx.stroke();ctx.setLineDash([]);
    ctx.save();ctx.translate(track.finish.x,track.finish.y);ctx.rotate(track.finish.angle);
    for(let y=-track.roadHalfWidth;y<track.roadHalfWidth;y+=8)for(let x=-6;x<6;x+=6){ctx.fillStyle=((y/8+x/6)&1)?"#fff6df":"#49384b";ctx.fillRect(x,y,6,8);}
    ctx.restore();
    for(const o of track.obstacles)obstacle(ctx,o);
    return canvas;
  }
  function create(canvas) {
    const ctx=canvas.getContext("2d");
    if(!ctx)throw new Error("Aquest navegador no pot dibuixar amb Canvas 2D.");
    let cachedTrack=null,landscape=null,camera=null,lookAhead={x:0,y:0};
    function render(track,runners,localId,dt=.016) {
      const me=runners.find((r)=>r.id===localId)||runners[0];if(!me)return;
      if(cachedTrack!==track){landscape=background(track);cachedTrack=track;camera=null;}
      const p=me.pose,look=1-Math.exp(-dt*8),distance=35+Math.min(35,Math.abs(p.speed)*.12);
      lookAhead.x+=(Math.cos(p.angle)*distance-lookAhead.x)*look;lookAhead.y+=(Math.sin(p.angle)*distance-lookAhead.y)*look;
      const target={x:p.x+lookAhead.x,y:p.y+lookAhead.y};
      const amount=1-Math.exp(-dt*7);
      if(!camera)camera={...target};
      else {camera.x+=(target.x-camera.x)*amount;camera.y+=(target.y-camera.y)*amount;}
      const zoom=Math.min(canvas.width/570,canvas.height/360);
      ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=C.getEnvironment(track.environment).ground;ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.save();ctx.translate(canvas.width/2,canvas.height/2);ctx.scale(zoom,zoom);ctx.translate(-camera.x,-camera.y);
      ctx.drawImage(landscape,0,0);
      for(const runner of runners)kart(ctx,runner,runner.id===localId);
      ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 9px system-ui";
      for(const runner of runners){const {x,y}=runner.pose;circle(ctx,x-24,y-18,7,runner.color,"#fff6df");ctx.fillStyle="#fff";ctx.fillText(String(runner.number),x-24,y-18);}
      ctx.restore();
    }
    function preview(characterId,carId,time=0) {
      ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#f5e1d7";ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.save();ctx.translate(canvas.width/2,canvas.height/2);ctx.scale(6,6);
      circle(ctx,0,0,29,"#fff0d6","#d9b795");
      kart(ctx,{pose:{x:0,y:0,angle:-.35+Math.sin(time)*.1},characterId,carId});ctx.restore();
    }
    return {render,preview,reset(){camera=null;lookAhead={x:0,y:0};}};
  }

  const mapCache=new WeakMap();
  function map(canvas,track,runners=[],localId=null){
    const ctx=canvas.getContext("2d");if(!ctx)return;
    const scale=Math.min((canvas.width-30)/track.width,(canvas.height-32)/track.height);
    const ox=(canvas.width-track.width*scale)/2,oy=(canvas.height-track.height*scale)/2;
    let cached=mapCache.get(canvas);
    if(!cached||cached.track!==track||cached.width!==canvas.width||cached.height!==canvas.height){
      const layer=document.createElement("canvas");layer.width=canvas.width;layer.height=canvas.height;const background=layer.getContext("2d");
      background.fillStyle="#302e43";background.fillRect(0,0,canvas.width,canvas.height);
      background.save();background.translate(ox,oy);background.scale(scale,scale);background.lineJoin="round";background.lineCap="round";
      route(background,track);background.strokeStyle="#fff0d6";background.lineWidth=track.roadHalfWidth*2+10;background.stroke();
      route(background,track);background.strokeStyle=C.getEnvironment(track.environment).road;background.lineWidth=track.roadHalfWidth*2;background.stroke();
      background.save();background.translate(track.finish.x,track.finish.y);background.rotate(track.finish.angle);background.fillStyle="#fff";background.fillRect(-6,-track.roadHalfWidth,12,track.roadHalfWidth*2);background.restore();background.restore();
      background.font="bold 12px system-ui";background.textAlign="center";background.textBaseline="middle";background.fillStyle="#fff3d4";background.fillText("META",ox+track.finish.x*scale,oy+track.finish.y*scale+17);
      cached={track,width:canvas.width,height:canvas.height,layer};mapCache.set(canvas,cached);
    }
    ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(cached.layer,0,0);
    ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";
    const markers=runners.map((r)=>({runner:r,x:ox+r.pose.x*scale,y:oy+r.pose.y*scale}));
    for(const marker of markers){
      const {runner:r,x:actualX,y:actualY}=marker;
      const close=markers.filter((m)=>Math.hypot(m.x-actualX,m.y-actualY)<21);
      let x=actualX,y=actualY;
      if(close.length>1){
        const cx=close.reduce((sum,m)=>sum+m.x,0)/close.length,cy=close.reduce((sum,m)=>sum+m.y,0)/close.length;
        let dx=actualX-cx,dy=actualY-cy;
        if(Math.hypot(dx,dy)<1){dx=Math.cos(r.number*Math.PI/2);dy=Math.sin(r.number*Math.PI/2);}
        const length=Math.hypot(dx,dy);x+=dx/length*16;y+=dy/length*16;
        // The small dot stays at the true position; only the number is displaced.
        ctx.strokeStyle=r.color;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(actualX,actualY);ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle=r.color;ctx.beginPath();ctx.arc(actualX,actualY,3,0,Math.PI*2);ctx.fill();
      }
      ctx.beginPath();ctx.arc(x,y,r.id===localId?9:7,0,Math.PI*2);ctx.fillStyle=r.color;ctx.fill();ctx.lineWidth=r.id===localId?3:1.5;ctx.strokeStyle=r.id===localId?"#ffffff":"#201c2b";ctx.stroke();ctx.fillStyle="#fff";ctx.fillText(String(r.number),x,y+.5);
      if(r.id===localId){ctx.save();ctx.translate(x,y);ctx.rotate(r.pose.angle);ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(10,-4);ctx.lineTo(10,4);ctx.closePath();ctx.fillStyle="#fff";ctx.fill();ctx.restore();}
    }
  }
  return {create,map};
})();
