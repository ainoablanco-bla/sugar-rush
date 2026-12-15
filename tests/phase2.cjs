"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const C=require("../js/catalog.js"),T=require("../js/track.js"),R=require("../js/race.js"),P=require("../js/physics.js");

test("quatre personatges i quatre cotxes són seleccions independents",()=>{
  assert.equal(new Set(C.characters.map((c)=>c.id)).size,4);assert.equal(new Set(C.cars.map((c)=>c.id)).size,4);
  const t=T.createTrack();
  for(const character of C.characters)for(const car of C.cars){const r=P.createRunner(t,{characterId:character.id,carId:car.id});assert.equal(r.characterId,character.id);assert.equal(r.carId,car.id);}
});
test("cinc ambients, variants deterministes, sense encreuaments i amb passos transitables",()=>{
  const geometries=[];
  for(const e of C.environments){
    for(let i=1;i<=30;i++){const t=T.createTrack(e.id,i*7919);assert.equal(t.validation.valid,true);assert(t.obstacles.every((o)=>Number.isFinite(o.radius)));assert(t.validation.minRadius>=t.roadHalfWidth+8);assert(t.validation.minSeparation>=t.roadHalfWidth*2+20);}
    const a=T.createTrack(e.id,73),b=T.createTrack(e.id,73),c=T.createTrack(e.id,74);
    assert.deepEqual(a.points,b.points);assert.deepEqual(a.obstacles,b.obstacles);assert.notDeepEqual(a.points,c.points);geometries.push(JSON.stringify(a.points));
  }
  assert.equal(new Set(geometries).size,5);assert.equal(T.totalTracks,5);
});
test("quatre sortides separades, orientades i lliures d'obstacles",()=>{
  for(const e of C.environments){
    const t=T.createTrack(e.id,17);
    assert(Math.abs(t.grid[0].x-t.grid[2].x)>40,"Les files deixen marge per al bastó, el model més llarg.");
    for(let i=0;i<4;i++){const p=t.grid[i];assert(t.canPlaceKart(p.x,p.y));assert(!t.solidBetween(p,p,15));assert(!t.chocolateBetween(p,p,15));assert(Math.cos(p.angle)>.95);for(let j=i+1;j<4;j++)assert(Math.hypot(p.x-t.grid[j].x,p.y-t.grid[j].y)>28);}
  }
});
function driveLine(track,race,from,to,elapsed=1){
  const count=Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/2);
  let p=from;for(let i=1;i<=count;i++){const q={x:from.x+(to.x-from.x)*i/count,y:from.y+(to.y-from.y)*i/count};race.update(p,q,elapsed);p=q;}
}
test("tres voltes al mateix traçat, sense comptar la primera sortida, atalls ni meta en sentit contrari",()=>{
  const t=T.createTrack("galetes",41),race=R.create(t);
  driveLine(t,race,t.pointAt(-10),t.pointAt(10));assert.equal(race.laps,0);
  for(let lap=1;lap<=3;lap++){let previous=t.pointAt(1);for(let d=3;d<t.length+3;d+=2){const next=t.pointAt(d);race.update(previous,next,lap*30);previous=next;}assert.equal(race.laps,lap);assert.equal(race.finished,lap===3);}
  const cut=R.create(t);for(let i=0;i<10;i++)driveLine(t,cut,t.pointAt(-10),t.pointAt(10));assert.equal(cut.laps,0);
  const backwards=R.create(t);let previous=t.pointAt(-1);for(let d=-3;d>-t.length*3-3;d-=2){const q=t.pointAt(d);backwards.update(previous,q);previous=q;}assert.equal(backwards.laps,0);
  const stationary=R.create(t);stationary.update(t.passPoints[0],t.passPoints[0]);assert.equal(stationary.nextPass,0);
});
test("xocolata, col·lisions i separació fan servir la mateixa física",()=>{
  const t=T.createTrack("galetes",73),o=t.obstacles.find((x)=>x.type==="galeta"),runner=P.createRunner(t);
  runner.pose={x:o.x-o.radius-10.05,y:o.y,angle:0,speed:40};
  P.move(t,runner,{throttle:1,steer:0},.025,1);assert.equal(runner.blocked,true);
  const old=runner.pose.x;for(let i=0;i<10;i++)P.move(t,runner,{throttle:-1,steer:0},.025,1);assert(runner.pose.x<old);
  const chocolate=t.obstacles.find((x)=>x.type==="xocolata");runner.pose={x:chocolate.x,y:chocolate.y,angle:0,speed:145};P.move(t,runner,{throttle:1,steer:0},.025,1);assert(runner.pose.speed<=P.settings.chocolateSpeed);
  const free=t.pointAt(200);runner.pose={...free,speed:48};for(let i=0;i<10;i++)P.move(t,runner,{throttle:1,steer:0},.025,1);assert(runner.pose.speed>48);
});
test("els bots completen tres voltes amb física real en variants dels cinc ambients",()=>{
  for(const e of C.environments)for(const seed of [1,73,158380]){
    const t=T.createTrack(e.id,seed),bots=[1,2,3,4].map((number)=>P.createRunner(t,{number,bot:true}));
    let blocked=0,offRoad=0;const peaks=bots.map(()=>0);
    for(let i=1;i<=9600&&!bots.every((r)=>r.race.finished);i++){
      P.step(t,bots,P.settings.fixedStep,i*P.settings.fixedStep);
      blocked+=bots.filter((r)=>r.blocked).length;
      for(const [index,bot] of bots.entries()){
        peaks[index]=Math.max(peaks[index],bot.pose.speed);
        offRoad+=!t.canPlaceKart(bot.pose.x,bot.pose.y);
      }
    }
    assert(bots.every((r)=>r.race.finished),e.id+" "+seed+" "+JSON.stringify(bots.map((r)=>[r.race.laps,r.race.nextPass,r.pose])));
    assert(bots.every((r)=>r.recoveries===0),"Cap recuperació per saltar-se el recorregut.");
    assert.equal(blocked,0,e.id+" "+seed+": cap xoc amb vores ni obstacles.");
    assert.equal(offRoad,0,e.id+" "+seed+": els bots es mantenen a la carretera.");
    assert(peaks.every(speed=>speed===P.settings.maxSpeed),e.id+" "+seed+": tots arriben a la mateixa màxima que el jugador.");
    assert(bots.every((r)=>r.race.finishTime>t.length*3/P.settings.maxSpeed));
  }
});
test("la recuperació torna a un punt segur sense guanyar progrés",()=>{
  const t=T.createTrack(),r=P.createRunner(t,{bot:true});r.safe={...t.grid[0]};r.pose={...r.pose,x:-100,y:-100,speed:0};r.stuck=2.49;
  P.move(t,r,{throttle:1,steer:0},.025,10);
  assert.equal(r.recoveries,1);assert.equal(r.race.laps,0);assert.equal(r.race.nextPass,0);assert.equal(r.pose.x,r.safe.x);
});
test("la classificació prioritza arribada, voltes validades i punts interns",()=>{
  const t=T.createTrack(),r=[1,2,3,4].map((number)=>P.createRunner(t,{id:String(number),number}));
  r[0].race.laps=1;r[0].race.nextPass=40;r[1].race.laps=2;r[2].race.finished=true;r[2].race.laps=3;r[2].race.finishTime=98;r[3].race.finished=true;r[3].race.laps=3;r[3].race.finishTime=95;
  assert.deepEqual(R.standings(r).map((v)=>v.id),["4","3","2","1"]);
});
test("la interfície està marcada en català i no conserva els textos antics visibles",()=>{
  const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");assert.match(html,/<html lang="ca">/);
  const ui=["public/index.html","js/game.js","js/lobby.js","js/network.js","js/catalog.js"].map((p)=>fs.readFileSync(path.join(__dirname,"..",p),"utf8")).join("\n");
  for(const old of ["JUGADOR","Volver","Tiempo","SIGUIENTE","CONFIRMAR COCHE","Selecciona","Has completado","Ganador","SENSE SALA","Resultats acumulats"])assert(!ui.includes(old),old);
  assert.match(html,/Juga en solitari/);assert.match(html,/Juga en grup/);assert.match(html,/Estic a punt/);
});

