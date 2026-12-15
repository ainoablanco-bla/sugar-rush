"use strict";
window.TinyRacersLobby=(()=>{
  const C=window.TinyRacersCatalog,N=window.TinyRacersNetwork,$=(id)=>document.getElementById(id);
  let current=null,preview=null,lastKey="",track=null;
  function options(select,items){for(const item of items){const option=document.createElement("option");option.value=item.id;option.textContent=item.name;select.append(option);}}
  function init(){
    options($("lobby-character"),C.characters);options($("lobby-car"),C.cars);options($("lobby-environment"),C.environments);
    try{preview=window.TinyRacersRenderer2D.create($("lobby-preview"));}catch{}
    const select=()=>N.selection($("lobby-character").value,$("lobby-car").value);
    $("lobby-character").addEventListener("change",select);$("lobby-car").addEventListener("change",select);
    $("ready-button").addEventListener("click",()=>{const me=current?.players.find((p)=>p.id===N.playerId);if(me)N.ready(!me.ready);});
    $("lobby-environment").addEventListener("change",()=>N.track($("lobby-environment").value,Math.floor(Math.random()*0x7ffffffe)+1));
    $("lobby-variant").addEventListener("click",()=>N.track(current.trackChoice.environment,Math.floor(Math.random()*0x7ffffffe)+1));
    $("start-room").addEventListener("click",N.start);
  }
  function render(room){
    current=room;
    const me=room.players.find((p)=>p.id===N.playerId),host=room.hostId===N.playerId;
    if(!me)return;
    const key=JSON.stringify([room.players,room.hostId,room.trackChoice]);
    if(key===lastKey)return;lastKey=key;
    $("room-code").textContent=room.code;$("room-count").textContent=`${room.players.length} / 4`;
    $("host-label").textContent=host?"Ets l'amfitrió. Tria el circuit i espera que tothom estigui a punt.":`L'amfitrió és ${room.players.find((p)=>p.id===room.hostId)?.name}. El circuit es comparteix amb tothom.`;
    if(N.transport==="realtime")$("host-label").textContent+=host?" Coordines la partida. Mantén la pestanya oberta durant la cursa.":" La partida se sincronitza amb l'amfitrió.";
    $("participants").replaceChildren();
    for(const p of room.players){
      const li=document.createElement("li"),name=document.createElement("strong"),badge=document.createElement("span"),selection=document.createElement("span"),ready=document.createElement("span");
      badge.className="badge";badge.style.backgroundColor=C.colors[p.number-1];badge.textContent=p.number;
      name.append(badge,document.createTextNode(p.name+(p.id===N.playerId?" (tu)":"")));
      selection.textContent=`${C.getCharacter(p.characterId).name} · ${C.getCar(p.carId).name}`;
      ready.className="ready-state";ready.textContent=p.ready?"✓ A punt":"Pendent de confirmar";
      li.append(name,selection,ready);$("participants").append(li);
    }
    $("lobby-character").value=me.characterId;$("lobby-car").value=me.carId;
    preview?.preview(me.characterId,me.carId);
    $("ready-button").textContent=me.ready?"A punt ✓ · Cancel·la":"Estic a punt";$("ready-button").setAttribute("aria-pressed",String(me.ready));
    $("lobby-environment").value=room.trackChoice.environment;$("lobby-environment").disabled=!host;$("lobby-variant").disabled=!host;
    $("track-permission").textContent=host?"Només tu pots canviar l'ambient i la variant.":"Només l'amfitrió pot canviar l'ambient i la variant.";
    $("lobby-track-name").textContent=C.getEnvironment(room.trackChoice.environment).name;
    $("lobby-variant-label").textContent=`Variant ${room.trackChoice.seed} · Mateix traçat per a tothom`;
    track=window.TinyRacersTrack.createTrack(room.trackChoice.environment,room.trackChoice.seed);
    window.TinyRacersRenderer2D.map($("lobby-map"),track);
    $("start-room").hidden=!host;$("start-room").disabled=room.players.length<2||!room.players.every((p)=>p.ready);
    $("start-reason").textContent=room.players.length<2?"Espera almenys una altra persona.":!room.players.every((p)=>p.ready)?"Cal que tothom estigui a punt.":host?"Tot preparat. Pots iniciar la cursa.":"Tot preparat. L'amfitrió iniciarà la cursa.";
  }
  return {init,render};
})();
