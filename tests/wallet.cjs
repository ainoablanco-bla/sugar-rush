"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),W=require("../js/wallet.js");
function storage(){const data=new Map();return {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),data};}
function result(id="race-1",winner="J1",status="finished"){
 const racer={id:winner,position:1,race:{finished:true,laps:3,finishPosition:1,finishTime:80}};
 return {id,status,winner,standings:[racer],reward:{confirmed:true,raceId:id,playerId:winner,amount:100}};
}
test("una victòria vàlida suma exactament 100 monedes una sola vegada",async()=>{
 const store=storage(),wallet=W.create(store);
 assert.equal(wallet.balance().balance,0);
 const first=await wallet.claim(result(),"J1","solo");assert.equal(first.awarded,true);assert.equal(first.balance,100);
 for(let i=0;i<5;i++){const duplicate=await wallet.claim(result(),"J1","solo");assert.equal(duplicate.awarded,false);assert.equal(duplicate.balance,100);}
 assert.equal(JSON.parse(store.getItem(W.STORAGE_KEY)).awarded.length,1);
});
test("recàrrega, missatges repetits i una altra victòria conserven el registre",async()=>{
 const store=storage();await W.create(store).claim(result(),"J1","solo");
 const reload=W.create(store);assert.equal(reload.balance().balance,100);
 await reload.claim(result(),"J1","solo");assert.equal(reload.balance().balance,100);
 await reload.claim(result("race-2"),"J1","solo");assert.equal(reload.balance().balance,200);
 await reload.claim(result("race-2"),"J1","online");assert.equal(reload.balance().balance,200);
});
test("derrota, abandonament, resultat incomplet i una arribada falsa no donen premi",async()=>{
 const store=storage(),wallet=W.create(store);
 for(const status of ["racing","countdown","abandoned","lobby"])assert.equal((await wallet.claim(result("x","J1",status),"J1","solo")).awarded,false);
 assert.equal((await wallet.claim(result("loss","J2"),"J1","solo")).awarded,false);
 const incomplete=result("incomplete");incomplete.standings[0].race.laps=2;assert.equal((await wallet.claim(incomplete,"J1","solo")).awarded,false);
 const falseArrival=result("fake");falseArrival.standings[0].race.finished=false;assert.equal((await wallet.claim(falseArrival,"J1","solo")).awarded,false);
 assert.equal(wallet.balance().balance,0);
});
test("multijugador exigeix confirmació final del servidor i només premia el guanyador",async()=>{
 const store=storage(),wallet=W.create(store),confirmed=result("online");
 for(const receipt of [null,{...confirmed.reward,confirmed:false},{...confirmed.reward,raceId:"other"},{...confirmed.reward,playerId:"J2"},{...confirmed.reward,amount:200}]){
  assert.equal((await wallet.claim({...confirmed,reward:receipt},"J1","online")).awarded,false);
 }
 assert.equal((await wallet.claim(confirmed,"J2","online")).awarded,false);
 assert.equal((await wallet.claim(confirmed,"J1","online")).balance,100);
 assert.equal((await wallet.claim(confirmed,"J1","online")).awarded,false);
});
test("dos clients del mateix navegador utilitzen el bloqueig del saldo",async()=>{
 const store=storage();let queue=Promise.resolve();const locks={request:(name,fn)=>{const next=queue.then(fn);queue=next.catch(()=>{});return next;}};
 const a=W.create(store,locks),b=W.create(store,locks);
 const claims=await Promise.all([a.claim(result("shared"),"J1","solo"),b.claim(result("shared"),"J1","solo"),a.claim(result("second"),"J1","solo")]);
 assert.equal(claims.filter(c=>c.awarded).length,2);assert.equal(a.balance().balance,200);
});
test("un error d'emmagatzematge no anuncia monedes desades ni marca el premi",async()=>{
 const store=storage(),write=store.setItem;store.setItem=()=>{throw new Error("quota");};const wallet=W.create(store);
 const failed=await wallet.claim(result(),"J1","solo");assert.equal(failed.awarded,false);assert.match(failed.error,/desar/);assert.equal(wallet.balance().balance,0);
 store.setItem=write;assert.equal((await wallet.claim(result(),"J1","solo")).balance,100);
});
module.exports={storage};
