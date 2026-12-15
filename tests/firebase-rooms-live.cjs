"use strict";
const assert=require("node:assert/strict"),{startBrowser,delay}=require("./game-harness.cjs");
async function run(){let browser;const pages=[];
try{
 browser=await startBrowser();const url="https://sugarrush-6f27e.web.app/",host=await browser.page(url,{isolated:true});pages.push(host);
 await host.click("group-button");await host.click("create-room");await host.waitFor("TinyRacersApp.getState().screen==='lobby'",25000);const code=await host.evaluate("TinyRacersNetwork.room.code");
 for(let i=1;i<5;i++){
  const page=await browser.page(url,{isolated:true});pages.push(page);await page.click("group-button");await page.evaluate(`document.getElementById('join-code').value=${JSON.stringify(code)}`);await page.click("join-room");
  if(i<4)await page.waitFor("TinyRacersApp.getState().screen==='lobby'",25000);else await page.waitFor("document.getElementById('app-notice').textContent.includes('quatre persones')",15000);
 }
 await host.waitFor("TinyRacersNetwork.room.players.length===4",15000);
 const players=await host.evaluate("TinyRacersNetwork.room.players");assert.equal(new Set(players.map(p=>p.id)).size,4);assert.deepEqual(players.map(p=>p.number),[1,2,3,4]);
 console.log("Firebase real: quatre places úniques, cinquena persona rebutjada.");
 const unauth=await pages[1].evaluate(`(async()=>{const F=TinyRacersFirebase,app=F.initializeApp(TinyRacersFirebaseConfig,'unauth-rules-test');try{await F.get(F.ref(F.getDatabase(app),'realtimeRooms/'+TinyRacersNetwork.room.code));return false;}catch(error){return /permission/i.test(error.code||error.message);}})()`);assert(unauth);console.log("Regles reals: lectura sense autenticació denegada.");
 const original=await host.evaluate("TinyRacersNetwork.playerId");await host.click("leave-room");
 for(const page of pages.slice(1,4))await page.waitFor(`TinyRacersNetwork.room.players.length===3&&TinyRacersNetwork.room.hostId!==${JSON.stringify(original)}`,20000);
 const next=await pages[1].evaluate("TinyRacersNetwork.room.hostId"),newHost=[];
 for(const page of pages.slice(1,4))if(await page.evaluate("TinyRacersNetwork.playerId")==next)newHost.push(page);
 assert.equal(newHost.length,1);await newHost[0].evaluate("TinyRacersNetwork.track('port',73)");
 for(const page of pages.slice(1,4))await page.waitFor("TinyRacersNetwork.room.trackChoice.environment==='port'&&TinyRacersNetwork.room.trackChoice.seed===73",15000);
 console.log("Firebase real: canvi d'amfitrió i circuit sincronitzat després de sortir el creador.");
 for(const page of pages.slice(1,4).filter(p=>p!==newHost[0]))await page.click("leave-room");await newHost[0].waitFor("TinyRacersNetwork.room.players.length===1",15000);await newHost[0].click("leave-room");await delay(1000);
 for(const page of pages)assert.deepEqual(page.errors,[]);
}finally{if(browser)await browser.close();}}
run().catch(error=>{console.error(error);process.exitCode=1;});
