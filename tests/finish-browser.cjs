"use strict";
const assert=require("node:assert/strict");
const {createGameServer}=require("../server.js");
const {startBrowser,delay}=require("./game-harness.cjs");
const {keyboardDriver}=require("./driving.cjs");
const balance="TinyRacersWallet.create(localStorage).balance().balance";
const animationObserver=`(()=>{
 window.__celebrationCount=0;let active=false;
 const container=document.getElementById("reward-celebration");
 new MutationObserver(()=>{const next=container.classList.contains("is-celebrating");if(next&&!active)window.__celebrationCount++;active=next;}).observe(container,{attributes:true,attributeFilter:["class"]});
})()`;
async function setup(page){
  await page.click("solo-button");await page.click("selection-next");await page.click("selection-next");
  await page.evaluate("Math.random=()=>0");await page.evaluate("document.querySelector('[data-choice=galetes]').click()");
  await page.click("selection-next");await page.waitFor("TinyRacersApp.getState().phase==='countdown'");
}
async function run(){
 const game=createGameServer();await new Promise(r=>game.server.listen(0,"127.0.0.1",r));let browser;
 try{
  browser=await startBrowser();const url="http://127.0.0.1:"+game.server.address().port,page=await browser.page(url);
  await page.evaluate(animationObserver);assert.equal(await page.evaluate(balance),0);let expectedBalance=0;
  for(const [index,startDelay]of [0,20].entries()){
   await setup(page);
   const reset=await page.evaluate("TinyRacersApp.getState()");
   assert.equal(reset.elapsed,0);assert(reset.runners.every(r=>r.race.laps===0&&r.race.nextPass===0&&!r.race.finished&&r.race.finishTime===null&&r.race.finishPosition===null));
   assert(reset.runners.every(r=>r.speedAssist.limit===261&&r.speedAssist.target===1));
   assert.equal(await page.evaluate("document.getElementById('results-body').children.length"),0);
   assert.equal(await page.evaluate("document.getElementById('arrival-notice').hidden"),true);
   await page.evaluate(keyboardDriver({delay:startDelay}));
   let checkedFreeze=false;
   for(let second=0;second<175;second+=5){
    await delay(5000);const report=await page.evaluate("window.__drivingReport");
    console.log("Conducció 2D "+(index?"després":"primer")+":",JSON.stringify({elapsed:report.elapsed,laps:report.laps,pass:report.nextPass,arrival:report.arrival&&{position:report.arrival.position,time:report.arrival.time}}));
    if(report.arrival&&!checkedFreeze){
     if(index===0){
      await page.waitFor("!document.getElementById('arrival-notice').hidden");
      assert.match(await page.evaluate("document.getElementById('arrival-notice').innerText"),/Has acabat!/);
     }
     const frozen=await page.evaluate("TinyRacersApp.getState().runners[0]");
     await page.evaluate("window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}));window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD',bubbles:true}))");
     await delay(500);const after=await page.evaluate("TinyRacersApp.getState().runners[0]");
     assert.deepEqual(after.pose,frozen.pose);assert.deepEqual(after.race,frozen.race);
     assert.deepEqual(after.speedAssist,frozen.speedAssist);
     await page.screenshot(index?"2d-arribada-despres":"2d-arribada-primer");checkedFreeze=true;
    }
    if(await page.evaluate("TinyRacersApp.getState().screen==='results'"))break;
   }
   const state=await page.evaluate("TinyRacersApp.getState()"),report=await page.evaluate("window.__drivingReport");
   assert.equal(state.screen,"results");assert.equal(state.runners[0].race.finished,true);
   assert.equal(report.arrivalCount,1);assert.equal(report.arrival.wraps,4);
   assert(report.bonusBoundsValid);
   if(!index){
    assert(report.rankChanges.some((r,i)=>i&&r.rank>report.rankChanges[i-1].rank));
    assert(report.rankChanges.some((r,i)=>i&&r.rank<report.rankChanges[i-1].rank));
    console.log("OK ajuda: canvis reals de posició en tots dos sentits, límits sempre acotats.");
   }
   assert.deepEqual(report.transitions.map(t=>t.laps),[0,1,2,3]);
   assert.deepEqual(report.transitions.slice(0,3).map(t=>t.hud.replaceAll(" ","")),["1/3","2/3","3/3"]);
   assert.equal(state.runners[0].race.finishTime,report.arrival.time);assert.equal(state.runners[0].race.finishPosition,report.arrival.position);
   if(index){assert(report.arrival.position>1);assert(report.arrival.otherFinished>0);}
   const won=report.arrival.position===1;expectedBalance+=won?100:0;
   await page.waitFor(balance+"==="+expectedBalance);
   if(won){
    assert.equal(await page.evaluate("document.getElementById('victory-reward').hidden"),false);
    assert.equal(await page.evaluate("document.getElementById('reward-amount').textContent"),"+100 monedes");
    assert.equal(await page.evaluate("window.__celebrationCount"),1);
    await page.evaluate(`(async()=>{
      const s=TinyRacersApp.getState(),saved=JSON.parse(localStorage.getItem(TinyRacersWallet.STORAGE_KEY)),standings=TinyRacersRace.standings(s.runners).map((r,i)=>({...r,position:i+1}));
      const result={id:saved.awarded[0],status:"finished",winner:s.localId,standings};
      const wallet=TinyRacersWallet.create(localStorage,navigator.locks);
      await Promise.all([wallet.claim(result,s.localId,"solo"),wallet.claim(result,s.localId,"solo")]);
    })()`);
    assert.equal(await page.evaluate(balance),expectedBalance);
   }else{
    assert.equal(await page.evaluate("document.getElementById('victory-reward').hidden"),true);
    assert.equal(await page.evaluate("window.__celebrationCount"),0);
   }
   await page.screenshot(index?"2d-resultats-despres":"2d-premi-victoria");
   console.log("OK Chrome real: tres voltes, posició "+report.arrival.position+(won?", +100 monedes una sola vegada":", sense premi")+".");
   if(!index){
    await page.click("replay-button");await page.click("selection-next");await page.click("selection-next");await page.click("selection-next");
    const restarted=await page.evaluate("TinyRacersApp.getState()");
    assert.equal(restarted.elapsed,0);assert(restarted.runners.every(r=>r.race.laps===0&&!r.race.finished));
    assert(restarted.runners.every(r=>r.speedAssist.limit===261&&r.speedAssist.target===1));
    assert.equal(await page.evaluate(balance),expectedBalance);await page.click("race-menu");
    await page.call("Page.reload");await page.waitFor("Boolean(window.TinyRacersApp)");
    assert.equal(await page.evaluate(balance),expectedBalance);assert.match(await page.evaluate("document.getElementById('menu-balance').textContent"),new RegExp(String(expectedBalance)));
    await page.evaluate(animationObserver);
   }else await page.click("results-menu");
  }
  assert.deepEqual(page.errors,[]);assert.deepEqual(page.failedRequests,[]);
  console.log("OK Chrome real: derrota, reinici, abandonament del reinici i recàrrega sense duplicar monedes.");

  // Independent storage contexts model separate browsers/devices for the online prize.
  const second=await browser.page(url,{isolated:true});
  for(const p of [page,second]){
   await p.call("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
   await p.evaluate(animationObserver);
  }
  await page.evaluate(`(()=>{
    const Native=window.WebSocket;
    window.WebSocket=class extends Native{
      constructor(...args){super(...args);window.__testSocket=this;this.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.type==="state"&&m.room.phase==="finished")window.__finalMessage=e.data;});}
    };
  })()`);
  await page.click("group-button");await page.click("create-room");await page.waitFor("TinyRacersApp.getState().screen==='lobby'");
  const code=await page.evaluate("TinyRacersNetwork.room.code");
  await second.click("group-button");await second.evaluate(`document.getElementById("join-code").value=${JSON.stringify(code)}`);await second.click("join-room");
  await second.waitFor("TinyRacersApp.getState().screen==='lobby'");
  await page.select("lobby-environment","port");await page.waitFor("TinyRacersNetwork.room.trackChoice.environment==='port'");
  await second.waitFor("TinyRacersNetwork.room.trackChoice.environment==='port'");
  await page.click("ready-button");await second.click("ready-button");await page.waitFor("!document.getElementById('start-room').disabled");await page.click("start-room");
  for(const p of [page,second]){
   await p.waitFor("TinyRacersApp.getState().screen==='race'");
   await p.evaluate(`(()=>{
     const network=TinyRacersNetwork,send=network.input,choice=network.room.trackChoice,track=TinyRacersTrack.createTrack(choice.environment,choice.seed);
     const drive=()=>{
       const room=network.room;
       if(!room||room.phase!=="racing")return;
       const me=room.runners.find(r=>r.id===network.playerId);
       if(me&&!me.race.finished)send(TinyRacersPhysics.botInput(track,{...me,blocked:false,escape:0}));
     };
     network.input=drive;
     const timer=setInterval(()=>{if(network.room?.phase==="finished"){clearInterval(timer);network.input=send;}else drive();},10);
   })()`);
  }
  await page.waitFor("TinyRacersApp.getState().screen==='results'",90000);await second.waitFor("TinyRacersApp.getState().screen==='results'");
  const canonical=await page.evaluate("TinyRacersNetwork.room.result");
  assert.deepEqual(await second.evaluate("TinyRacersNetwork.room.result"),canonical);
  const aId=await page.evaluate("TinyRacersNetwork.playerId"),bId=await second.evaluate("TinyRacersNetwork.playerId");
  const aBalance=expectedBalance+(canonical.winner===aId?100:0),bBalance=canonical.winner===bId?100:0;
  await page.waitFor(balance+"==="+aBalance);await second.waitFor(balance+"==="+bBalance);
  assert.equal(aBalance+bBalance,expectedBalance+100);
  assert(canonical.standings.every(r=>r.speedAssist===undefined));
  assert.equal(await page.evaluate("window.__celebrationCount"),0);assert.equal(await second.evaluate("window.__celebrationCount"),0);
  await page.evaluate("window.__testSocket.dispatchEvent(new MessageEvent('message',{data:window.__finalMessage}));window.__testSocket.dispatchEvent(new MessageEvent('message',{data:window.__finalMessage}))");
  await delay(100);assert.equal(await page.evaluate(balance),aBalance);assert.equal(await second.evaluate(balance),bBalance);
  await page.screenshot("2d-premi-multijugador");
  for(const [p,expected]of [[page,aBalance],[second,bBalance]]){
    assert.deepEqual(p.errors,[]);assert.deepEqual(p.failedRequests,[]);
    await p.call("Page.reload");await p.waitFor("Boolean(window.TinyRacersApp)");assert.equal(await p.evaluate(balance),expected);
  }
  console.log("OK Chrome real: confirmació multijugador, premi només al guanyador, missatges repetits i recàrrega sense duplicats; moviment reduït sense animació.");
 }finally{if(browser)await browser.close();await game.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
