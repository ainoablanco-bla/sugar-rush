"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const P=require("../js/physics.js"),T=require("../js/track.js"),R=require("../js/race.js"),C=require("../js/catalog.js");
const close=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function fixture(){
  const track=T.createTrack("galetes",1),runners=[1,2,3,4].map(number=>P.createRunner(track,{id:"J"+number,number,bot:number>1}));
  return {track,runners,player:runners[0],bots:runners.slice(1),assistance:P.createSoloAssistance(runners,"J1")};
}
function position(f,rank){
  const ordered=[...f.bots.slice(0,rank-1),f.player,...f.bots.slice(rank-1)];
  ordered.forEach((runner,index)=>{runner.race.laps=1;runner.race.nextPass=40-index*2;});
  assert.equal(R.standings(f.runners).indexOf(f.player)+1,rank);
}

test("posicions 1→2→3→4→3→2→1: bonus sobre 261 i retirada correcta en tots dos sentits",()=>{
  const f=fixture();
  for(const rank of [1,2,3,4,3,2,1]){
    position(f,rank);f.assistance.update(1);
    close(f.player.speedAssist.limit,261*(1+.05*(rank-1)));
    for(const bot of f.bots)close(bot.speedAssist.limit,rank===1?326.25:261);
    assert(f.runners.every(r=>r.speedAssist.baseSpeed===261));
  }
});

test("la classificació usa voltes i controls validats, sense premiar coordenades ni dreceres",()=>{
  const f=fixture();position(f,4);
  f.player.pose={...f.track.pointAt(f.track.length*.95),speed:0};
  f.assistance.update(1);close(f.player.speedAssist.limit,300.15);
  f.player.race.laps=2;f.player.race.nextPass=0;
  f.assistance.update(1);close(f.player.speedAssist.limit,261);assert(f.bots.every(b=>b.speedAssist.limit===326.25));
});

test("transició d'un segon i baixada progressiva de la velocitat amb l'accelerador premut",()=>{
  const f=fixture();position(f,1);f.assistance.update(.5);
  close(f.bots[0].speedAssist.limit,261*1.125);
  f.assistance.update(.5);close(f.bots[0].speedAssist.limit,326.25);
  const bot=f.bots[0];bot.pose={...f.track.pointAt(0),speed:326.25};
  position(f,2);let previous=bot.pose.speed;
  for(let tick=1;tick<=40;tick++){
    f.assistance.update(.025);P.move(f.track,bot,{throttle:1,steer:0},.025,tick*.025);
    assert(bot.pose.speed<=previous+1e-8);assert(previous-bot.pose.speed<=65.25*.025+1e-8);
    previous=bot.pose.speed;
    if(tick===20){close(bot.pose.speed,293.625);close(f.player.speedAssist.limit,267.525);}
  }
  close(bot.pose.speed,261);close(f.player.speedAssist.limit,274.05);
});

test("milers d'actualitzacions i canvis ràpids no acumulen percentatges ni superen els límits",()=>{
  const f=fixture();
  for(let tick=0;tick<20000;tick++){
    position(f,Math.floor(tick/13)%4+1);f.assistance.update(.025);
    assert(f.player.speedAssist.limit>=261&&f.player.speedAssist.limit<=300.15+1e-8);
    for(const bot of f.bots)assert(bot.speedAssist.limit>=261&&bot.speedAssist.limit<=326.25);
  }
  position(f,1);f.assistance.update(1);close(f.player.speedAssist.limit,261);
  position(f,4);f.assistance.update(100);close(f.player.speedAssist.limit,300.15);
});

test("reinici de carrera i bonus congelats individualment després de l'arribada",()=>{
  const f=fixture();position(f,1);f.assistance.update(.4);
  f.bots[0].race.finished=true;f.bots[0].race.finishPosition=1;f.bots[0].race.finishTime=12;f.bots[0].race.laps=3;
  const frozen={...f.bots[0].speedAssist};
  f.assistance.update(1);assert.deepEqual(f.bots[0].speedAssist,frozen);
  assert(f.bots.slice(1).every(bot=>bot.speedAssist.limit===261));
  f.player.race.finished=true;f.player.race.laps=3;f.player.race.finishPosition=2;f.player.race.finishTime=14;
  const playerFrozen={...f.player.speedAssist};f.assistance.update(1);assert.deepEqual(f.player.speedAssist,playerFrozen);
  P.createSimulation(f.track,f.runners,{soloPlayerId:f.player.id});
  assert(f.runners.every(r=>r.speedAssist.limit===261&&r.speedAssist.target===1));
});

