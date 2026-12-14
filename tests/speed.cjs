"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const P=require("../js/physics.js"),T=require("../js/track.js"),R=require("../js/race.js"),C=require("../js/catalog.js");
const close=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);

test("acceleració +15 %, màxima +20 %, frenada i xocolata proporcionals",()=>{
  for(const env of C.environments){
    const track=T.createTrack(env.id,73),runner=P.createRunner(track);
    runner.input={throttle:1,steer:0};const simulation=P.createSimulation(track,[runner]);
    simulation.advance(1);close(runner.pose.speed,115);assert(!runner.blocked);
    runner.pose={...track.pointAt(0),speed:174};
    const from={...runner.pose};P.move(track,runner,{throttle:1,steer:0},.025,2);
    close(runner.pose.speed,174);close(Math.hypot(runner.pose.x-from.x,runner.pose.y-from.y),4.35);
    for(let i=0;i<29;i++)P.move(track,runner,{throttle:-1,steer:0},.025,2+i*.025);
    close(runner.pose.speed,0);assert(!runner.blocked);
    const chocolate=track.obstacles.find(o=>o.type==="xocolata");
    runner.pose={...track.pointAt(chocolate.distance,chocolate.offset),speed:174};
    P.move(track,runner,{throttle:1,steer:0},.025,3);
    close(runner.pose.speed,57.6);close(runner.pose.speed/174,48/145);
    const angle=track.pointAt(chocolate.distance).angle,approach=chocolate.radius+P.settings.radius+.1;
    runner.pose={x:chocolate.x-Math.cos(angle)*approach,y:chocolate.y-Math.sin(angle)*approach,angle,speed:174};
    assert(!track.chocolateBetween(runner.pose,runner.pose));
    P.move(track,runner,{throttle:1,steer:0},.025,3.025);close(runner.pose.speed,57.6);
    runner.pose={...track.pointAt(0),speed:57.6};
    P.move(track,runner,{throttle:1,steer:0},.025,4);assert(runner.pose.speed>57.6);
    runner.pose={...track.pointAt(0,track.roadHalfWidth-P.settings.radius-.01),angle:track.finish.angle+Math.PI/2,speed:174};
    const edge={...runner.pose};P.move(track,runner,{throttle:1,steer:0},.025,5);
    assert(runner.blocked);assert.equal(runner.pose.speed,0);assert.equal(runner.pose.x,edge.x);assert.equal(runner.pose.y,edge.y);
  }
});

test("a màxima velocitat la col·lisió escombra tot el moviment entre fotogrames",()=>{
  for(const env of C.environments){
    const track=T.createTrack(env.id,73);
    for(const obstacle of track.obstacles.filter(o=>o.type!=="xocolata")){
      const angle=track.pointAt(obstacle.distance).angle,dx=Math.cos(angle),dy=Math.sin(angle);
      const clearance=-Math.sign(obstacle.offset)*(obstacle.radius+P.settings.radius-.05),halfStep=174*.025/2;
      const from={x:obstacle.x-dx*halfStep-dy*clearance,y:obstacle.y-dy*halfStep+dx*clearance};
      const to={x:from.x+dx*halfStep*2,y:from.y+dy*halfStep*2};
      // Both endpoints are clear; the swept kart still clips the obstacle.
      for(const p of [from,to])assert(Math.hypot(p.x-obstacle.x,p.y-obstacle.y)>obstacle.radius+P.settings.radius);
      assert(track.canPlaceKart(from.x,from.y));assert(track.canPlaceKart(to.x,to.y));
      const runner=P.createRunner(track);runner.pose={...from,angle,speed:174};
      P.move(track,runner,{throttle:1,steer:0},.025,1);
      assert(runner.blocked,env.id+": "+obstacle.type);assert.equal(runner.pose.speed,0);
      assert.equal(runner.pose.x,from.x);assert.equal(runner.pose.y,from.y);
    }
  }
});

test("a 174 unitats/s es validen tots els controls i exactament tres metes als cinc circuits",()=>{
  for(const env of C.environments){
    const track=T.createTrack(env.id,73),race=R.create(track),transitions=[0],distance=174*.025;
    let previous=track.pointAt(-2),tick=0;
    for(let d=-2+distance;!race.finished&&d<track.length*3+distance;d+=distance){
      const next=track.pointAt(d);race.update(previous,next,++tick*.025,.025);previous=next;
      if(transitions.at(-1)!==race.laps)transitions.push(race.laps);
    }
    assert.deepEqual(transitions,[0,1,2,3],env.id);assert(race.finished);assert.equal(race.nextPass,0);
    close(race.finishTime,(track.length*3+2)/174);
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
