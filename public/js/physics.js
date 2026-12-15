"use strict";
(function(root){
  const node=typeof module!=="undefined"&&module.exports;
  const rules=node?require("./race.js"):root.TinyRacersRace;
  const catalog=node?require("./catalog.js"):root.TinyRacersCatalog;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  const settings=Object.freeze({radius:10,maxSpeed:261,reverseSpeed:48,acceleration:120,braking:420,steering:3.9,chocolateSpeed:57.6,offRoadSpeed:85,coasting:65,fixedStep:.025});
  const maxSpeed=(runner)=>runner.speedAssist?.limit??settings.maxSpeed;
  function createSoloAssistance(runners,playerId){
    const player=runners.find(r=>r.id===playerId&&!r.bot);
    if(!player||runners.length!==4||runners.filter(r=>r.bot).length!==3)throw new Error("Cal un jugador i tres bots per a l'ajuda en solitari.");
    // Every target is relative to this original base, never to the previous limit.
    const baseSpeed=settings.maxSpeed;
    for(const runner of runners)runner.speedAssist={baseSpeed,multiplier:1,target:1,from:1,transition:1,limit:baseSpeed};
    return {update(dt){
      if(!Number.isFinite(dt)||dt<=0)return;
      const position=rules.standings(runners).findIndex(r=>r.id===playerId)+1;
      for(const runner of runners){
        if(runner.race.finished)continue;
        const state=runner.speedAssist,target=runner.bot?(position===1?1.25:1):1+.05*(position-1);
        if(target!==state.target){state.from=state.multiplier;state.target=target;state.transition=0;}
        state.transition=Math.min(1,state.transition+dt);
        state.multiplier=state.from+(state.target-state.from)*state.transition;
        state.limit=baseSpeed*state.multiplier;
      }
    }};
  }
  function createRunner(track,{id="J1",number=1,name="Pilot",characterId="nora",carId="galeta",bot=false}={}) {
    const pose={...track.grid[number-1],speed:0};
    const race=rules.create(track);race.rank=number;
    return {id,number,name,characterId,carId,bot,color:catalog.colors[number-1],pose,race,input:{throttle:0,steer:0},controls:null,safe:{...pose},stuck:0,recoveries:0,blocked:false,connected:true};
  }
  function resetControls(runner){runner.input={throttle:0,steer:0};runner.controls={throttle:0,steer:0};}
  function move(track,runner,input,dt,elapsed) {
    if(runner.race.finished||!runner.connected) return;
    dt=clamp(dt,0,settings.fixedStep);
    // Boosted karts can exceed the race validator's 8-unit movement guard.
    // Split the actual movement, keeping the guard and swept collisions intact.
    const parts=Math.ceil(Math.max(Math.abs(runner.pose.speed),maxSpeed(runner))*dt/7);
    if(parts>1){for(let i=1;i<=parts;i++){move(track,runner,input,dt/parts,elapsed-dt+dt*i/parts);if(runner.blocked||runner.race.finished)break;}return;}
    const p=runner.pose,targetThrottle=clamp(Number(input.throttle)||0,-1,1),targetSteer=clamp(Number(input.steer)||0,-1,1);
    if(!runner.controls)runner.controls={throttle:targetThrottle,steer:targetSteer};
    const controls=runner.controls;
    controls.throttle+=(targetThrottle-controls.throttle)*(-Math.expm1(-dt/.018));
    controls.steer+=(targetSteer-controls.steer)*(-Math.expm1(-dt/.035));
    if(Math.abs(targetThrottle-controls.throttle)<1e-4)controls.throttle=targetThrottle;
    if(Math.abs(targetSteer-controls.steer)<1e-4)controls.steer=targetSteer;
    const throttle=controls.throttle,steer=controls.steer;
    if(targetThrottle===0)p.speed=Math.sign(p.speed)*Math.max(0,Math.abs(p.speed)-settings.coasting*(1-Math.abs(throttle))*dt);
    else if(throttle>0) p.speed+=settings.acceleration*throttle*dt;
    else if(throttle<0) p.speed-=(p.speed>0?settings.braking:settings.acceleration)*-throttle*dt;
    else p.speed=Math.sign(p.speed)*Math.max(0,Math.abs(p.speed)-settings.coasting*dt);
    const chocolate=track.chocolateBetween(p,p);
    const onRoad=track.canPlaceKart(p.x,p.y,settings.radius);
    const roadLimit=maxSpeed(runner);
    p.speed=clamp(p.speed,-settings.reverseSpeed,Math.min(chocolate?settings.chocolateSpeed:roadLimit,onRoad?roadLimit:settings.offRoadSpeed));
    // Turning at contact makes it possible to steer away, for humans and bots alike.
    p.angle+=steer*settings.steering*Math.min(1,Math.max(Math.abs(p.speed),runner.blocked?35:0)/45)*(Math.sign(p.speed)||1)*dt;
    const from={x:p.x,y:p.y},to={x:p.x+Math.cos(p.angle)*p.speed*dt,y:p.y+Math.sin(p.angle)*p.speed*dt};
    if(p.speed>settings.chocolateSpeed&&track.chocolateBetween(from,to,settings.radius)){
      p.speed=settings.chocolateSpeed;
      to.x=p.x+Math.cos(p.angle)*p.speed*dt;to.y=p.y+Math.sin(p.angle)*p.speed*dt;
    }
    const collision=track.solidBetween(from,to,settings.radius);
    runner.blocked=Boolean(collision)||!track.canDriveKart(to.x,to.y,settings.radius);
    if(runner.blocked){
      // Advance to the first safe contact instead of rejecting an entire fast
      // step and then creeping into the unused gap on later throttle attempts.
      let low=0,high=1;const dx=to.x-from.x,dy=to.y-from.y;
      for(let i=0;i<12;i++){
        const t=(low+high)/2,point={x:from.x+dx*t,y:from.y+dy*t};
        if(track.solidBetween(from,point,settings.radius)||!track.canDriveKart(point.x,point.y,settings.radius))high=t;else low=t;
      }
      const fraction=Math.max(0,low-.001/(Math.hypot(dx,dy)||1));
      p.x=from.x+dx*fraction;p.y=from.y+dy*fraction;p.speed=0;
      runner.race.update(from,p,elapsed-dt+dt*fraction,dt*fraction);
    }
    else {p.x=to.x;p.y=to.y;runner.race.update(from,p,elapsed,dt);if(!track.canPlaceKart(p.x,p.y,settings.radius))p.speed=Math.min(p.speed,settings.offRoadSpeed);}
    if(runner.race.finished){p.speed=0;runner.input={throttle:0,steer:0};return;}
    if(Math.hypot(p.x-from.x,p.y-from.y)<.05&&throttle>0)runner.stuck+=dt;else runner.stuck=0;
    if(!runner.blocked&&track.canPlaceKart(p.x,p.y,settings.radius)&&Math.abs(p.speed)>12&&!track.solidBetween(p,p,settings.radius+4))runner.safe={...p};
    // Recovery never changes validated laps or checkpoint progress.
    if(runner.bot&&runner.stuck>2.5) {Object.assign(p,runner.safe,{speed:0});runner.stuck=0;runner.recoveries++;}
  }
  function botInput(track,runner,dt=settings.fixedStep) {
    const p=runner.pose,near=track.nearest(p),look=clamp(Math.abs(p.speed)*.3+22,36,100);
    // Smooth lateral avoidance using the same road/obstacle geometry as collision.
    const laneScale=track.roadHalfWidth/49;
    let offset=(runner.number-2.5)*3*laneScale;
    const avoidance=clamp(Math.abs(p.speed)*.65+60,145,runner.speedAssist?280:230);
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
    // Sample upcoming bends and leave enough distance to brake BEFORE reaching them.
    // There is no separate bot speed cap: a clear straight uses the shared maximum.
    const roadLimit=maxSpeed(runner);let wanted=roadLimit;
    const braking=settings.braking*.65,horizon=Math.max(100,p.speed*p.speed/(2*braking)+80);
    for(let distance=30;distance<=horizon;distance+=30){
      const before=track.pointAt(near.along+distance-20),after=track.pointAt(near.along+distance+20);
      const curvature=Math.abs(angleDiff(after.angle,before.angle))/40;
      if(curvature<1e-5)continue;
      const corner=Math.min(roadLimit,settings.steering*.8/curvature,Math.sqrt(460/curvature));
      wanted=Math.min(wanted,Math.sqrt(corner*corner+2*braking*Math.max(0,distance-look*.4)));
    }
    let throttle=p.speed>wanted+4 ? -.5:1;
    if(Math.abs(error)>1&&p.speed>80)throttle=-1;
    // A bot that touches a wall backs away instead of teleporting to a new waypoint.
    if(runner.blocked||runner.escape>0) {runner.escape=Math.max(0,(runner.escape||.6)-dt);return {throttle:-1,steer:-clamp(error*1.6,-1,1)};}
    return {throttle,steer:clamp(error*1.9,-1,1)};
  }
  function step(track,runners,dt,elapsed) {
    for(const runner of runners)move(track,runner,runner.bot?botInput(track,runner,dt):runner.input,dt,elapsed);
    rules.registerFinishes(runners);
  }
  function createSimulation(track,runners,{soloPlayerId=null,initialElapsed=0}={}) {
    if(soloPlayerId===null)for(const runner of runners)delete runner.speedAssist;
    const assistance=soloPlayerId===null?null:createSoloAssistance(runners,soloPlayerId);
    let remaining=0,ticks=Math.round(initialElapsed/settings.fixedStep);
    const previous=runners.map(r=>({...r.pose})),display=runners.map(r=>({...r,pose:{...r.pose}}));
    return {advance(dt){
      // Retain fractional time: rendering and server scheduling use identical steps.
      if(!Number.isFinite(dt)||dt<0)return ticks*settings.fixedStep;
      remaining=Math.min(.125,remaining+Math.min(dt,.1));
      while(remaining+1e-10>=settings.fixedStep){
        for(let i=0;i<runners.length;i++)Object.assign(previous[i],runners[i].pose);
        assistance?.update(settings.fixedStep);
        ticks++;step(track,runners,settings.fixedStep,ticks*settings.fixedStep);
        remaining=Math.max(0,remaining-settings.fixedStep);
      }
      return ticks*settings.fixedStep;
    },render(){
      const alpha=clamp(remaining/settings.fixedStep,0,1);
      for(let i=0;i<runners.length;i++){
        const runner=runners[i],a=previous[i],b=runner.pose,p=display[i].pose;
        Object.assign(display[i],runner,{pose:p});
        const t=runner.race.finished||Math.hypot(b.x-a.x,b.y-a.y)>12?1:alpha;
        p.x=a.x+(b.x-a.x)*t;p.y=a.y+(b.y-a.y)*t;p.angle=a.angle+angleDiff(b.angle,a.angle)*t;p.speed=a.speed+(b.speed-a.speed)*t;
      }
      return display;
    },resetFrame(){remaining=0;for(let i=0;i<runners.length;i++)Object.assign(previous[i],runners[i].pose);}};
  }
  function serialize(runner) {
    return {id:runner.id,number:runner.number,name:runner.name,characterId:runner.characterId,carId:runner.carId,color:runner.color,bot:runner.bot,connected:runner.connected,pose:{...runner.pose},...(runner.speedAssist?{speedAssist:{...runner.speedAssist}}:{}),race:{laps:runner.race.laps,nextPass:runner.race.nextPass,rank:runner.race.rank,finished:runner.race.finished,finishTime:runner.race.finishTime,finishPosition:runner.race.finishPosition}};
  }
  const api={settings,createRunner,move,botInput,step,createSimulation,createSoloAssistance,resetControls,serialize,angleDiff};
  if(node)module.exports=api;
  root.TinyRacersPhysics=api;
})(typeof window!=="undefined"?window:globalThis);