test("la carretera transitable creix un 30,6 %, amb col·lisions i espai per avançar",()=>{
 for(const env of C.environments){
  const t=T.createTrack(env.id,1);assert.equal(t.roadHalfWidth*2,128);assert(Math.abs(128/98-1.3)<.01);
  const expanded=t.pointAt(80,50),outside=t.pointAt(80,56);
  assert(t.canPlaceKart(expanded.x,expanded.y,10),"La zona nova és transitable, no només dibuixada.");
  assert(!t.canPlaceKart(outside.x,outside.y,10));
  for(const offset of [-42,-14,14,42]){const p=t.pointAt(80,offset);assert(t.canPlaceKart(p.x,p.y,10));}
  const human=P.createRunner(t);human.pose={...expanded,speed:80};const before={...human.pose};P.move(t,human,{throttle:1,steer:0},.025,1);assert(!human.blocked);assert(Math.hypot(human.pose.x-before.x,human.pose.y-before.y)>1);
  human.pose={...outside,speed:174};P.move(t,human,{throttle:1,steer:0},.025,1);assert(!human.blocked);assert.equal(human.pose.speed,P.settings.offRoadSpeed);
  human.pose={...t.pointAt(80,88),speed:80};P.move(t,human,{throttle:1,steer:0},.025,1);assert(human.blocked);
 }
 const t=T.createTrack("galetes",1),fast=P.createRunner(t),slow=P.createRunner(t,{id:"J2",number:2});
 fast.pose={...t.pointAt(80,-30),speed:145};slow.pose={...t.pointAt(100,30),speed:80};
 for(let i=1;i<=40;i++){fast.input={throttle:1,steer:0};slow.input={throttle:slow.pose.speed>80?-.5:1,steer:0};P.step(t,[fast,slow],.025,i*.025);}
 assert(t.nearest(fast.pose).along>t.nearest(slow.pose).along);assert(!fast.blocked&&!slow.blocked);
});