test("el multijugador no activa ajuda i elimina qualsevol estat d'una cursa anterior",()=>{
  const f=fixture();position(f,1);f.assistance.update(1);
  const simulation=P.createSimulation(f.track,f.runners);
  simulation.advance(.025);assert(f.runners.every(r=>r.speedAssist===undefined));
  assert(f.runners.every(r=>P.serialize(r).speedAssist===undefined));
  const runner=f.player;runner.pose={...f.track.pointAt(0),speed:300};
  P.move(f.track,runner,{throttle:1,steer:0},.025,1);close(runner.pose.speed,261);
});

test("els bonus respecten xocolata, exterior i frenada dels bots",()=>{
  const f=fixture();position(f,1);f.assistance.update(1);const bot=f.bots[0];
  const chocolate=f.track.obstacles.find(o=>o.type==="xocolata");
  bot.pose={...f.track.pointAt(chocolate.distance,chocolate.offset),speed:326.25};
  P.move(f.track,bot,{throttle:1,steer:0},.025,1);close(bot.pose.speed,57.6);
  bot.pose={...f.track.pointAt(0,60),speed:326.25};P.move(f.track,bot,{throttle:1,steer:0},.025,2);close(bot.pose.speed,85);
  const track=T.createTrack("bosc",73);let brakes=0;
  for(let d=0;d<track.length;d+=20){bot.pose={...track.pointAt(d),speed:326.25};if(P.botInput(track,bot).throttle<0)brakes++;}
  assert(brakes>0);
});

test("a 326,25 unitats/s els subpassos validen controls i meta i aturen col·lisions",()=>{
  const f=fixture();position(f,1);f.assistance.update(1);const bot=f.bots[0];
  bot.race=R.create(f.track);bot.pose={...f.track.pointAt(0),speed:326.25};
  const update=bot.race.update.bind(bot.race),movements=[];
  bot.race.update=(from,to,...args)=>{movements.push(Math.hypot(to.x-from.x,to.y-from.y));return update(from,to,...args);};
  for(let tick=1;tick<=10;tick++)P.move(f.track,bot,{throttle:1,steer:0},.025,tick*.025);
  assert(bot.race.nextPass>=2);assert(movements.length>=20);assert(movements.every(d=>d<=7));
  const solid=f.track.obstacles.find(o=>o.type!=="xocolata"),angle=f.track.pointAt(solid.distance).angle;
  const gap=solid.radius+P.settings.radius+.1;
  bot.pose={x:solid.x-Math.cos(angle)*gap,y:solid.y-Math.sin(angle)*gap,angle,speed:326.25};
  P.move(f.track,bot,{throttle:1,steer:0},.025,1);assert(bot.blocked);assert.equal(bot.pose.speed,0);
  const arrival=f.bots[1];arrival.race=R.create(f.track);arrival.race.laps=2;arrival.race.nextPass=f.track.passPoints.length;
  arrival.pose={...f.track.pointAt(-2),speed:326.25};P.move(f.track,arrival,{throttle:1,steer:0},.025,1);
  assert(arrival.race.finished);assert.equal(arrival.race.laps,3);assert.equal(arrival.pose.speed,0);
  assert(arrival.race.finishTime>.975&&arrival.race.finishTime<1);
});

test("l'ajuda dóna el mateix resultat a 20, 30, 60, 120 i 144 FPS",()=>{
  const track=T.createTrack("galetes",1);
  function run(fps){
    const runners=[1,2,3,4].map(number=>P.createRunner(track,{id:"J"+number,number,bot:number>1}));
    runners[0].input={throttle:1,steer:0};const simulation=P.createSimulation(track,runners,{soloPlayerId:"J1"});
    for(let i=0;i<fps*3;i++)simulation.advance(1/fps);
    return runners.map(P.serialize);
  }
  const expected=run(40);for(const fps of [20,30,60,120,144])assert.deepEqual(run(fps),expected);
});

test("curses amb ajuda als cinc circuits: els bots acaben sense bloquejos ni controls perduts",()=>{
  for(const env of C.environments){
    const track=T.createTrack(env.id,73),runners=[1,2,3,4].map(number=>P.createRunner(track,{id:"J"+number,number,bot:number>1}));
    const player=runners[0],simulation=P.createSimulation(track,runners,{soloPlayerId:player.id});
    let blocked=0;const ranks=new Set();
    for(let tick=1;tick<=6000&&!runners.every(r=>r.race.finished);tick++){
      player.input=P.botInput(track,player);simulation.advance(.025);
      ranks.add(R.standings(runners).indexOf(player)+1);blocked+=runners.filter(r=>r.blocked).length;
      for(const runner of runners)assert(runner.pose.speed<=runner.speedAssist.limit+1e-8);
    }
    assert(runners.every(r=>r.race.laps===3&&r.race.finished),env.id);
    assert(runners.every(r=>r.recoveries===0),env.id);assert.equal(blocked,0,env.id);assert(ranks.size>=2,env.id);
  }
});
