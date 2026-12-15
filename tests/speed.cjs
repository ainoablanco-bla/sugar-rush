"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const P=require("../js/physics.js"),T=require("../js/track.js"),R=require("../js/race.js"),C=require("../js/catalog.js");
const close=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);

test("recta real de 300 unitats: distància, màxima i 2,175 s d'acceleració sense fregament amb gas",()=>{
  const track=T.createTrack("galetes",1);
  for(const startSpeed of [0,261]){
    const runner=P.createRunner(track),origin={...runner.pose};runner.pose.speed=startSpeed;
    let elapsed=0,distance=0,measured;
    while(distance<300){
      const before=distance;
      P.move(track,runner,{throttle:1,steer:0},.025,elapsed+.025);
      distance=Math.hypot(runner.pose.x-origin.x,runner.pose.y-origin.y);
      assert(!runner.blocked);assert(runner.pose.speed<=261);
      if(startSpeed===0&&Math.abs(elapsed+.025-2.175)<1e-8)close(runner.pose.speed,261);
      if(distance>=300)measured=elapsed+.025*(300-before)/(distance-before);
      elapsed+=.025;
    }
    close(measured,startSpeed?300/261:2.224425287356318);
  }
});

test("els bots frenen abans de revolts tancats sense reduir la màxima en recta",()=>{
  const track=T.createTrack("bosc",73),runner=P.createRunner(track,{bot:true});
  let anticipatoryBrakes=0,peak=0;
  for(let tick=1;tick<=3000&&!runner.race.finished;tick++){
    const input=P.botInput(track,runner),near=track.nearest(runner.pose);
    const localTurn=Math.abs(P.angleDiff(track.pointAt(near.along+15).angle,near.angle));
    if(input.throttle<0&&runner.pose.speed>180&&localTurn<.12)anticipatoryBrakes++;
    P.step(track,[runner],.025,tick*.025);peak=Math.max(peak,runner.pose.speed);
  }
  assert(runner.race.finished);assert.equal(peak,261);assert(anticipatoryBrakes>0);
});

test("màxima +50 %, acceleració en 2–3 segons i límits només a la superfície correcta",()=>{
  for(const env of C.environments){
    const track=T.createTrack(env.id,73),runner=P.createRunner(track);
    runner.input={throttle:1,steer:0};const simulation=P.createSimulation(track,[runner]);
    for(let i=0;i<40;i++)simulation.advance(.025);close(runner.pose.speed,120);assert(!runner.blocked);
    assert(P.settings.maxSpeed/P.settings.acceleration>=2&&P.settings.maxSpeed/P.settings.acceleration<=3);
    runner.pose={...track.pointAt(0),speed:261};
    const from={...runner.pose};P.move(track,runner,{throttle:1,steer:0},.025,2);
    close(runner.pose.speed,261);close(Math.hypot(runner.pose.x-from.x,runner.pose.y-from.y),6.525);
    for(let i=0;i<24;i++)P.move(track,runner,{throttle:-1,steer:0},.025,2+i*.025);
    P.move(track,runner,{throttle:-1,steer:0},9/420,2.7);
    // Pedal reversal is filtered; the stop still fits within 0.7 seconds.
    for(let i=0;i<3&&runner.pose.speed>0;i++)P.move(track,runner,{throttle:-1,steer:0},.025,2.7+i*.025);
    assert(runner.pose.speed<=0&&runner.pose.speed>-10);assert(!runner.blocked);
    const chocolate=track.obstacles.find(o=>o.type==="xocolata");
    runner.pose={...track.pointAt(chocolate.distance,chocolate.offset),speed:261};
    P.move(track,runner,{throttle:1,steer:0},.025,3);
    close(runner.pose.speed,57.6);
    const angle=track.pointAt(chocolate.distance).angle,approach=chocolate.radius+P.settings.radius+.1;
    runner.pose={x:chocolate.x-Math.cos(angle)*approach,y:chocolate.y-Math.sin(angle)*approach,angle,speed:261};
    assert(!track.chocolateBetween(runner.pose,runner.pose));
    P.move(track,runner,{throttle:1,steer:0},.025,3.025);close(runner.pose.speed,57.6);
    runner.pose={...track.pointAt(0),speed:57.6};
    P.move(track,runner,{throttle:1,steer:0},.025,4);assert(runner.pose.speed>57.6);
    // Every road lane, including the edge, permits the full road speed.
    for(const offset of [-53.9,-24,0,24,53.9]){
      runner.pose={...track.pointAt(0,offset),speed:261};
      P.move(track,runner,{throttle:1,steer:0},.025,4.1);close(runner.pose.speed,261);assert(!runner.blocked);
    }
    runner.pose={...track.pointAt(0,60),speed:261};const shoulder={...runner.pose};
    P.move(track,runner,{throttle:1,steer:0},.025,4.2);
    close(runner.pose.speed,85);assert(!runner.blocked);assert(Math.hypot(runner.pose.x-shoulder.x,runner.pose.y-shoulder.y)>0);
    runner.pose={...track.pointAt(0,60),angle:track.finish.angle-Math.PI/2,speed:85};
    for(let i=0;i<10;i++)P.move(track,runner,{throttle:1,steer:0},.025,4.2+i*.025);
    assert(track.canPlaceKart(runner.pose.x,runner.pose.y));assert(runner.pose.speed>85);
    const exterior=R.create(track);let previous=track.pointAt(0,60);
    for(let d=6;d<=90;d+=6){const next=track.pointAt(d,60);exterior.update(previous,next,d/85,.025);previous=next;}
    assert.equal(exterior.nextPass,0);assert.equal(exterior.laps,0);
    runner.pose={...track.pointAt(0),speed:85};P.move(track,runner,{throttle:1,steer:0},.025,4.3);assert(runner.pose.speed>85);
    runner.pose={...track.pointAt(0,track.roadHalfWidth+32-P.settings.radius-.01),angle:track.finish.angle+Math.PI/2,speed:261};
    const edge={...runner.pose};P.move(track,runner,{throttle:1,steer:0},.025,5);
    assert(runner.blocked);assert.equal(runner.pose.speed,0);assert(Math.hypot(runner.pose.x-edge.x,runner.pose.y-edge.y)<.02);
    assert(track.canDriveKart(runner.pose.x,runner.pose.y));
  }
});

