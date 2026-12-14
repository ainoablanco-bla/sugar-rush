"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {WebSocket}=require("ws");
const {createGameServer}=require("../server.js");
const T=require("../js/track.js"),P=require("../js/physics.js"),C=require("../js/catalog.js");
const Wallet=require("../js/wallet.js");
const wait=(ms)=>new Promise((resolve)=>setTimeout(resolve,ms));
async function until(predicate,timeout=3000){const end=Date.now()+timeout;while(Date.now()<end){if(predicate())return;await wait(5);}throw new Error("S'ha esgotat el temps d'espera.");}
async function fixture(t,options={}){
  const game=createGameServer({countdownMs:80,tickMs:10,...options});await new Promise((resolve)=>game.server.listen(0,"127.0.0.1",resolve));const base=`http://127.0.0.1:${game.server.address().port}`,clients=[];
  t.after(async()=>{for(const c of clients)c.socket.terminate();await game.close();});
  async function client(){
    const socket=new WebSocket(base.replace("http","ws")+"/ws"),messages=[];socket.on("message",(data)=>messages.push(JSON.parse(data)));
    await new Promise((resolve,reject)=>{socket.once("open",resolve);socket.once("error",reject);});
    const c={socket,messages,send:(m)=>socket.send(JSON.stringify(m)),get room(){return messages.filter((m)=>m.type==="state").at(-1)?.room;},get id(){return messages.find((m)=>m.type==="joined")?.playerId;},get error(){return messages.filter((m)=>m.type==="error").at(-1)?.message;}};clients.push(c);return c;
  }
  return {game,base,client};
}
test("sala: quatre persones, seleccions independents, preparació, permisos i mapa fix",async(t)=>{
  const f=await fixture(t),a=await f.client(),b=await f.client(),c=await f.client(),d=await f.client(),e=await f.client();
  a.send({type:"create",name:"Núria"});await until(()=>a.room);const code=a.room.code;
  for(const [client,name]of [[b,"Berta"],[c,"Clàudia"],[d,"Dídac"]]){client.send({type:"join",code,name});await until(()=>client.room);}
  e.send({type:"join",code,name:"Cinquena"});await until(()=>e.error);assert.match(e.error,/quatre persones/);
  a.send({type:"start"});await until(()=>a.error);assert.match(a.error,/a punt/);
  b.send({type:"track",environment:"xocolata",seed:444});await until(()=>b.error);assert.match(b.error,/amfitrió/);
  a.send({type:"track",environment:"xocolata",seed:444});await until(()=>d.room.trackChoice.seed===444);
  const all=[a,b,c,d];for(let i=0;i<4;i++){all[i].send({type:"selection",characterId:C.characters[i].id,carId:C.cars[3-i].id});all[i].send({type:"ready",ready:true});}
  await until(()=>a.room.players.every((p)=>p.ready));
  b.send({type:"selection",characterId:"pol",carId:"galeta"});await until(()=>!a.room.players.find((p)=>p.id===b.id).ready);
  b.send({type:"ready",ready:true});await until(()=>a.room.players.every((p)=>p.ready));
  a.send({type:"track",environment:"xocolata",seed:445});await until(()=>a.room.trackChoice.seed===445);assert(a.room.players.every((p)=>!p.ready));
  for(const client of all)client.send({type:"ready",ready:true});await until(()=>a.room.players.every((p)=>p.ready));
  a.send({type:"start"});await until(()=>a.room.phase==="countdown");
  const frozen=a.room.runners.map((r)=>r.pose);a.send({type:"input",matchId:a.room.matchId,throttle:1,steer:0});await wait(20);assert.deepEqual(a.room.runners.map((r)=>r.pose),frozen);
  const match=a.room.matchId;await until(()=>a.room.phase==="racing");
  a.send({type:"track",environment:"galetes",seed:1});await until(()=>a.error.includes("fixat"));assert.equal(a.room.trackChoice.environment,"xocolata");
  assert.deepEqual(a.room.trackChoice,d.room.trackChoice);assert.equal(new Set(a.room.runners.map((r)=>r.number)).size,4);
  assert.equal(a.room.runners.find((r)=>r.id===c.id).characterId,"ona");assert.equal(a.room.runners.find((r)=>r.id===c.id).carId,"gominola");
  const before=a.room.runners.find((r)=>r.id===a.id).pose.x;a.send({type:"move",x:9999,y:9999,laps:3});a.send({type:"finish",laps:3});await wait(30);
  assert.equal(a.room.runners.find((r)=>r.id===a.id).pose.x,before);assert.equal(a.room.runners.find((r)=>r.id===a.id).race.laps,0);
  const data=await fetch(f.base+"/api/matches/"+match).then((r)=>r.json());assert.equal(data.winner,null);assert.equal(data.track.seed,445);
});
test("dues sales estan aïllades, rutes privades i codis incorrectes es rebutgen en català",async(t)=>{
  const f=await fixture(t),a=await f.client(),b=await f.client(),unknown=await f.client();
  a.send({type:"create",name:""});b.send({type:"create",name:"B"});await until(()=>a.room&&b.room);
  assert.notEqual(a.room.code,b.room.code);assert.equal(a.room.players[0].name,"Pilot 1");
  unknown.send({type:"join",code:"00000"});await until(()=>unknown.error);assert.match(unknown.error,/No existeix/);
  assert.equal((await fetch(f.base+"/api/matches/desconeguda")).status,404);
  for(const file of ["/.env","/.git/config","/node_modules/ws/package.json","/server.js"])assert.equal((await fetch(f.base+file)).status,404);
  for(const file of ["/","/js/catalog.js","/js/physics.js","/js/renderer2d.js"])assert.equal((await fetch(f.base+file)).status,200);
});
test("desconnexió de l'amfitrió: nou amfitrió i cursa sense bloqueig",async(t)=>{
  const f=await fixture(t,{raceLimitSeconds:.2}),a=await f.client(),b=await f.client();
  a.send({type:"create"});await until(()=>a.room);b.send({type:"join",code:a.room.code});await until(()=>b.room);
  for(const c of [a,b])c.send({type:"ready",ready:true});await until(()=>a.room.players.every((p)=>p.ready));a.send({type:"start"});await until(()=>b.room.phase==="racing");a.socket.terminate();
  await until(()=>b.room.hostId===b.id);await until(()=>b.room.phase==="finished");
  assert.equal(b.room.result.winner,null);assert.equal(b.room.result.standings.find((r)=>r.id===a.id).status,"desconnectat");
  assert.equal(b.room.result.reward,null);
  b.send({type:"rematch"});await until(()=>b.room.phase==="lobby");assert.equal(b.room.players.length,1);assert.equal(b.room.players[0].ready,false);
});
for(const [environment,count] of [["galetes",2],["xocolata",4],["llaminadures",2],["port",2],["bosc",4]]) test(environment+": "+count+" clients completen tres voltes autoritatives i comparteixen guanyador i temps",async(t)=>{
  const f=await fixture(t,{countdownMs:20,timeScale:10}),all=await Promise.all(Array.from({length:count},()=>f.client()));
  all[0].send({type:"create",name:"Pilot 1"});await until(()=>all[0].room);const code=all[0].room.code;
  for(let i=1;i<count;i++){all[i].send({type:"join",code,name:"Pilot "+(i+1)});await until(()=>all[i].room);}
  all[0].send({type:"track",environment,seed:73});await until(()=>all.every(c=>c.room.trackChoice.seed===73));
  for(let i=0;i<count;i++){all[i].send({type:"selection",characterId:C.characters[i].id,carId:C.cars[i].id});all[i].send({type:"ready",ready:true});}
  await until(()=>all[0].room.players.every((p)=>p.ready));all[0].send({type:"start"});await until(()=>all[0].room.phase==="racing");
  const choice=all[0].room.trackChoice,track=T.createTrack(choice.environment,choice.seed);
  const drivers=all.map(()=>({blocked:false,escape:0}));
  const timer=setInterval(()=>{all.forEach((c,i)=>{const runner=c.room?.runners.find((r)=>r.id===c.id);if(!runner||runner.race.finished)return;const input=P.botInput(track,{...runner,...drivers[i]});c.send({type:"input",matchId:c.room.matchId,...input});});},8);
  t.after(()=>clearInterval(timer));
  await until(()=>all.every((c)=>c.room?.phase==="finished"),25000);clearInterval(timer);
  const canonical=all[0].room.result;
  assert(canonical.standings.every((r)=>r.race.laps===3),"Tots han de completar tres voltes reals.");
  assert(canonical.standings.every((r)=>r.time>track.length*3/P.settings.maxSpeed));
  for(const c of all){assert.deepEqual(c.room.result,canonical);assert.deepEqual(c.room.trackChoice,choice);}
  const stored=await fetch(f.base+"/api/matches/"+canonical.id).then((r)=>r.json());assert.deepEqual(stored,canonical);
  assert.equal(canonical.winner,canonical.standings[0].id);
  assert.deepEqual(canonical.reward,{confirmed:true,raceId:canonical.id,playerId:canonical.winner,amount:100});
  for(const c of all){
    const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},wallet=Wallet.create(storage);
    for(let i=0;i<3;i++)await wallet.claim(c.room.result,c.id,"online");
    assert.equal(wallet.balance().balance,c.id===canonical.winner?100:0);
    await Wallet.create(storage).claim(stored,c.id,"online");assert.equal(wallet.balance().balance,c.id===canonical.winner?100:0);
  }
  assert.deepEqual(canonical.standings.map(r=>r.race.finishPosition),Array.from({length:count},(_,i)=>i+1));
  for(const c of all)c.send({type:"input",matchId:canonical.id,throttle:1,steer:1});
  await wait(50);assert.deepEqual(all[0].room.result,canonical);
  all[0].send({type:"rematch"});await until(()=>all.every(c=>c.room.phase==="lobby"));
  assert(all.every(c=>c.room.elapsed===0&&c.room.runners.length===0&&c.room.players.every(p=>!p.ready)));
});
