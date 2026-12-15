"use strict";
// Test-only cadence control. It exercises RAF callbacks at fixed logical rates
// while keeping their elapsed time tied to the real clock, including at 120 Hz.
function probeScript(fps){return `(()=>{
  const nativeRAF=requestAnimationFrame.bind(window),step=1000/${fps};let callbacks=new Map(),id=0,previous=null,clock=0,accumulator=0;
  window.requestAnimationFrame=fn=>{callbacks.set(++id,fn);return id;};window.cancelAnimationFrame=id=>callbacks.delete(id);
  function frame(now){
    if(previous===null){previous=now;clock=now;}
    accumulator+=Math.min(100,now-previous);previous=now;
    while(accumulator+1e-6>=step){clock+=step;accumulator-=step;const batch=[...callbacks.values()];callbacks.clear();for(const fn of batch)fn(clock);}
    nativeRAF(frame);
  }nativeRAF(frame);
  window.__smooth={frames:[],active:false,trackBuilds:0};
  let renderer,tracks;
  Object.defineProperty(window,'TinyRacersTrack',{configurable:true,get:()=>tracks,set:api=>{
    tracks=api;const original=api.createTrack;api.createTrack=(...args)=>{window.__smooth.trackBuilds++;return original(...args);};
  }});
  Object.defineProperty(window,'TinyRacersRenderer2D',{configurable:true,get:()=>renderer,set:api=>{
    renderer=api;const create=api.create;api.create=canvas=>{
      const engine=create(canvas);if(canvas.id!=='game')return engine;
      const ctx=canvas.getContext('2d'),translate=ctx.translate.bind(ctx),render=engine.render;let translations=0,camera;
      ctx.translate=(x,y)=>{if(translations++===1)camera={x:-x,y:-y};return translate(x,y);};
      engine.render=(track,runners,localId,dt)=>{
        translations=0;const start=performance.now();render(track,runners,localId,dt);
        if(window.__smooth.active){const me=runners.find(r=>r.id===localId);window.__smooth.frames.push({time:clock/1000,dt,pose:{...me.pose},camera:{...camera},blocked:me.blocked||false,recoveries:me.recoveries||0,bonus:me.speedAssist?{...me.speedAssist}:null,runners:runners.map(r=>({id:r.id,pose:{...r.pose}})),drawMs:performance.now()-start});}
      };return engine;
    };
  }});
})()`;}
function metrics(frames){
  const rows=[];let duplicates=0,maxMove=0,maxCameraSpeed=0;
  for(let i=1;i<frames.length;i++){
    const a=frames[i-1],b=frames[i],dt=b.time-a.time,distance=Math.hypot(b.pose.x-a.pose.x,b.pose.y-a.pose.y);
    if(dt<=0)continue;maxMove=Math.max(maxMove,distance);
    if(a.camera&&b.camera)maxCameraSpeed=Math.max(maxCameraSpeed,Math.hypot(b.camera.x-a.camera.x,b.camera.y-a.camera.y)/dt);
    if(b.pose.speed>100&&!b.blocked){if(distance<1e-8)duplicates++;rows.push(distance/dt);}
  }
  const mean=rows.reduce((s,n)=>s+n,0)/(rows.length||1),deviation=Math.sqrt(rows.reduce((s,n)=>s+(n-mean)**2,0)/(rows.length||1));
  return {frames:frames.length,movingFrames:rows.length,duplicates,duplicateRate:duplicates/(rows.length||1),relativeDeviation:deviation/(mean||1),maxMove,maxCameraSpeed,peakSpeed:Math.max(0,...frames.map(f=>f.pose.speed)),blocked:frames.filter(f=>f.blocked).length,recoveries:Math.max(0,...frames.map(f=>f.recoveries)),maxDrawMs:Math.max(0,...frames.map(f=>f.drawMs))};
}
module.exports={probeScript,metrics};