test("a màxima velocitat la col·lisió escombra tot el moviment entre fotogrames",()=>{
  for(const env of C.environments){
    const track=T.createTrack(env.id,73);
    for(const obstacle of track.obstacles.filter(o=>o.type!=="xocolata")){
      const angle=track.pointAt(obstacle.distance).angle,dx=Math.cos(angle),dy=Math.sin(angle);
      const clearance=-Math.sign(obstacle.offset)*(obstacle.radius+P.settings.radius-.05),halfStep=261*.025/2;
      const from={x:obstacle.x-dx*halfStep-dy*clearance,y:obstacle.y-dy*halfStep+dx*clearance};
      const to={x:from.x+dx*halfStep*2,y:from.y+dy*halfStep*2};
      // Both endpoints are clear; the swept kart still clips the obstacle.
      for(const p of [from,to])assert(Math.hypot(p.x-obstacle.x,p.y-obstacle.y)>obstacle.radius+P.settings.radius);
      assert(track.canPlaceKart(from.x,from.y));assert(track.canPlaceKart(to.x,to.y));
      const runner=P.createRunner(track);runner.pose={...from,angle,speed:261};
      P.move(track,runner,{throttle:1,steer:0},.025,1);
      assert(runner.blocked,env.id+": "+obstacle.type);assert.equal(runner.pose.speed,0);
      assert(Math.hypot(runner.pose.x-from.x,runner.pose.y-from.y)<261*.025);
      assert(Math.hypot(runner.pose.x-obstacle.x,runner.pose.y-obstacle.y)>=obstacle.radius+P.settings.radius);
    }
  }
});

test("a 261 unitats/s es validen tots els controls i exactament tres metes als cinc circuits",()=>{
  for(const env of C.environments){
    const track=T.createTrack(env.id,73),race=R.create(track),transitions=[0],distance=261*.025;
    let previous=track.pointAt(-2),tick=0;
    for(let d=-2+distance;!race.finished&&d<track.length*3+distance;d+=distance){
      const next=track.pointAt(d);race.update(previous,next,++tick*.025,.025);previous=next;
      if(transitions.at(-1)!==race.laps)transitions.push(race.laps);
    }
    assert.deepEqual(transitions,[0,1,2,3],env.id);assert(race.finished);assert.equal(race.nextPass,0);
    close(race.finishTime,(track.length*3+2)/261);
  }
});

test("mateixa simulació al client i servidor a 20, 30, 60, 120 i 144 FPS i amb fotogrames irregulars",()=>{
  const client={};client.window=client;vm.createContext(client);
  for(const file of ["catalog","race","physics"])vm.runInContext(fs.readFileSync(path.join(__dirname,"../js/"+file+".js"),"utf8"),client);
  const browser=client.TinyRacersPhysics;
  assert.deepEqual(JSON.parse(JSON.stringify(browser.settings)),P.settings);
  for(const env of C.environments){
    const track=T.createTrack(env.id,73);
    function run(api,frames){
      const runners=[api.createRunner(track),api.createRunner(track,{number:2,bot:true})];
      runners[0].input={throttle:1,steer:0};
      const simulation=api.createSimulation(track,runners);let time=0,index=0,elapsed;
      while(time<12-1e-10){const dt=Math.min(frames[index++%frames.length],12-time);elapsed=simulation.advance(dt);time+=dt;}
      close(elapsed,12);
      return JSON.parse(JSON.stringify(runners.map(r=>({pose:r.pose,race:api.serialize(r).race,escape:r.escape||0,recoveries:r.recoveries}))));
    }
    const expected=run(P,[.025]);
    for(const fps of [20,30,60,120,144])assert.deepEqual(run(browser,[1/fps]),expected,env.id+" "+fps+" FPS");
    assert.deepEqual(run(browser,[.1,.008,.017,.041]),expected,env.id+" fotogrames irregulars");
  }
});
