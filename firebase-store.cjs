"use strict";
function createFirebaseStore(databaseURL){
  const {initializeApp,applicationDefault,getApps}=require("firebase-admin/app"),{getDatabase}=require("firebase-admin/database");
  const app=getApps()[0]||initializeApp({credential:applicationDefault(),databaseURL}),database=getDatabase(app);
  let chain=Promise.resolve(),pending=new Map(),timer=null;
  function flush(){timer=null;const batch=pending;pending=new Map();const updates={};for(const [code,value]of batch){updates["game/rooms/"+code]=value;if(value?.result?.status==="finished")updates["game/matches/"+value.result.id]=value.result;}if(batch.size)chain=chain.then(()=>database.ref().update(updates)).catch(error=>console.error("Realtime Database:",error.message));}
  return {save(room){pending.set(room.code,JSON.parse(JSON.stringify(room)));if(!timer)timer=setTimeout(flush,250);},remove(code){flush();pending.set(code,null);if(!timer)timer=setTimeout(flush,250);},async close(){clearTimeout(timer);flush();await chain;}};
}
module.exports={createFirebaseStore};
