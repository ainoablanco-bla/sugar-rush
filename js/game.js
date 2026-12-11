"use strict";
(()=>{
  const C=window.TinyRacersCatalog,T=window.TinyRacersTrack,R=window.TinyRacersRace,P=window.TinyRacersPhysics,N=window.TinyRacersNetwork,V=window.TinyRacersRenderer3D,$=(id)=>document.getElementById(id);
  const screens=["home","selection","connection","lobby","race","results"];
  let screen="home",mode="solo",selectionStep=0,characterId=C.characters[0].id,carId=C.cars[0].id,environment=C.environments[0].id,seed=newSeed();
  let selectedTrack=null,track=null,runners=[],displayRunners=[],localId="J1",phase="menu",elapsed=0,countdown=3,firstFinishAt=null,matchId=null,room=null;
  let previousTime=null,focused=true,lastInput=0,preview=null,renderer=null,lastLegend="",previewTime=0;
  const keys=new Set(),controlKeys=new Set(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowLeft","ArrowDown","ArrowRight"]);
  function newSeed(){return Math.floor(Math.random()*0x7ffffffe)+1;}
  function tell(message){$("app-notice").textContent=message;}
  function show(next){
    const changed=screen!==next;screen=next;
    for(const name of screens)$(name+"-screen").hidden=name!==next;
    if(changed){const heading=$(next+"-screen").querySelector("h2");heading?.focus({preventScroll:true});}
    if(next!=="race"){keys.clear();N.input({throttle:0,steer:0});}
  }
  function home(){N.leave();room=null;phase="menu";matchId=null;runners=[];keys.clear();tell("");show("home");$("solo-button").focus();}
  function makeChoices(container,items,getValue,setValue){
    for(const item of items){const button=document.createElement("button");button.type="button";button.textContent=item.name;button.dataset.choice=item.id;button.setAttribute("aria-pressed",String(getValue()===item.id));button.addEventListener("click",()=>{setValue(item.id);updateSelection();});container.append(button);}
  }
  function updateSelection(){
    const titles=["Tria el personatge","Tria el cotxe","Tria el circuit"],labels=["EL TEU PILOT","EL TEU COTXE","EL TEU CIRCUIT"];
    $("selection-step").textContent=`${labels[selectionStep]} · ${selectionStep+1} / 3`;$("selection-title").textContent=titles[selectionStep];
    $("character-options").hidden=selectionStep!==0;$("car-options").hidden=selectionStep!==1;$("track-options").hidden=selectionStep!==2;
    $("selection-preview").hidden=selectionStep===2;$("track-preview").hidden=selectionStep!==2;
    $("selection-next").textContent=selectionStep===0?"Tria el cotxe →":selectionStep===1?"Tria el circuit →":"Comença la cursa";
    for(const [id,value]of [["character-options",characterId],["car-options",carId],["environment-options",environment]])for(const button of $(id).querySelectorAll("button"))button.setAttribute("aria-pressed",String(button.dataset.choice===value));
    $("selection-description").textContent=selectionStep===0?C.getCharacter(characterId).description:selectionStep===1?C.getCar(carId).description:C.getEnvironment(environment).name+" · Tres voltes en aquest circuit.";
    if(selectionStep===2){selectedTrack=T.createTrack(environment,seed);V.map($("track-preview"),selectedTrack);$("variant-label").textContent=`Variant ${seed} · Traçat i obstacles transitables`;}
    else preview?.preview(characterId,carId);
  }
  makeChoices($("character-options"),C.characters,()=>characterId,(id)=>{characterId=id;});
  makeChoices($("car-options"),C.cars,()=>carId,(id)=>{carId=id;});
  makeChoices($("environment-options"),C.environments,()=>environment,(id)=>{environment=id;seed=newSeed();});
  try{renderer=V.create($("game"));preview=V.create($("selection-preview"));}
  catch(error){tell(error.message);$("solo-button").disabled=true;$("group-button").disabled=true;}
  window.TinyRacersLobby.init();
  function startSolo(){
    mode="solo";track=T.createTrack(environment,seed);elapsed=0;countdown=3;phase="countdown";firstFinishAt=null;localId="J1";lastLegend="";
    runners=[P.createRunner(track,{id:localId,number:1,name:"Tu",characterId,carId}),...[2,3,4].map((number)=>P.createRunner(track,{id:`B${number-1}`,number,name:`Pilot automàtic ${number-1}`,bot:true,characterId:C.characters[(C.characters.findIndex((c)=>c.id===characterId)+number-1)%4].id,carId:C.cars[(C.cars.findIndex((c)=>c.id===carId)+number-1)%4].id}))];
    displayRunners=runners;show("race");$("game").focus({preventScroll:true});$("race-track").textContent=track.name;tell("");$("race-status").textContent="Tres voltes al mateix circuit. Prepara't per sortir.";
  }
  const input=()=>({throttle:Number(keys.has("KeyW")||keys.has("ArrowUp"))-Number(keys.has("KeyS")||keys.has("ArrowDown")),steer:Number(keys.has("KeyD")||keys.has("ArrowRight"))-Number(keys.has("KeyA")||keys.has("ArrowLeft"))});
  function localResult(){
    const standings=R.standings(runners).map((r,index)=>({...P.serialize(r),position:index+1,status:r.race.finished?"finalitzat":"no finalitzat",time:r.race.finishTime}));
    return {standings,winner:standings.find((r)=>r.race.finished)?.id||null};
  }
  const time=(seconds)=>seconds===null||seconds===undefined?"—":seconds.toFixed(1).replace(".",",")+" s";
  function results(data){
    phase="finished";show("results");
    const winner=data.standings.find((r)=>r.id===data.winner),me=data.standings.find((r)=>r.id===localId);
    $("winner-label").textContent=winner?winner.id===localId?"Has guanyat! Una victòria ben dolça.":`${winner.name} ha guanyat la cursa!`:"Cap participant ha completat les tres voltes.";
    $("your-position").textContent=me?`La teva posició: ${me.position} / ${data.standings.length}`:"Has sortit de la cursa.";
    $("results-body").replaceChildren();
    for(const r of data.standings){
      const tr=document.createElement("tr");
      for(const value of [r.position,`${r.number}. ${r.name} · ${C.getCharacter(r.characterId).name} · ${C.getCar(r.carId).name}`,r.race.laps,time(r.time),r.status]){const td=document.createElement("td");td.textContent=value;tr.append(td);}
      $("results-body").append(tr);
    }
    $("replay-hint").textContent=mode==="online"?"Torna a la sala amb la mateixa gent. Tothom haurà de confirmar que està a punt.":"Pots canviar les seleccions abans de tornar a córrer.";
  }
  function legend(){
    const key=JSON.stringify(runners.map((r)=>[r.id,r.number,r.name,r.characterId]));
    if(key===lastLegend)return;lastLegend=key;$("map-legend").replaceChildren();
    for(const r of runners){const li=document.createElement("li"),badge=document.createElement("span");badge.className="badge";badge.style.backgroundColor=r.color;badge.textContent=r.number;const label=r.id===localId?"tu":r.bot?`Aut. ${r.number-1}`:r.name;li.append(badge,document.createTextNode(C.getCharacter(r.characterId).name.split(" ")[0]+" · "+label));li.title=`${r.number}. ${r.name} · ${C.getCharacter(r.characterId).name}`;$("map-legend").append(li);}
  }
  function drawRace(dt){
    if(!track||!runners.length)return;
    const me=runners.find((r)=>r.id===localId);if(!me)return;
    if(mode==="online"){
      for(const r of displayRunners){const target=runners.find((v)=>v.id===r.id);if(!target)continue;const amount=1-Math.exp(-dt*20);r.pose.x+=(target.pose.x-r.pose.x)*amount;r.pose.y+=(target.pose.y-r.pose.y)*amount;r.pose.angle+=P.angleDiff(target.pose.angle,r.pose.angle)*amount;r.race=target.race;}
    }
    renderer?.render(track,displayRunners,localId,dt);V.map($("minimap"),track,displayRunners,localId);legend();
    $("position-counter").textContent=`${R.standings(runners).findIndex((r)=>r.id===localId)+1} / ${runners.length}`;
    $("lap-counter").textContent=`${Math.min(3,me.race.laps+1)} / 3`;$("time-counter").textContent=time(me.race.finishTime??elapsed);
    let remaining=mode==="solo"?countdown:(room.startAt-N.serverNow())/1000;
    const text=remaining>0?String(Math.min(3,Math.ceil(remaining))):"SOM-HI!";
    if($("countdown").textContent!==text)$("countdown").textContent=text;
    $("countdown").hidden=mode==="solo"?phase==="racing"&&elapsed>.7:remaining<-.7;
  }
  function frame(now){
    const dt=previousTime===null?0:Math.min(.1,(now-previousTime)/1000);previousTime=now;
    if(screen==="selection"&&selectionStep!==2){previewTime+=dt;preview?.preview(characterId,carId,previewTime);}
    if(screen==="race"){
      if(mode==="solo"&&focused&&!document.hidden){
        if(phase==="countdown"){countdown=Math.max(0,countdown-dt);if(countdown===0){phase="racing";keys.clear();$("race-status").textContent="Som-hi! Segueix el circuit i completa tres voltes.";}}
        else if(phase==="racing"){
          runners[0].input=input();
          let remaining=dt;while(remaining>1e-8){const step=Math.min(.025,remaining);elapsed+=step;P.step(track,runners,step,elapsed);remaining-=step;}
          if(!firstFinishAt&&runners.some((r)=>r.race.finished))firstFinishAt=elapsed;
          if(runners[0].race.finished)$("race-status").textContent="Has arribat! Els altres pilots continuen. Espera els resultats.";
          if(runners.every((r)=>r.race.finished)||elapsed>=240||firstFinishAt&&elapsed-firstFinishAt>35)results(localResult());
        }
      }else if(mode==="online"&&now-lastInput>=40){lastInput=now;N.input(phase==="racing"&&focused&&!document.hidden?input():{throttle:0,steer:0});}
      drawRace(dt);
    }
    window.requestAnimationFrame(frame);
  }
  N.on("state",(next)=>{
    const previousRoom=room;room=next;mode="online";localId=N.playerId;
    if(room.phase==="lobby"){if(screen!=="lobby")tell("");phase="lobby";show("lobby");window.TinyRacersLobby.render(room);return;}
    if(room.phase==="finished"){runners=room.runners;results(room.result);return;}
    const newMatch=matchId!==room.matchId;matchId=room.matchId;phase=room.phase;elapsed=room.elapsed;runners=room.runners;
    if(newMatch){track=T.createTrack(room.trackChoice.environment,room.trackChoice.seed);displayRunners=runners.map((r)=>({...r,pose:{...r.pose}}));lastLegend="";$("race-track").textContent=track.name;show("race");$("game").focus({preventScroll:true});tell("");}
    // Keep disconnected runners on the map and in the final standings.
    if(previousRoom?.phase==="countdown"&&phase==="racing"){keys.clear();$("race-status").textContent="Som-hi! El servidor valida les tres voltes.";}
    if(runners.find((r)=>r.id===localId)?.race.finished)$("race-status").textContent="Has arribat! Els altres pilots poden acabar abans del límit de temps.";
  });
  N.on("notice",tell);
  N.on("connection",(busy)=>{$("create-room").disabled=busy;$("join-room").disabled=busy;});
  N.on("disconnect",(message)=>{phase="menu";room=null;matchId=null;show("connection");tell(message);});
  $("solo-button").addEventListener("click",()=>{mode="solo";selectionStep=0;show("selection");updateSelection();tell("");});
  $("group-button").addEventListener("click",()=>{mode="online";show("connection");tell("");});
  $("selection-back").addEventListener("click",()=>{if(selectionStep>0){selectionStep--;updateSelection();$("selection-title").focus();}else home();});
  $("selection-next").addEventListener("click",()=>{if(selectionStep<2){selectionStep++;updateSelection();$("selection-title").focus();}else startSolo();});
  $("variant-button").addEventListener("click",()=>{seed=newSeed();updateSelection();});
  $("connection-back").addEventListener("click",home);
  $("create-room").addEventListener("click",()=>{tell("S'està creant la sala…");N.create($("player-name").value);});
  $("join-room").addEventListener("click",()=>{tell("S'està cercant la sala…");N.join($("player-name").value,$("join-code").value);});
  $("leave-room").addEventListener("click",()=>{N.leave();room=null;matchId=null;phase="menu";show("connection");tell("Has sortit de la sala.");});
  $("race-menu").addEventListener("click",home);$("results-menu").addEventListener("click",home);
  $("replay-button").addEventListener("click",()=>{if(mode==="online")N.rematch();else{selectionStep=0;show("selection");updateSelection();}});
  window.addEventListener("keydown",(event)=>{if(screen==="race"&&document.activeElement===$("game")&&controlKeys.has(event.code)){event.preventDefault();if(phase==="racing")keys.add(event.code);}});
  window.addEventListener("keyup",(event)=>{keys.delete(event.code);if(screen==="race"&&controlKeys.has(event.code))event.preventDefault();});
  function clearInput(){keys.clear();N.input({throttle:0,steer:0});}
  window.addEventListener("blur",()=>{focused=false;clearInput();if(screen==="race"&&mode==="solo")$("race-status").textContent="Cursa en pausa. Torna a la finestra per continuar.";});
  window.addEventListener("focus",()=>{focused=true;if(screen==="race")$("race-status").textContent="Continua la cursa. Fes clic a la pista per conduir.";});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)clearInput();});
  // Read-only snapshot for diagnostics; racing always goes through real controls.
  window.TinyRacersApp={getState:()=>JSON.parse(JSON.stringify({screen,mode,phase,elapsed,characterId,carId,environment,seed,trackChoice:track?{environment:track.environment,seed:track.seed}:null,runners:runners.map(P.serialize),localId}))};
  window.requestAnimationFrame(frame);
})();
