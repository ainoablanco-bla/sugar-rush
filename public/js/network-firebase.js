"use strict";
window.TinyRacersRealtimeNetwork=function(config){
  const F=window.TinyRacersFirebase,P=window.TinyRacersPhysics,T=window.TinyRacersTrack,R=window.TinyRacersRace,C=window.TinyRacersCatalog;
  const handlers={state:[],notice:[],disconnect:[],connection:[]},emit=(type,value)=>handlers[type].forEach(fn=>fn(value));
  let database,identity,initializing,code=null,playerId=null,seat=0,room=null,raw=null,unsubscribe=null,engine=null,timer=null,offset=0,generation=0,cleanup=Promise.resolve(),disconnects=[],lastKey="";
  let localInput=null;
  const serverNow=()=>Date.now()+offset,roomRef=(path="")=>F.ref(database,"realtimeRooms/"+code+(path?"/"+path:""));
  const errorMessage=error=>error.code==="auth/operation-not-allowed"?"No s'ha habilitat l'accés de convidat.":error.message?.startsWith("GAME:")?error.message.slice(5):"No s'ha pogut connectar la sala. Comprova la connexió i torna-ho a provar.";
  const fail=text=>{throw new Error("GAME:"+text);};
  function report(error){emit("notice",errorMessage(error));emit("connection",false);}
  async function init(){
    if(!initializing)initializing=(async()=>{
      const app=F.initializeApp(config,"tiny-racers-realtime"),auth=F.initializeAuth(app,{persistence:F.inMemoryPersistence});
      identity=(await F.signInAnonymously(auth)).user;database=F.getDatabase(app);
      F.onValue(F.ref(database,".info/serverTimeOffset"),snapshot=>{offset=Number(snapshot.val())||0;});
    })();
    await initializing;
  }
  function members(){return Object.values(raw?.members||{}).filter(p=>p.number>0).sort((a,b)=>a.number-b.number);}
  function decode(value){
    const state=JSON.parse(value.state.payload);return {...state,code,hostId:value.hostId,players:Object.values(value.members||{}).filter(p=>p.number>0).sort((a,b)=>a.number-b.number),runners:state.runners||[],result:state.result||null};
  }
  function stopEngine(){clearInterval(timer);timer=null;engine=null;}
  function leave(){
    generation++;unsubscribe?.();unsubscribe=null;stopEngine();
    const previousCode=code,previousId=playerId,previousSeat=seat,wasHost=raw?.hostId===playerId,empty=Object.keys(raw?.members||{}).length<=1,previousDisconnects=disconnects;
    code=null;playerId=null;seat=0;room=null;raw=null;disconnects=[];lastKey="";localInput=null;
    if(database&&previousCode&&previousId)cleanup=cleanup.catch(()=>{}).then(async()=>{
      const ref=F.ref(database,"realtimeRooms/"+previousCode);
      if(wasHost&&empty)await F.remove(ref);
      else {const changes={["members/"+previousId]:null,["inputs/"+previousId]:null,["cars/"+previousId]:null};if(previousSeat)changes["seats/"+previousSeat]=null;await F.update(ref,changes);}
      await Promise.all(previousDisconnects.map(d=>d.cancel()));
    }).catch(()=>{});
    emit("connection",false);
  }
  function makePlayer(name,number){return {id:identity.uid,number,name:(name||"").trim().slice(0,20)||"Pilot "+(number||"convidat"),characterId:"nora",carId:"galeta",ready:false,joinedAt:serverNow()};}
  function stateRecord(state){return {phase:state.phase,matchId:state.matchId||"",revision:serverNow(),payload:JSON.stringify(state)};}
  async function writeState(state){if(code)await F.set(roomRef("state"),stateRecord(state));}
  function finishResult(state,runners){
    const standings=R.standings(runners).map((r,index)=>({...P.serialize(r),position:index+1,status:r.race.finished?"finalitzat":!r.connected?"desconnectat":"no finalitzat",time:r.race.finishTime}));
    const winner=standings.find(r=>r.race.finished)?.id||null;
    return {id:state.matchId,status:"finished",track:{...state.trackChoice,name:C.getEnvironment(state.trackChoice.environment).name},laps:3,elapsed:state.elapsed,participants:standings,standings,winner,reward:winner?{confirmed:true,raceId:state.matchId,playerId:winner,amount:100}:null};
  }
  function startEngine(state){
    if(engine?.id===state.matchId)return;
    stopEngine();const track=T.createTrack(state.trackChoice.environment,state.trackChoice.seed);
    const runners=state.runners.map(saved=>{
      const runner=P.createRunner(track,saved);Object.assign(runner.pose,saved.pose);Object.assign(runner.race,saved.race);runner.connected=Boolean(raw.members?.[runner.id]);return runner;
    });
    const own=runners.find(r=>r.id===playerId);if(!own)return;
    const initialElapsed=Math.min(240,Math.max(state.elapsed||0,(serverNow()-state.startAt)/1000));
    engine={id:state.matchId,data:{...state},runners,own,simulation:P.createSimulation(track,[own],{initialElapsed}),previous:performance.now(),published:0};
    timer=setInterval(()=>{
      if(!engine||!code)return;
      const e=engine,now=performance.now(),dt=Math.max(0,Math.min(.1,(now-e.previous)/1000));e.previous=now;
      if(raw.state.phase==="finished"){stopEngine();return;}
      if(e.data.phase==="countdown"&&serverNow()>=e.data.startAt)e.data.phase="racing";
      if(e.data.phase==="racing"){
        own.input=localInput?.matchId===e.id&&Math.abs(serverNow()-localInput.sentAt)<2000?{throttle:localInput.throttle,steer:localInput.steer}:{throttle:0,steer:0};
        e.data.elapsed=e.simulation.advance(dt);
      }
      for(const runner of runners){
        runner.connected=Boolean(raw.members?.[runner.id]);
        if(runner.id!==playerId&&raw.cars?.[runner.id]?.matchId===e.id){try{const saved=JSON.parse(raw.cars[runner.id].payload);Object.assign(runner.pose,saved.pose);Object.assign(runner.race,saved.race);}catch{}}
        if(!runner.connected)runner.pose.speed=0;
        runner.race.finishPosition=null;
      }
      R.registerFinishes(runners);
      if(e.data.phase==="racing"&&raw.hostId===playerId){
        const first=Math.min(Infinity,...runners.filter(r=>r.race.finished).map(r=>r.race.finishTime));
        if(e.data.elapsed>=Math.min(240,first+35)||runners.every(r=>r.race.finished||!r.connected)){
          e.data.phase="finished";e.data.runners=runners.map(P.serialize);e.data.result=finishResult(e.data,runners);
          const result=e.data.result,savedCode=code,host=playerId;
          writeState(e.data).then(()=>F.set(F.ref(database,"realtimeMatches/"+result.id),{roomCode:savedCode,hostId:host,result:JSON.stringify(result)})).catch(report);
          clearInterval(timer);timer=null;return;
        }
      }
      if(now-e.published>=50){
        e.published=now;e.data.runners=runners.map(P.serialize);
        room={...e.data,code,hostId:raw.hostId,players:members()};emit("state",room);
        if(!e.carWriting){e.carWriting=true;F.set(roomRef("cars/"+playerId),{matchId:e.id,elapsed:e.data.elapsed,payload:JSON.stringify(P.serialize(own))}).catch(error=>{if(room?.phase!=="finished")report(error);}).finally(()=>{e.carWriting=false;});}
        if(raw.hostId===playerId&&!e.writing){e.writing=true;writeState(room).catch(error=>{if(raw?.hostId===playerId)report(error);}).finally(()=>{e.writing=false;});}
      }
    },25);
  }
  function onRoom(snapshot){
    const value=snapshot.val();if(!value||!value.members?.[playerId]){leave();emit("disconnect","Has sortit de la sala o s'ha tancat la connexió.");return;}
    raw=value;
    if(!value.members[value.hostId]){
      F.runTransaction(roomRef("hostId"),current=>current===value.hostId?playerId:undefined).catch(()=>{});return;
    }
    if(!value.members[playerId].number)return;
    try{
      let next=decode(value);const key=JSON.stringify([value.state,next.players,value.hostId]);
      if(engine?.id===next.matchId&&next.phase!=="finished"&&next.phase!=="lobby")next={...next,...engine.data,runners:engine.runners.map(P.serialize),players:next.players,hostId:value.hostId,code};
      room=next;
      if(["countdown","racing"].includes(next.phase))startEngine(next);
      if(["lobby","finished"].includes(next.phase)&&engine)stopEngine();
      if(key!==lastKey){lastKey=key;emit("connection",false);emit("state",next);}
    }catch(error){report(error);}
  }
  async function connect(create,name,requestedCode){
    leave();const epoch=generation;emit("connection",true);
    try{
      await cleanup;await init();if(epoch!==generation)return;
      playerId=identity.uid;
      if(create){
        let created=false;
        for(let attempt=0;attempt<5&&!created;attempt++){
          const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",bytes=crypto.getRandomValues(new Uint8Array(5));code=Array.from(bytes,b=>alphabet[b%alphabet.length]).join("");
          const initial={code,hostId:playerId,phase:"lobby",trackChoice:{environment:"galetes",seed:Math.floor(Math.random()*0x7ffffffe)+1},matchId:null,startAt:0,elapsed:0,players:[],runners:[],result:null};
          const transaction=await F.runTransaction(roomRef(),current=>current===null?{hostId:playerId,createdAt:serverNow(),seats:{1:playerId},members:{[playerId]:makePlayer(name,1)},state:stateRecord(initial)}:undefined);
          created=transaction.committed;
        }
        if(!created)fail("No s'ha pogut crear una sala. Torna-ho a provar.");
        seat=1;
      }else{
        code=String(requestedCode||"").trim().toUpperCase();if(!/^[A-Z2-9]{5}$/.test(code))fail("No existeix cap sala amb aquest codi.");
        const existing=await F.get(roomRef());if(!existing.exists())fail("No existeix cap sala amb aquest codi.");
        const data=existing.val();if(data.state.phase!=="lobby")fail("La cursa ja ha començat. Espera la propera cursa.");
        if(Object.keys(data.members||{}).length>=4)fail("La sala és plena: com a màxim hi poden jugar quatre persones.");
        for(const number of [1,2,3,4]){const result=await F.runTransaction(roomRef("seats/"+number),current=>current===null?playerId:undefined);if(result.committed){seat=number;break;}}
        if(!seat)fail("La sala és plena: com a màxim hi poden jugar quatre persones.");
        await F.set(roomRef("members/"+playerId),makePlayer(name,seat));
      }
      if(epoch!==generation)return;
      disconnects=[F.onDisconnect(roomRef())];
      await disconnects[0].update({["members/"+playerId]:null,["inputs/"+playerId]:null,["cars/"+playerId]:null,["seats/"+seat]:null});
      unsubscribe=F.onValue(roomRef(),onRoom,error=>{report(error);leave();});
    }catch(error){report(error);leave();}
  }
  function memberUpdate(values){if(!room||room.phase!=="lobby")return;F.update(roomRef("members/"+playerId),values).catch(report);}
  function requireHost(phase){if(!room||room.hostId!==playerId){emit("notice","Només l'amfitrió pot fer aquesta acció.");return false;}return room.phase===phase;}
  const network={transport:"realtime",on:(type,fn)=>handlers[type].push(fn),get playerId(){return playerId;},get room(){return room;},serverNow,leave,
    create:name=>connect(true,name),join:(name,requestedCode)=>connect(false,name,requestedCode),
    selection(characterId,carId){if(C.characters.some(c=>c.id===characterId)&&C.cars.some(c=>c.id===carId))memberUpdate({characterId,carId,ready:false});},
    ready:ready=>memberUpdate({ready:ready===true}),
    track(environment,seed){if(!requireHost("lobby"))return;try{T.createTrack(environment,seed);const updates={state:stateRecord({...room,trackChoice:{environment,seed}})};for(const p of members())updates["members/"+p.id+"/ready"]=false;F.update(roomRef(),updates).catch(report);}catch(error){report(error);}},
    start(){if(!requireHost("lobby"))return;const players=members();if(players.length<2||Object.values(raw.members).some(p=>!p.number||!p.ready)){emit("notice","Calen almenys dues persones i tothom ha d'estar a punt.");return;}const track=T.createTrack(room.trackChoice.environment,room.trackChoice.seed);writeState({...room,phase:"countdown",matchId:crypto.randomUUID(),startAt:serverNow()+3000,elapsed:0,result:null,runners:players.map(p=>P.serialize(P.createRunner(track,p)))}).catch(report);},
    input(input){if(!room||room.phase!=="racing"||!Number.isFinite(input.throttle)||!Number.isFinite(input.steer)||Math.abs(input.throttle)>1||Math.abs(input.steer)>1)return;localInput={throttle:input.throttle,steer:input.steer,matchId:room.matchId,sentAt:serverNow()};},
    rematch(){if(!requireHost("finished"))return;const updates={state:stateRecord({...room,phase:"lobby",matchId:null,elapsed:0,startAt:0,runners:[],result:null})};for(const p of members())updates["members/"+p.id+"/ready"]=false;F.update(roomRef(),updates).catch(report);},
    send(message){if(message.type==="input")network.input(message);else if(message.type==="leave")leave();}
  };
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&room?.hostId===playerId){const next=members().find(p=>p.id!==playerId);if(next)F.set(roomRef("hostId"),next.id).catch(report);}});
  window.addEventListener("pagehide",leave);return network;
};
