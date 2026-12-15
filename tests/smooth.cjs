"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const P=require("../js/physics.js"),T=require("../js/track.js"),R=require("../js/race.js"),V=require("../js/presentation.js");
const close=(a,b,tolerance=1e-8)=>assert(Math.abs(a-b)<tolerance,`${a} != ${b}`);
test("renderitzat interpolat a 30, 60 i 120 FPS sense canviar la màxima ni la física",()=>{
  const track=T.createTrack("galetes",1);
  for(const fps of [30,60,120]){
    const runner=P.createRunner(track);runner.pose.speed=261;runner.input={throttle:1,steer:0};
    const start={...runner.pose},simulation=P.createSimulation(track,[runner]);let previous=null;
    for(let tick=1;tick<=fps;tick++){
      simulation.advance(1/fps);const rendered=simulation.render()[0].pose;
      const expected=261*Math.max(0,tick/fps-.025);
      close(rendered.x,start.x+Math.cos(start.angle)*expected);close(rendered.y,start.y+Math.sin(start.angle)*expected);
      if(previous&&tick>=Math.ceil(.025*fps)+2)close(Math.hypot(rendered.x-previous.x,rendered.y-previous.y),261/fps);
      previous={...rendered};
    }
    close(runner.pose.speed,261);close(Math.hypot(runner.pose.x-start.x,runner.pose.y-start.y),261);
  }
});
test("el temps acumulat és limitat i es descarta el residu en reprendre",()=>{
  const track=T.createTrack(),runner=P.createRunner(track);runner.input={throttle:1,steer:0};
  const simulation=P.createSimulation(track,[runner]);close(simulation.advance(30),.1);
  assert(runner.pose.speed<=12);simulation.advance(.012);simulation.resetFrame();
  close(simulation.render()[0].pose.x,runner.pose.x);close(simulation.advance(.013),.1);
  close(simulation.advance(.012),.125);
  P.resetControls(runner);assert.deepEqual(runner.controls,{throttle:0,steer:0});assert.deepEqual(runner.input,{throttle:0,steer:0});
});
test("direcció i pedals responen de seguida i s'apropen suaument a l'ordre",()=>{
  const track=T.createTrack(),runner=P.createRunner(track);runner.pose.speed=120;P.resetControls(runner);
  const start=runner.pose.angle;P.move(track,runner,{throttle:1,steer:1},.025,.025);
  assert(runner.controls.steer>.4&&runner.controls.steer<.6);assert(runner.pose.angle>start&&runner.pose.angle-start<3.9*.025);
  assert(runner.controls.throttle>.7&&runner.controls.throttle<1);
  for(let i=0;i<3;i++)P.move(track,runner,{throttle:1,steer:1},.025,.05+i*.025);
  assert(runner.controls.steer>.94);assert(runner.controls.throttle>.99);
  const before=runner.pose.speed;P.move(track,runner,{throttle:-1,steer:0},.025,.125);
  assert(runner.pose.speed<before);assert(runner.controls.steer>0&&runner.controls.steer<.6);
});
test("en deixar el gas el filtre no anul·la el fregament ni manté una ordre residual",()=>{
  const track=T.createTrack(),runner=P.createRunner(track);runner.pose.speed=150;
  P.move(track,runner,{throttle:1,steer:0},.025,.025);let previous=runner.pose.speed;
  for(let i=1;i<=20;i++){P.move(track,runner,{throttle:0,steer:0},.025,i*.025);assert(runner.pose.speed<previous);previous=runner.pose.speed;}
  assert.equal(runner.controls.throttle,0);assert(runner.pose.speed<125);
});
test("angles 359°→0°: interpolació curta, també a la xarxa",()=>{
  const a={x:0,y:0,angle:359*Math.PI/180,speed:261},b={x:10,y:0,angle:Math.PI/180,speed:261};
  close(P.angleDiff(V.blend(a,b,.5).angle,0),0);
  const view=V.createNetworkView(),runner=P.serialize(P.createRunner(T.createTrack()));
  view.push([{...runner,pose:a}],0,0);view.push([{...runner,pose:b}],.1,.1);
  const pose=view.render("remote",.125,.025)[0].pose;close(P.angleDiff(pose.angle,0),0);
});
test("un empat de controls conserva l'ordre anterior i no reinicia el bonus",()=>{
  const track=T.createTrack(),runners=[1,2,3,4].map(number=>P.createRunner(track,{id:String(number),number,bot:number>1}));
  const assistance=P.createSoloAssistance(runners,"1");
  runners[1].race.nextPass=1;R.registerFinishes(runners);assistance.update(.1);
  runners[0].race.nextPass=1;
  for(let i=0;i<40;i++){R.registerFinishes(runners);assistance.update(.025);assert.equal(R.standings(runners)[0].id,"2");}
  close(runners[0].speedAssist.limit,274.05);assert.equal(runners[0].speedAssist.transition,1);
});
test("contacte humà sostingut: sense teletransportar ni empènyer el kart",()=>{
  const track=T.createTrack(),runner=P.createRunner(track),o=track.obstacles.find(o=>o.type!=="xocolata");
  runner.pose={x:o.x-o.radius-10.01,y:o.y,angle:0,speed:0};const start={...runner.pose};
  for(let i=1;i<=240;i++){P.move(track,runner,{throttle:1,steer:0},.025,i*.025);assert(Math.hypot(runner.pose.x-start.x,runner.pose.y-start.y)<.02);}
  assert.equal(runner.recoveries,0);assert(runner.blocked);assert.equal(runner.race.laps,0);
});
test("l'impacte ràpid acaba al contacte segur sense deixar un buit ni avançar a salts després",()=>{
  const track=T.createTrack(),runner=P.createRunner(track),o=track.obstacles.find(o=>o.type!=="xocolata");
  runner.pose={x:o.x-o.radius-12,y:o.y,angle:0,speed:261};const start={...runner.pose};
  P.move(track,runner,{throttle:1,steer:0},.025,.025);assert(runner.blocked);assert.equal(runner.pose.speed,0);
  assert(runner.pose.x-start.x>1.99);assert(runner.pose.x<o.x-o.radius-10);
  const contact={...runner.pose};
  for(let i=1;i<=200;i++)P.move(track,runner,{throttle:1,steer:0},.025,i*.025);
  assert(Math.hypot(runner.pose.x-contact.x,runner.pose.y-contact.y)<.01);assert.equal(runner.recoveries,0);
});
test("interpolació remota contínua entre snapshots i correcció local gradual",()=>{
  const view=V.createNetworkView(),runner=P.serialize(P.createRunner(T.createTrack()));
  function push(time,x){view.push([{...runner,id:"local",pose:{x,y:0,angle:0,speed:261}},{...runner,id:"remote",pose:{x,y:5,angle:0,speed:261}}],time,time);}
  for(let i=0;i<=8;i++)push(i*.025,i*.025*261);
  const original=JSON.stringify(runner),first=view.render("local",.2,.01).map(r=>({...r.pose}));
  const second=view.render("local",.208333333,.008333333).map(r=>({...r.pose}));
  close(second[1].x-first[1].x,261*.008333333,1e-6);assert(second[0].x>first[0].x);
  const before=second[0].x;push(.225,.225*261+15);const corrected=view.render("local",.225,.008333333)[0].pose;
  assert(corrected.x-before<15);assert.equal(JSON.stringify(runner),original);
  view.push([{...runner,pose:{x:999,y:999,angle:0,speed:0}}],0,1);
  assert(view.render("local",.23,.005)[0].pose.x<999);
});
test("paquets amb jitter no inverteixen el rellotge ni el moviment dels rivals",()=>{
  const view=V.createNetworkView(),runner=P.serialize(P.createRunner(T.createTrack()));
  let packet=0,previous=null;
  for(let frame=0;frame<120;frame++){
    const now=frame/120;
    while(packet<38&&packet*.025+(packet%3)*.008<=now){
      const time=packet*.025;view.push([{...runner,pose:{x:time*261,y:0,angle:0,speed:261}}],time,now);packet++;
    }
    const rendered=view.render("other",now,1/120)[0];if(!rendered)continue;
    if(previous!==null){assert(rendered.pose.x>=previous-1e-8);assert(rendered.pose.x-previous<4);}
    previous=rendered.pose.x;
  }
});
