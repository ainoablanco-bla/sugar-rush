"use strict";
(function(root){
  const node=typeof module!=="undefined"&&module.exports;
  const rules=node?require("./race.js"):root.TinyRacersRace;
  const catalog=node?require("./catalog.js"):root.TinyRacersCatalog;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  const settings=Object.freeze({radius:10,maxSpeed:174,reverseSpeed:48,acceleration:115,braking:240,steering:2.75,chocolateSpeed:57.6,fixedStep:.025});
  function createRunner(track,{id="J1",number=1,name="Pilot",characterId="nora",carId="galeta",bot=false}={}) {
    const pose={...track.grid[number-1],speed:0};
    return {id,number,name,characterId,carId,bot,color:catalog.colors[number-1],pose,race:rules.create(track),input:{throttle:0,steer:0},safe:{...pose},stuck:0,recoveries:0,blocked:false,connected:true};
  }
  function move(track,runner,input,dt,elapsed) {
    if(runner.race.finished||!runner.connected) return;
    dt=clamp(dt,0,settings.fixedStep);
    const p=runner.pose,throttle=clamp(Number(input.throttle)||0,-1,1),steer=clamp(Number(input.steer)||0,-1,1);
    if(throttle>0) p.speed+=settings.acceleration*throttle*dt;
    else if(throttle<0) p.speed-=(p.speed>0?settings.braking:settings.acceleration)*-throttle*dt;
    else p.speed=Math.sign(p.speed)*Math.max(0,Math.abs(p.speed)-65*dt);
    const chocolate=track.chocolateBetween(p,p);
    p.speed=clamp(p.speed,-settings.reverseSpeed,chocolate?settings.chocolateSpeed:settings.maxSpeed);
    // Turning at contact makes it possible to steer away, for humans and bots alike.
    p.angle+=steer*settings.steering*Math.min(1,Math.max(Math.abs(p.speed),runner.blocked?35:0)/45)*(Math.sign(p.speed)||1)*dt;
    const from={x:p.x,y:p.y},to={x:p.x+Math.cos(p.angle)*p.speed*dt,y:p.y+Math.sin(p.angle)*p.speed*dt};
    if(p.speed>settings.chocolateSpeed&&track.chocolateBetween(from,to,settings.radius)){
      p.speed=settings.chocolateSpeed;
      to.x=p.x+Math.cos(p.angle)*p.speed*dt;to.y=p.y+Math.sin(p.angle)*p.speed*dt;
    }
    const collision=track.solidBetween(from,to,settings.radius);
    runner.blocked=Boolean(collision)||!track.canPlaceKart(to.x,to.y,settings.radius);
    if(runner.blocked) p.speed=0;
    else {p.x=to.x;p.y=to.y;runner.race.update(from,p,elapsed,dt);}
    if(runner.race.finished){p.speed=0;runner.input={throttle:0,steer:0};return;}
    if(Math.hypot(p.x-from.x,p.y-from.y)<.05&&throttle>0)runner.stuck+=dt;else runner.stuck=0;
    if(!runner.blocked&&Math.abs(p.speed)>12&&!track.solidBetween(p,p,settings.radius+4))runner.safe={...p};
    // Recovery never changes validated laps or checkpoint progress.
    if(runner.stuck>2.5) {Object.assign(p,runner.safe,{speed:0});runner.stuck=0;runner.recoveries++;}
  }
  function botInput(track,runner,dt=settings.fixedStep) {
    const p=runner.pose,near=track.nearest(p),look=clamp(Math.abs(p.speed)*.4+24,36,88);
    // Smooth lateral avoidance using the same road/obstacle geometry as collision.
    const laneScale=track.roadHalfWidth/49;
    let offset=(runner.number-2.5)*3*laneScale;
    const avoidance=clamp(Math.abs(p.speed)*.75+60,145,190);
    for(const obstacle of track.obstacles) {
      const ahead=(obstacle.distance-near.along+track.length)%track.length;
      if(ahead<avoidance || ahead>track.length-32) {
        const signed=ahead>track.length-32 ? ahead-track.length:ahead;
        const weight=clamp((avoidance-signed)/(avoidance-60),0,1);
        offset=-Math.sign(obstacle.offset)*25*laneScale*weight;
        break;
      }
    }
    const target=track.pointAt(near.along+look,offset);
    const desired=Math.atan2(target.y-p.y,target.x-p.x),error=angleDiff(desired,p.angle);
    const ahead=track.pointAt(near.along+Math.max(110,Math.abs(p.speed)*.85)),curvature=Math.abs(angleDiff(ahead.angle,near.angle));
    const wanted=clamp(153.6-curvature*102,57.6,153.6)-(runner.number-2)*3.6;
    let throttle=p.speed>wanted+4 ? -.5:1;
    if(Math.abs(error)>1&&p.speed>54)throttle=-.7;
    // A bot that touches a wall backs away instead of teleporting to a new waypoint.
    if(runner.blocked||runner.escape>0) {runner.escape=Math.max(0,(runner.escape||.6)-dt);return {throttle:-1,steer:-clamp(error*1.6,-1,1)};}
    return {throttle,steer:clamp(error*1.9,-1,1)};
  }
  function step(track,runners,dt,elapsed) {
    for(const runner of runners)move(track,runner,runner.bot?botInput(track,runner,dt):runner.input,dt,elapsed);
    rules.registerFinishes(runners);
  }
  function createSimulation(track,runners) {
    let remaining=0,ticks=0;
    return {advance(dt){
      // Retain fractional time: rendering and server scheduling use identical steps.
      if(!Number.isFinite(dt)||dt<0)return ticks*settings.fixedStep;
      remaining+=dt;
      while(remaining+1e-10>=settings.fixedStep){
        ticks++;step(track,runners,settings.fixedStep,ticks*settings.fixedStep);
        remaining=Math.max(0,remaining-settings.fixedStep);
      }
      return ticks*settings.fixedStep;
    }};
  }
  function serialize(runner) {
    return {id:runner.id,number:runner.number,name:runner.name,characterId:runner.characterId,carId:runner.carId,color:runner.color,bot:runner.bot,connected:runner.connected,pose:{...runner.pose},race:{laps:runner.race.laps,nextPass:runner.race.nextPass,finished:runner.race.finished,finishTime:runner.race.finishTime,finishPosition:runner.race.finishPosition}};
  }
  const api={settings,createRunner,move,botInput,step,createSimulation,serialize,angleDiff};
  if(node)module.exports=api;
  root.TinyRacersPhysics=api;
})(typeof window!=="undefined"?window:globalThis);
