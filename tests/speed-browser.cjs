"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path");
const {createGameServer}=require("../server.js"),{startBrowser}=require("./game-harness.cjs");
const P=require("../js/physics.js");
async function run(){
  // Real wall-clock play, including the authoritative server. No timeScale override.
  const game=createGameServer();await new Promise(r=>game.server.listen(0,"127.0.0.1",r));let browser;
  try{
    browser=await startBrowser();const url="http://127.0.0.1:"+game.server.address().port,page=await browser.page(url);
    await page.click("solo-button");await page.click("selection-next");await page.click("selection-next");
    await page.evaluate("Math.random=()=>0;document.querySelector('[data-choice=galetes]').click()");
    await page.click("selection-next");await page.waitFor("TinyRacersApp.getState().phase==='racing'");
    await page.evaluate(`(()=>{
      const start=TinyRacersApp.getState(),origin=start.runners[0].pose,wallStart=performance.now();
      let previous={distance:0,elapsed:start.elapsed,wall:wallStart},maxSpeed=0,bonusBoundsValid=true;
      window.__straight=null;
      function sample(){
        const state=TinyRacersApp.getState(),pose=state.runners[0].pose;
        bonusBoundsValid&&=pose.speed<=(state.runners[0].speedAssist?.limit??TinyRacersPhysics.settings.maxSpeed)+1e-8;
        const distance=Math.hypot(pose.x-origin.x,pose.y-origin.y),wall=performance.now();maxSpeed=Math.max(maxSpeed,pose.speed);
        if(distance>=300){
          const fraction=(300-previous.distance)/(distance-previous.distance);
          window.__straight={distance:300,seconds:previous.elapsed+(state.elapsed-previous.elapsed)*fraction-start.elapsed,wallSeconds:(previous.wall+(wall-previous.wall)*fraction-wallStart)/1000,maxSpeed,bonusBoundsValid,yDeviation:Math.abs(pose.y-origin.y),settings:TinyRacersPhysics.settings};
          window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true}));return;
        }
        previous={distance,elapsed:state.elapsed,wall};requestAnimationFrame(sample);
      }
      document.getElementById('game').focus();
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}));requestAnimationFrame(sample);
    })()`);
    await page.waitFor("Boolean(window.__straight)",10000);
    const straight=await page.evaluate("window.__straight");assert(straight.yDeviation<2);assert(straight.maxSpeed>=P.settings.maxSpeed&&straight.maxSpeed<=P.settings.maxSpeed*1.15);assert(straight.bonusBoundsValid);
    assert(Math.abs(straight.wallSeconds-straight.seconds)<.15,"La simulació ha de seguir el rellotge real.");
    const baseline=process.argv.includes("--baseline"),destination=path.join(__dirname,"../.tmp/straight-"+(baseline?"before":"after")+"-browser.json");
    await fs.writeFile(destination,JSON.stringify(straight,null,2));
    console.log("RECTA REAL 300 unitats des de repòs:",JSON.stringify(straight));
    await page.screenshot(baseline?"arcade-abans":"arcade-despres");await page.click("race-menu");
    // Two human clients send full throttle to the real server, without a speed controller.
    const second=await browser.page(url);
    await page.click("group-button");await page.click("create-room");await page.waitFor("TinyRacersNetwork.room?.phase==='lobby'");
    const code=await page.evaluate("TinyRacersNetwork.room.code");
    await second.click("group-button");await second.evaluate(`document.getElementById('join-code').value=${JSON.stringify(code)}`);await second.click("join-room");await second.waitFor("TinyRacersNetwork.room?.phase==='lobby'");
    await page.evaluate("TinyRacersNetwork.track('galetes',1)");
    await second.waitFor("TinyRacersNetwork.room.trackChoice.seed===1");
    for(const p of [page,second])await p.click("ready-button");await page.waitFor("!document.getElementById('start-room').disabled");await page.click("start-room");
    for(const p of [page,second]){
      await p.waitFor("TinyRacersApp.getState().phase==='racing'");
      await p.evaluate("document.getElementById('game').focus();window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}))");
    }
    await page.waitFor(`TinyRacersNetwork.room.runners.every(r=>r.pose.speed===${P.settings.maxSpeed})`,6000);
    const snapshot=await page.evaluate("TinyRacersNetwork.room");
    assert(snapshot.runners.every(r=>r.pose.speed===P.settings.maxSpeed));
    assert(snapshot.runners.every(r=>r.speedAssist===undefined));
    assert(snapshot.elapsed<3.2);console.log("SERVIDOR EN TEMPS REAL:",JSON.stringify({elapsed:snapshot.elapsed,speeds:snapshot.runners.map(r=>r.pose.speed)}));
    for(const p of [page,second]){assert.deepEqual(p.errors,[]);assert.deepEqual(p.failedRequests,[]);}
  }finally{if(browser)await browser.close();await game.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
