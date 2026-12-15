"use strict";
const assert=require("node:assert/strict"),{startBrowser,delay}=require("./game-harness.cjs");
async function run(){let browser;const pages=[];
try{
 browser=await startBrowser();const url="https://sugarrush-6f27e.web.app/",host=await browser.page(url,{isolated:true});pages.push(host);
 assert.equal(await host.evaluate("TinyRacersNetwork.transport"),"realtime");
 await host.click("group-button");await host.click("create-room");
 try{await host.waitFor("TinyRacersApp.getState().screen==='lobby'",25000);}catch(error){console.log("HOST",await host.evaluate("document.getElementById('app-notice').textContent"),host.errors);throw error;}
 const code=await host.evaluate("TinyRacersNetwork.room.code");console.log("Sala real creada:",code);
 const guest=await browser.page(url,{isolated:true});pages.push(guest);await guest.click("group-button");await guest.evaluate(`document.getElementById('join-code').value=${JSON.stringify(code)}`);await guest.click("join-room");
 try{await guest.waitFor("TinyRacersApp.getState().screen==='lobby'",25000);}catch(error){console.log("GUEST",await guest.evaluate("document.getElementById('app-notice').textContent"),guest.errors);throw error;}
 await host.waitFor("TinyRacersNetwork.room.players.length===2");
 assert.notEqual(await host.evaluate("TinyRacersNetwork.playerId"),await guest.evaluate("TinyRacersNetwork.playerId"));
 const forbidden=await guest.evaluate(`(async()=>{const F=TinyRacersFirebase,app=F.initializeApp(TinyRacersFirebaseConfig,'tiny-racers-realtime'),db=F.getDatabase(app);try{await F.set(F.ref(db,'realtimeRooms/'+TinyRacersNetwork.room.code+'/state/revision'),0);return false;}catch(error){return /permission/i.test(error.code||error.message);}})()`);assert(forbidden);console.log("Regles reals: convidat sense permís per modificar l'estat de l'amfitrió.");
 await host.evaluate("TinyRacersNetwork.track('galetes',1)");await guest.waitFor("TinyRacersNetwork.room.trackChoice.seed===1");
 for(const p of pages)await p.click("ready-button");await host.waitFor("!document.getElementById('start-room').disabled",15000);await host.click("start-room");
 for(const p of pages){await p.waitFor("TinyRacersApp.getState().phase==='racing'",25000);await p.evaluate(`(()=>{const N=TinyRacersNetwork,send=N.input,track=TinyRacersTrack.createTrack(N.room.trackChoice.environment,N.room.trackChoice.seed);let stopped=null,escapeUntil=0;N.input=()=>{const me=N.room?.runners.find(r=>r.id===N.playerId);if(N.room?.phase!=='racing'||!me||me.race.finished)return;const input=TinyRacersPhysics.botInput(track,{...me,blocked:false,escape:0});if(me.pose.speed>135)input.throttle=-.5;if(Math.abs(me.pose.speed)<1&&N.room.elapsed>3){stopped??=N.room.elapsed;if(N.room.elapsed-stopped>.6){escapeUntil=N.room.elapsed+.8;stopped=null;}}else stopped=null;if(N.room.elapsed<escapeUntil){input.throttle=-1;input.steer=-input.steer;}send(input);};window.__firebaseDriver=setInterval(()=>N.input(),40);})()`);}
 await delay(1200);
 for(const p of pages){await p.waitFor("TinyRacersNetwork.room.runners.every(r=>r.race.nextPass>0)",20000);const state=await p.evaluate("TinyRacersApp.getState()");console.log("MOVIMENT",JSON.stringify({elapsed:state.elapsed,runners:state.runners.map(r=>({number:r.number,speed:r.pose.speed,pass:r.race.nextPass,connected:r.connected})),notice:await p.evaluate("document.getElementById('app-notice').textContent")}));assert(state.runners.every(r=>r.speedAssist===undefined));}
 console.log("Cursa iniciada a Hosting: dos cotxes en moviment i controls validats.");
 await host.waitFor("TinyRacersApp.getState().screen==='results'",160000);await guest.waitFor("TinyRacersApp.getState().screen==='results'",20000);
 const result=await host.evaluate("TinyRacersNetwork.room.result");assert.deepEqual(await guest.evaluate("TinyRacersNetwork.room.result"),result);assert(result.standings.every(r=>r.race.finished&&r.race.laps===3));
 console.log("Tres voltes completes:",JSON.stringify(result.standings.map(r=>({position:r.position,time:r.time}))));
 for(const p of pages){assert.deepEqual(p.errors,[]);await p.screenshot(p===host?"firebase-host-results":"firebase-guest-results");await p.evaluate("clearInterval(__firebaseDriver)");}
 await guest.click("results-menu");await host.waitFor("TinyRacersNetwork.room.players.length===1",15000);await host.click("results-menu");await delay(500);
}catch(error){for(const p of pages){try{console.log("DIAGNOSI",JSON.stringify(await p.evaluate("({room:TinyRacersNetwork.room,notice:document.getElementById('app-notice').textContent})")),p.errors.slice(-5));}catch{}}throw error;}finally{if(browser)await browser.close();}}
run().catch(error=>{console.error(error);process.exitCode=1;});
