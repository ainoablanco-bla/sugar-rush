"use strict";
window.TinyRacersNetwork=(()=>{
  if(window.TinyRacersFirebaseConfig&&/\.(web\.app|firebaseapp\.com)$/.test(location.hostname))return window.TinyRacersRealtimeNetwork(window.TinyRacersFirebaseConfig);
  let socket=null,playerId=null,room=null,offset=0,timer=null,lastReply=0;
  const handlers={state:[],notice:[],disconnect:[],connection:[]};
  const emit=(event,value)=>handlers[event].forEach((fn)=>fn(value));
  const send=(message)=>{if(socket?.readyState===WebSocket.OPEN&&socket.bufferedAmount<65536)socket.send(JSON.stringify(message));};
  function leave(){
    const previous=socket;socket=null;clearInterval(timer);playerId=null;room=null;previous?.close();emit("connection",false);
  }
  function connect(type,name,code=""){
    if(location.protocol==="file:"){emit("notice","Obre el joc des del servidor: http://localhost:3000.");return;}
    if(!window.TinyRacersBackendURL&&/\.(web\.app|firebaseapp\.com)$/.test(location.hostname)){emit("notice","El mode en grup està pendent de connectar el servidor de curses. Pots jugar en solitari.");return;}
    leave();emit("connection",true);
    const endpoint=new URL("/ws",window.TinyRacersBackendURL||location.href);endpoint.protocol=endpoint.protocol==="https:"?"wss:":"ws:";
    const connection=new WebSocket(endpoint.href);socket=connection;
    connection.addEventListener("open",()=>{
      if(socket!==connection)return;
      send({type,name,code});lastReply=Date.now();send({type:"ping",sentAt:Date.now()});
      timer=setInterval(()=>{if(Date.now()-lastReply>15000){leave();emit("disconnect","El servidor no respon. Torna a entrar a la sala.");return;}send({type:"ping",sentAt:Date.now()});},3000);
    });
    connection.addEventListener("message",(event)=>{
      if(socket!==connection)return;let m;try{m=JSON.parse(event.data);}catch{return;}
      lastReply=Date.now();
      if(m.type==="joined")playerId=m.playerId;
      if(m.type==="pong")offset=m.serverTime-(Date.now()+m.sentAt)/2;
      if(m.type==="state"){room=m.room;emit("connection",false);emit("state",room);}
      if(m.type==="notice"||m.type==="error"){emit("notice",m.message);emit("connection",false);if(m.type==="error"&&!room)connection.close();}
    });
    connection.addEventListener("error",()=>{if(socket===connection)emit("notice","No es pot connectar. Comprova l'adreça i que el servidor estigui en marxa.");});
    connection.addEventListener("close",()=>{if(socket!==connection)return;const inside=Boolean(room);leave();if(inside)emit("disconnect","S'ha perdut la connexió. Pots tornar al menú o entrar en una altra sala.");});
  }
  return {on:(event,fn)=>handlers[event].push(fn),get playerId(){return playerId;},get room(){return room;},serverNow:()=>Date.now()+offset,create:(name)=>connect("create",name),join:(name,code)=>connect("join",name,code),leave,send,
    selection:(characterId,carId)=>send({type:"selection",characterId,carId}),ready:(ready)=>send({type:"ready",ready}),track:(environment,seed)=>send({type:"track",environment,seed}),start:()=>send({type:"start"}),input:(input)=>{if(room)send({type:"input",matchId:room.matchId,...input});},rematch:()=>send({type:"rematch"})};
})();
