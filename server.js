"use strict";
const http=require("node:http");
const fs=require("node:fs/promises");
const path=require("node:path");
const {randomInt,randomUUID}=require("node:crypto");
const {WebSocketServer,WebSocket}=require("ws");
const catalog=require("./js/catalog.js");
const tracks=require("./js/track.js");
const physics=require("./js/physics.js");
const rules=require("./js/race.js");
const publicFiles=["index.html","backend-config.js","css/styles.css",...["catalog","track","race","physics","presentation","wallet","renderer2d","firebase-client","network-firebase","network","lobby","game"].map((name)=>`js/${name}.js`)];
const mime={".html":"text/html",".css":"text/css",".js":"text/javascript"};
function createGameServer({countdownMs=3000,tickMs=25,heartbeatMs=10000,timeScale=1,raceLimitSeconds=240,persistence=null}={}) {
  const rooms=new Map(),matches=new Map();
  const server=http.createServer(async(req,res)=>{
    let url;
    try{url=new URL(req.url,"http://localhost");}catch{res.writeHead(400).end("Adreça no vàlida.");return;}
    if(!["GET","HEAD"].includes(req.method)){res.writeHead(405).end("Mètode no permès.");return;}
    const match=url.pathname.match(/^\/api\/matches\/([a-zA-Z0-9-]+)$/);
    if(match){const data=matches.get(match[1]);res.writeHead(data?200:404,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}).end(req.method==="HEAD"?undefined:JSON.stringify(data||{error:"No s'ha trobat aquesta partida."}));return;}
    const file=url.pathname.slice(1)||"index.html";
    if(!publicFiles.includes(file)){res.writeHead(404).end("No s'ha trobat aquest recurs.");return;}
    try{const content=await fs.readFile(path.join(__dirname,"public",file));res.writeHead(200,{"Content-Type":`${mime[path.extname(file)]}; charset=utf-8`,"Cache-Control":"no-store"}).end(req.method==="HEAD"?undefined:content);}
    catch{res.writeHead(500).end("No s'ha pogut carregar el joc.");}
  });
  const wss=new WebSocketServer({noServer:true,maxPayload:4096});
  server.on("upgrade",(req,socket,head)=>{
    if(req.url!=="/ws"){socket.destroy();return;}
    if(req.headers.origin){try{const origin=new URL(req.headers.origin);if(origin.host!==req.headers.host&&!(process.env.ALLOWED_ORIGINS||"").split(",").includes(origin.origin)){socket.destroy();return;}}catch{socket.destroy();return;}}
    wss.handleUpgrade(req,socket,head,(ws)=>wss.emit("connection",ws));
  });
  const send=(socket,message)=>{if(socket.readyState===WebSocket.OPEN&&socket.bufferedAmount<131072)socket.send(JSON.stringify(message));};
  function result(room) {
    const standings=rules.standings(room.runners||[]).map((r,index)=>({...physics.serialize(r),position:index+1,status:r.race.finished?"finalitzat":!r.connected?"desconnectat":room.phase==="finished"?"no finalitzat":"en curs",time:r.race.finishTime}));
    const winner=standings.find((r)=>r.race.finished)?.id||null;
    const reward=room.phase==="finished"&&winner?{confirmed:true,raceId:room.matchId,playerId:winner,amount:100}:null;
    return {id:room.matchId,status:room.phase,track:{...room.trackChoice,name:catalog.getEnvironment(room.trackChoice.environment).name},laps:3,elapsed:room.elapsed,participants:standings,standings,winner,reward};
  }
  function save(room){if(room.matchId){matches.set(room.matchId,result(room));if(matches.size>200)matches.delete(matches.keys().next().value);}}
  function snapshot(room){return {type:"state",serverTime:Date.now(),room:{code:room.code,hostId:room.hostId,phase:room.phase,trackChoice:room.trackChoice,matchId:room.matchId,startAt:room.startAt,elapsed:room.elapsed||0,players:[...room.players.values()].map(({socket,lastInputAt,...p})=>p),runners:(room.runners||[]).map(physics.serialize),result:room.matchId?result(room):null}};}
  function publish(room){save(room);const state=snapshot(room);persistence?.save(state.room);for(const p of room.players.values())send(p.socket,state);}
  function notice(room,message){for(const p of room.players.values())send(p.socket,{type:"notice",message});}
  function maybeFinish(room){
    if(room.phase!=="racing")return;
    const firstFinish=Math.min(Infinity,...room.runners.filter((r)=>r.race.finished).map((r)=>r.race.finishTime));
    if(room.elapsed>=Math.min(raceLimitSeconds,firstFinish+35)||room.runners.every((r)=>r.race.finished||!r.connected)){room.phase="finished";publish(room);}
  }
  const validSelection=(message)=>catalog.characters.some((c)=>c.id===message.characterId)&&catalog.cars.some((c)=>c.id===message.carId);
  wss.on("connection",(socket)=>{
    let room=null,player=null,lastWindow=Date.now(),messages=0;
    socket.alive=true;socket.on("pong",()=>{socket.alive=true;});socket.on("error",()=>{});
    const error=(message)=>send(socket,{type:"error",message});
    function leave(){
      if(!room||!player)return;
      const previous=room,runner=previous.runners?.find((r)=>r.id===player.id);
      if(runner){runner.connected=false;runner.pose.speed=0;}
      previous.players.delete(player.id);
      if(previous.players.size===0){save(previous);persistence?.save(snapshot(previous).room);persistence?.remove(previous.code);rooms.delete(previous.code);}
      else{if(previous.hostId===player.id)previous.hostId=previous.players.keys().next().value;notice(previous,`${player.name} ha sortit de la sala.`);maybeFinish(previous);publish(previous);}
      room=null;player=null;
    }
    socket.on("close",leave);
    socket.on("message",(data,binary)=>{
      if(Date.now()-lastWindow>1000){lastWindow=Date.now();messages=0;}if(++messages>150){error("Hi ha massa missatges. Espera un moment.");return;}
      let m;try{if(binary)throw new Error();m=JSON.parse(data.toString());if(!m||typeof m!=="object"||Array.isArray(m))throw new Error();}catch{error("El missatge no és vàlid.");return;}
      if(m.type==="ping"){if(Number.isFinite(m.sentAt))send(socket,{type:"pong",sentAt:m.sentAt,serverTime:Date.now()});return;}
      if(m.type==="leave"){leave();send(socket,{type:"left"});return;}
      if(m.type==="create"||m.type==="join"){
        if(room){error("Ja ets dins d'una sala.");return;}
        const name=typeof m.name==="string"?m.name.trim().replace(/[\x00-\x1f]/g,""):"";
        if(name.length>20){error("El nom pot tenir com a màxim 20 caràcters.");return;}
        let target;
        if(m.type==="create"){
          if(rooms.size>=100){error("El servidor és ple. Torna-ho a provar més tard.");return;}
          let code;const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
          do{code=Array.from({length:5},()=>alphabet[randomInt(alphabet.length)]).join("");}while(rooms.has(code));
          target={code,hostId:null,phase:"lobby",players:new Map(),trackChoice:{environment:"galetes",seed:randomInt(1,0x7fffffff)},matchId:null,startAt:0,elapsed:0};
          rooms.set(code,target);
        }else{
          target=rooms.get(typeof m.code==="string"?m.code.trim().toUpperCase():"");
          if(!target){error("No existeix cap sala amb aquest codi.");return;}
          if(target.phase!=="lobby"){error("La cursa ja ha començat. Espera la propera cursa.");return;}
          if(target.players.size>=4){error("La sala és plena: com a màxim hi poden jugar quatre persones.");return;}
        }
        room=target;
        const number=[1,2,3,4].find((n)=>![...room.players.values()].some((p)=>p.number===n));
        player={id:randomUUID(),number,name:name||`Pilot ${number}`,characterId:"nora",carId:"galeta",ready:false,socket,lastInputAt:0};
        room.players.set(player.id,player);if(!room.hostId)room.hostId=player.id;
        send(socket,{type:"joined",playerId:player.id});publish(room);return;
      }
      if(!room||!player){error("Primer crea una sala o uneix-te a una sala.");return;}
      if(m.type==="selection"){
        if(room.phase!=="lobby"){error("No pots canviar la selecció durant la cursa.");return;}
        if(!validSelection(m)){error("Tria un personatge i un cotxe de la llista.");return;}
        if(player.characterId!==m.characterId||player.carId!==m.carId){player.characterId=m.characterId;player.carId=m.carId;player.ready=false;}
        publish(room);
      }else if(m.type==="track"){
        if(player.id!==room.hostId){error("Només l'amfitrió pot triar el circuit.");return;}
        if(room.phase!=="lobby"){error("El circuit queda fixat durant tota la cursa.");return;}
        if(!catalog.environments.some((e)=>e.id===m.environment)||!Number.isInteger(m.seed)||m.seed<1||m.seed>0xffffffff){error("La variant del circuit no és vàlida.");return;}
        try{tracks.createTrack(m.environment,m.seed);}catch{error("Aquesta variant no és transitable. Genera'n una altra.");return;}
        room.trackChoice={environment:m.environment,seed:m.seed};for(const p of room.players.values())p.ready=false;publish(room);
      }else if(m.type==="ready"){
        if(room.phase!=="lobby"){error("La cursa ja està en marxa.");return;}
        player.ready=m.ready===true;publish(room);
      }else if(m.type==="start"){
        if(player.id!==room.hostId){error("Només l'amfitrió pot iniciar la cursa.");return;}
        if(room.phase!=="lobby"){error("La cursa ja està en marxa.");return;}
        if(room.players.size<2){error("Calen almenys dues persones per començar.");return;}
        if(![...room.players.values()].every((p)=>p.ready)){error("Tothom ha de prémer «Estic a punt» abans de començar.");return;}
        room.track=tracks.createTrack(room.trackChoice.environment,room.trackChoice.seed);room.matchId=randomUUID();room.elapsed=0;room.startAt=Date.now()+countdownMs;
        room.runners=[...room.players.values()].map((p)=>physics.createRunner(room.track,p));room.simulation=physics.createSimulation(room.track,room.runners);room.phase="countdown";publish(room);
      }else if(m.type==="input"){
        if(room.phase!=="racing"||m.matchId!==room.matchId)return;
        if(!Number.isFinite(m.throttle)||!Number.isFinite(m.steer)||Math.abs(m.throttle)>1||Math.abs(m.steer)>1)return;
        const runner=room.runners.find((r)=>r.id===player.id);if(runner&&!runner.race.finished)runner.input={throttle:m.throttle,steer:m.steer};player.lastInputAt=Date.now();
      }else if(m.type==="rematch"){
        if(room.phase!=="finished"){error("Espera que s'acabi la cursa.");return;}
        room.phase="lobby";room.runners=[];room.matchId=null;room.elapsed=0;for(const p of room.players.values())p.ready=false;publish(room);
      }else{error("Aquesta acció no està disponible.");}
    });
  });
  let previous=Date.now();
  const tick=setInterval(()=>{
    const now=Date.now(),dt=Math.min(.1,(now-previous)/1000);previous=now;
    for(const room of rooms.values()){
      if(room.phase==="countdown"&&now>=room.startAt)room.phase="racing";
      if(room.phase==="racing"){
        for(const p of room.players.values())if(now-p.lastInputAt>500){const r=room.runners.find((r)=>r.id===p.id);if(r)r.input={throttle:0,steer:0};}
        room.elapsed=room.simulation.advance(dt*timeScale);
        maybeFinish(room);
      }
      if(["countdown","racing"].includes(room.phase))publish(room);
    }
  },tickMs);
  const heartbeat=setInterval(()=>{for(const socket of wss.clients){if(!socket.alive){socket.terminate();continue;}socket.alive=false;socket.ping();}},heartbeatMs);
  return {server,async close(){clearInterval(tick);clearInterval(heartbeat);for(const s of wss.clients)s.terminate();wss.close();await new Promise((resolve)=>server.close(resolve));await persistence?.close();}};
}
if(require.main===module){
  const persistence=process.env.FIREBASE_DATABASE_URL?require("./firebase-store.cjs").createFirebaseStore(process.env.FIREBASE_DATABASE_URL):null;
  const game=createGameServer({persistence});const port=Number(process.env.PORT||3000);
  for(const signal of ["SIGTERM","SIGINT"])process.once(signal,()=>game.close().then(()=>process.exit(0)));
  game.server.on("error",(error)=>{console.error(`No s'ha pogut iniciar el servidor: ${error.code==="EADDRINUSE"?"el port ja està ocupat.":error.message}`);process.exitCode=1;game.close();});
  game.server.listen(port,"0.0.0.0",()=>console.log(`Tiny Racers: http://localhost:${port} · Altres equips: http://IP_DEL_SERVIDOR:${port}`));
}
module.exports={createGameServer};
