"use strict";
const assert=require("node:assert/strict");
const {createGameServer}=require("../server.js");
const {startBrowser,delay}=require("./game-harness.cjs");
async function run(){
  const game=createGameServer();await new Promise((resolve)=>game.server.listen(0,"127.0.0.1",resolve));let browser;
  try{
    browser=await startBrowser();const base=`http://127.0.0.1:${game.server.address().port}`,a=await browser.page(base),pages=[a];
    assert.equal(await a.evaluate("document.documentElement.lang"),"ca");
    assert.equal(await a.evaluate("document.getElementById('app-notice').innerText"),"");
    await a.screenshot("browser-home");await a.click("solo-button");
    await a.evaluate("document.querySelector('[data-choice=ona]').click()");await a.click("selection-next");await a.evaluate("document.querySelector('[data-choice=basto]').click()");
    let state=await a.evaluate("TinyRacersApp.getState()");assert.equal(state.characterId,"ona");assert.equal(state.carId,"basto");
    await a.screenshot("browser-selections");await a.click("selection-back");
    assert.equal(await a.evaluate("document.querySelector('#character-options [aria-pressed=true]').dataset.choice"),"ona");await a.click("selection-next");await a.click("selection-next");
    for(const env of ["galetes","xocolata","llaminadures"]){await a.evaluate(`document.querySelector('[data-choice=${env}]').click()`);assert.equal(await a.evaluate("TinyRacersApp.getState().environment"),env);}
    const oldSeed=await a.evaluate("TinyRacersApp.getState().seed");await a.click("variant-button");assert.notEqual(await a.evaluate("TinyRacersApp.getState().seed"),oldSeed);await a.screenshot("browser-track");
    await a.click("selection-next");await a.waitFor("TinyRacersApp.getState().phase==='countdown'");
    const grid=await a.evaluate("TinyRacersApp.getState().runners.map(r=>r.pose)");
    await a.call("Input.dispatchKeyEvent",{type:"keyDown",code:"KeyW",key:"w"});await delay(500);
    assert.deepEqual(await a.evaluate("TinyRacersApp.getState().runners.map(r=>r.pose)"),grid);
    await a.call("Input.dispatchKeyEvent",{type:"keyUp",code:"KeyW",key:"w"});await a.waitFor("TinyRacersApp.getState().phase==='racing'",5000);
    await a.call("Input.dispatchKeyEvent",{type:"keyDown",code:"KeyW",key:"w"});await delay(700);await a.call("Input.dispatchKeyEvent",{type:"keyUp",code:"KeyW",key:"w"});
    state=await a.evaluate("TinyRacersApp.getState()");assert(state.runners[0].pose.x>grid[0].x+10);assert.equal(state.runners.length,4);assert.equal(state.runners[0].characterId,"ona");assert.equal(state.runners[0].carId,"basto");
    const geometry=await a.evaluate("(()=>{const m=document.getElementById('minimap-panel').getBoundingClientRect(),s=document.querySelector('.game-stage').getBoundingClientRect();return {bottom:s.bottom-m.bottom,right:s.right-m.right,legend:document.querySelectorAll('#map-legend li').length,pixels:new Set(document.getElementById('minimap').getContext('2d').getImageData(0,0,290,220).data).size}})()");
    assert(geometry.bottom<20&&geometry.right<20);assert.equal(geometry.legend,4);assert(geometry.pixels>20);
    const realMarkers=await a.evaluate(`(()=>{
      const state=TinyRacersApp.getState(),track=TinyRacersTrack.createTrack(state.trackChoice.environment,state.trackChoice.seed),canvas=document.createElement("canvas");canvas.width=290;canvas.height=220;
      const ctx=canvas.getContext("2d"),arcs=[],original=ctx.arc.bind(ctx);ctx.arc=(...args)=>{arcs.push(args);return original(...args);};
      TinyRacersRenderer3D.map(canvas,track,state.runners,state.localId);
      const scale=Math.min(260/track.width,188/track.height),ox=(290-track.width*scale)/2,oy=(220-track.height*scale)/2;
      return state.runners.every(r=>arcs.some(([x,y])=>Math.abs(x-(ox+r.pose.x*scale))<.01&&Math.abs(y-(oy+r.pose.y*scale))<.01));
    })()`);
    assert(realMarkers,"El minimapa ha de dibuixar cada posició real, fins i tot amb etiquetes separades.");await a.screenshot("browser-race");
    console.log("OK Chrome real: menú, seleccions independents, variants, sortida, conducció, WebGL i minimapa.");
    if(process.argv.includes("--full-race")){
      await a.evaluate(`(()=>{
        const state=TinyRacersApp.getState(),track=TinyRacersTrack.createTrack(state.trackChoice.environment,state.trackChoice.seed);
        let duty=0,held=new Set(),control={blocked:false,escape:0};
        function drive(){
          const state=TinyRacersApp.getState();
          if(state.screen!=="race"){for(const code of held)window.dispatchEvent(new KeyboardEvent("keyup",{code,bubbles:true}));return;}
          if(state.phase==="racing"){
            const me=state.runners.find(r=>r.id===state.localId),command=TinyRacersPhysics.botInput(track,{...me,...control}),next=new Set();
            if(command.throttle>.1)next.add("KeyW");else if(command.throttle<-.1)next.add("KeyS");
            duty+=Math.abs(command.steer);
            if(duty>=1){duty-=1;next.add(command.steer>0?"KeyD":"KeyA");}
            for(const code of held)if(!next.has(code))window.dispatchEvent(new KeyboardEvent("keyup",{code,bubbles:true}));
            for(const code of next)if(!held.has(code))window.dispatchEvent(new KeyboardEvent("keydown",{code,bubbles:true}));
            held=next;
          }
          requestAnimationFrame(drive);
        }document.getElementById("game").focus();requestAnimationFrame(drive);
      })()`);
      for(let elapsed=0;elapsed<210;elapsed+=10){
        await delay(10000);const progress=await a.evaluate("TinyRacersApp.getState()");console.log("Chrome cursa:",JSON.stringify({elapsed:progress.elapsed,phase:progress.phase,laps:progress.runners.map(r=>r.race.laps)}));if(progress.screen==="results")break;
      }
      await a.waitFor("TinyRacersApp.getState().screen==='results'");
      const final=await a.evaluate("TinyRacersApp.getState()");
      assert(final.runners.every((r)=>r.race.laps===3),"El jugador amb controls de teclat i els tres bots han de completar la cursa.");
      await a.screenshot("browser-results");console.log("OK Chrome real: cursa completa de tres voltes amb controls de teclat automatitzats.");
      await a.click("results-menu");
    }else await a.click("race-menu");
    await a.click("group-button");await a.evaluate("document.getElementById('player-name').value='Núria'");await a.click("create-room");await a.waitFor("TinyRacersApp.getState().screen==='lobby'");
    const code=await a.evaluate("document.getElementById('room-code').textContent");
    for(const name of ["Berta","Clàudia","Dídac"]){const p=await browser.page(base);pages.push(p);await p.click("group-button");await p.evaluate(`document.getElementById('player-name').value=${JSON.stringify(name)};document.getElementById('join-code').value=${JSON.stringify(code)}`);await p.click("join-room");await p.waitFor("TinyRacersApp.getState().screen==='lobby'");}
    await a.waitFor("document.querySelectorAll('#participants li').length===4");
    const fifth=await browser.page(base);pages.push(fifth);await fifth.click("group-button");await fifth.evaluate(`document.getElementById('join-code').value=${JSON.stringify(code)}`);await fifth.click("join-room");await fifth.waitFor("document.getElementById('app-notice').innerText.includes('quatre persones')");
    await a.select("lobby-environment","xocolata");
    const selectedSeed=await a.evaluate("TinyRacersNetwork.room.trackChoice.seed");
    await pages[1].waitFor(`TinyRacersNetwork.room.trackChoice.seed===${selectedSeed}`);
    const characters=["nora","roc","ona","pol"],cars=["basto","cupcake","gominola","galeta"];
    for(let i=0;i<4;i++){await pages[i].select("lobby-character",characters[i]);await pages[i].select("lobby-car",cars[i]);await pages[i].waitFor(`TinyRacersNetwork.room.players.find(p=>p.id===TinyRacersNetwork.playerId).carId===${JSON.stringify(cars[i])}`);await pages[i].click("ready-button");}
    await a.waitFor("!document.getElementById('start-room').disabled");
    await pages[1].select("lobby-car","galeta");await a.waitFor("document.getElementById('start-room').disabled");await pages[1].click("ready-button");await a.waitFor("!document.getElementById('start-room').disabled");
    await a.screenshot("browser-lobby");await a.click("start-room");
    for(const p of pages.slice(0,4))await p.waitFor("TinyRacersApp.getState().screen==='race'");
    const expected=await a.evaluate("TinyRacersNetwork.room.runners.map(r=>[r.number,r.characterId,r.carId])");
    for(const p of pages.slice(0,4)){assert.deepEqual(await p.evaluate("TinyRacersNetwork.room.runners.map(r=>[r.number,r.characterId,r.carId])"),expected);await p.waitFor("document.querySelectorAll('#map-legend li').length===4");}
    await a.screenshot("browser-multiplayer");
    for(const p of pages){assert.deepEqual(p.errors,[]);assert.deepEqual(p.failedRequests,[]);}
    console.log("OK Chrome real: quatre pàgines, preparació, cinquena rebutjada, canvi de selecció, circuit compartit i quatre karts al minimapa. Sense errors de consola o recursos.");
    await a.click("race-menu");await pages[1].waitFor("TinyRacersNetwork.room.hostId===TinyRacersNetwork.playerId");
  }finally{if(browser)await browser.close();await game.close();}
}
run().catch((error)=>{console.error(error);process.exitCode=1;});
