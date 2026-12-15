"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path");
const {createGameServer}=require("../server.js"),{startBrowser,delay}=require("./game-harness.cjs");
const {probeScript,metrics}=require("./smooth-probe.cjs"),{keyboardDriver}=require("./driving.cjs");
async function solo(page,fps){
  await page.click("solo-button");await page.click("selection-next");await page.click("selection-next");
  await page.evaluate("Math.random=()=>0;document.querySelector('[data-choice=galetes]').click()");await page.click("selection-next");await page.waitFor("TinyRacersApp.getState().phase==='racing'");
  await page.evaluate("__smooth.active=true");await page.evaluate(keyboardDriver());const builds=await page.evaluate("__smooth.trackBuilds");
  await delay(14500);
  const frames=await page.evaluate("__smooth.frames"),state=await page.evaluate("TinyRacersApp.getState()"),report=await page.evaluate("__drivingReport");
  const result={mode:"solo",fps,...metrics(frames),laps:state.runners[0].race.laps,rankChanges:report.rankChanges.length};
  assert.equal(await page.evaluate("__smooth.trackBuilds"),builds);assert(result.laps>=1);assert(result.duplicateRate<.01);assert.equal(result.blocked,0);assert(result.peakSpeed>=260);
  assert(result.maxCameraSpeed<650);assert(frames.some(f=>f.camera.x%1!==0&&f.camera.y%1!==0));
  assert(report.rankChanges.some((r,i)=>i&&r.rank>report.rankChanges[i-1].rank));assert(report.rankChanges.some((r,i)=>i&&r.rank<report.rankChanges[i-1].rank));
  // Blur pauses the simulation, clears held keys and leaves no time to catch up.
  await page.evaluate("__stopDriver=true");await delay(60);await page.evaluate("window.dispatchEvent(new Event('blur'))");
  const before=await page.evaluate("TinyRacersApp.getState()");await delay(350);const paused=await page.evaluate("TinyRacersApp.getState()");assert.equal(paused.elapsed,before.elapsed);
  await page.evaluate("window.dispatchEvent(new Event('focus'))");await delay(100);const resumed=await page.evaluate("TinyRacersApp.getState()");
  assert(resumed.elapsed-paused.elapsed<.15);assert(resumed.runners[0].pose.speed<=paused.runners[0].pose.speed);
  // Approach a solid with ordinary keyboard input; never move the kart directly.
  await page.evaluate(`(()=>{
    const state=TinyRacersApp.getState(),track=TinyRacersTrack.createTrack(state.trackChoice.environment,state.trackChoice.seed);
    const along=track.nearest(state.runners[0].pose).along;
    const obstacle=track.obstacles.filter(o=>o.type!=='xocolata').sort((a,b)=>(a.distance-along+track.length)%track.length-(b.distance-along+track.length)%track.length)[0];
    let duty=0,held=new Set();window.__contact=null;
    function keys(next){for(const code of held)if(!next.has(code))window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}));for(const code of next)if(!held.has(code))window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));held=next;}
    function drive(){
      const state=TinyRacersApp.getState(),me=state.runners[0],last=__smooth.frames.at(-1),near=track.nearest(me.pose);
      if(last?.blocked){keys(new Set(['KeyW']));window.__contact={pose:{...me.pose},time:state.elapsed,recoveries:last.recoveries};return;}
      const ahead=(obstacle.distance-near.along+track.length)%track.length;
      const target=ahead<100?obstacle:track.pointAt(near.along+65);
      const error=TinyRacersPhysics.angleDiff(Math.atan2(target.y-me.pose.y,target.x-me.pose.x),me.pose.angle),steer=Math.max(-1,Math.min(1,error*1.9));
      const next=new Set([me.pose.speed>180?'KeyS':'KeyW']);duty+=Math.abs(steer);if(duty>=1){duty--;next.add(steer>0?'KeyD':'KeyA');}keys(next);requestAnimationFrame(drive);
    }document.getElementById('game').focus();requestAnimationFrame(drive);
  })()`);
  await page.waitFor("Boolean(__contact)",18000);await delay(3200);
  const contact=await page.evaluate("__contact"),after=await page.evaluate("TinyRacersApp.getState().runners[0]");
  result.contactDrift=Math.hypot(after.pose.x-contact.pose.x,after.pose.y-contact.pose.y);
  await fs.writeFile(path.join(__dirname,"../.tmp/smooth-contact-"+fps+".json"),JSON.stringify({result,contact,after,frames:await page.evaluate("__smooth.frames.slice(-450)")}));
  assert(result.contactDrift<.25,JSON.stringify({drift:result.contactDrift,contact,after}));
  assert.equal(await page.evaluate("__smooth.frames.at(-1).recoveries"),contact.recoveries);
  await page.screenshot("smooth-solo-"+fps);return result;
}
async function online(browser,url,fps){
  const a=await browser.page(url,{initScript:probeScript(fps)}),b=await browser.page(url,{initScript:probeScript(fps)});
  try{
    await a.click("group-button");await a.click("create-room");await a.waitFor("TinyRacersNetwork.room?.phase==='lobby'");const code=await a.evaluate("TinyRacersNetwork.room.code");
    await b.click("group-button");await b.evaluate(`document.getElementById('join-code').value=${JSON.stringify(code)}`);await b.click("join-room");await b.waitFor("TinyRacersNetwork.room?.phase==='lobby'");
    await a.evaluate("TinyRacersNetwork.track('galetes',1)");await b.waitFor("TinyRacersNetwork.room.trackChoice.seed===1");
    for(const page of [a,b])await page.click("ready-button");await a.waitFor("!document.getElementById('start-room').disabled");await a.click("start-room");
    for(const page of [a,b]){
      await page.waitFor("TinyRacersApp.getState().phase==='racing'");
      await page.evaluate(`(()=>{
        const network=TinyRacersNetwork,send=network.input,choice=network.room.trackChoice,track=TinyRacersTrack.createTrack(choice.environment,choice.seed);
        network.input=()=>{const room=network.room,me=room?.runners.find(r=>r.id===network.playerId);if(room?.phase==='racing'&&me&&!me.race.finished)send(TinyRacersPhysics.botInput(track,{...me,blocked:false,escape:0}));};
        window.__networkSend=send;window.__networkTimer=setInterval(()=>network.input(),25);__smooth.active=true;
      })()`);
    }
    await delay(14500);const frames=await a.evaluate("__smooth.frames"),state=await a.evaluate("TinyRacersApp.getState()"),remoteId=state.runners.find(r=>r.id!==state.localId).id;
    const local=metrics(frames.slice(15)),remote=metrics(frames.slice(15).map(f=>({...f,pose:f.runners.find(r=>r.id===remoteId).pose})));
    await fs.writeFile(path.join(__dirname,"../.tmp/smooth-online-"+fps+".json"),JSON.stringify({frames,state,local,remote}));
    assert(local.duplicateRate<.02,JSON.stringify(local));assert(remote.duplicateRate<.02,JSON.stringify(remote));
    assert(state.runners.every(r=>r.pose.speed<=261&&r.speedAssist===undefined));assert(state.runners.every(r=>r.race.laps>=1));
    await a.evaluate("clearInterval(__networkTimer);TinyRacersNetwork.input=__networkSend;window.dispatchEvent(new Event('blur'))");
    const pausedAt=await a.evaluate("TinyRacersApp.getState().elapsed");await delay(350);
    assert((await a.evaluate("TinyRacersApp.getState().elapsed"))>pausedAt+.2);
    await a.evaluate("window.dispatchEvent(new Event('focus'))");await delay(100);
    const resumed=await a.evaluate("(()=>{const s=TinyRacersApp.getState();return {actual:s.runners.find(r=>r.id===s.localId).pose,display:__smooth.frames.at(-1).pose};})()");
    const resumeError=Math.hypot(resumed.actual.x-resumed.display.x,resumed.actual.y-resumed.display.y);assert(resumeError<35);
    for(const page of [a,b]){assert.deepEqual(page.errors,[]);assert.deepEqual(page.failedRequests,[]);}await a.screenshot("smooth-online-"+fps);
    return {mode:"online",fps,local,remote,laps:state.runners.map(r=>r.race.laps),resumeError};
  }finally{await a.close();await b.close();}
}
async function run(){
  const game=createGameServer();await new Promise(r=>game.server.listen(0,"127.0.0.1",r));let browser;const report=[];
  try{browser=await startBrowser();const url="http://127.0.0.1:"+game.server.address().port;
    const selected=process.argv.find(arg=>arg.startsWith("--fps="));
    for(const fps of selected?[Number(selected.slice(6))]:[30,60,120]){
      if(!process.argv.includes("--online-only")){
      const page=await browser.page(url,{initScript:probeScript(fps)});
      try{const result=await solo(page,fps);assert.deepEqual(page.errors,[]);assert.deepEqual(page.failedRequests,[]);report.push(result);console.log(JSON.stringify(result));}finally{await page.close();}
      }
      if(!process.argv.includes("--solo-only")){const result=await online(browser,url,fps);report.push(result);console.log(JSON.stringify(result));}
    }
    const destination=process.argv.length>2?"smooth-browser-focused.json":"smooth-browser.json";
    await fs.writeFile(path.join(__dirname,"../.tmp/"+destination),JSON.stringify({cadence:"RAF sintètic lligat al rellotge real; no és una pantalla física de 120 Hz",report},null,2));
  }finally{if(browser)await browser.close();await game.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
