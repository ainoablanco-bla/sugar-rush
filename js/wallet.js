"use strict";
(function(root){
  const STORAGE_KEY="tiny-racers.wallet.v1",PRIZE=100;
  function eligible(result,playerId,mode){
    if(!result||result.status!=="finished"||typeof result.id!=="string"||!result.id||result.winner!==playerId||!Array.isArray(result.standings))return false;
    const winner=result.standings[0];
    if(!winner||winner.id!==playerId||winner.position!==1||!winner.race?.finished||winner.race.laps!==3||winner.race.finishPosition!==1||!Number.isFinite(winner.race.finishTime)||winner.race.finishTime<0)return false;
    if(mode==="online"){
      const receipt=result.reward;
      return Boolean(receipt&&receipt.confirmed===true&&receipt.raceId===result.id&&receipt.playerId===playerId&&receipt.amount===PRIZE);
    }
    return mode==="solo";
  }
  function create(storage,locks){
    function read(){
      if(!storage)throw new Error("No es pot accedir a l'emmagatzematge local.");
      const text=storage.getItem(STORAGE_KEY);
      if(!text)return {version:1,balance:0,awarded:[]};
      const value=JSON.parse(text);
      if(value.version!==1||!Array.isArray(value.awarded)||value.awarded.some(id=>typeof id!=="string"))throw new Error("No s'ha pogut llegir el saldo local.");
      const awarded=[...new Set(value.awarded)];
      return {version:1,balance:awarded.length*PRIZE,awarded};
    }
    function balance(){try{return {balance:read().balance,available:true};}catch{return {balance:0,available:false};}}
    function claimNow(result,playerId,mode){
      try{
        const wallet=read();
        if(!eligible(result,playerId,mode))return {balance:wallet.balance,eligible:false,awarded:false};
        const key=result.id;
        if(wallet.awarded.includes(key))return {balance:wallet.balance,eligible:true,awarded:false,alreadyClaimed:true};
        wallet.awarded.push(key);wallet.balance+=PRIZE;
        // One atomic storage write contains both the balance and the claimed ID.
        storage.setItem(STORAGE_KEY,JSON.stringify(wallet));
        return {balance:wallet.balance,eligible:true,awarded:true,amount:PRIZE};
      }catch{return {balance:balance().balance,eligible:eligible(result,playerId,mode),awarded:false,error:"No s'ha pogut desar el premi. Comprova l'espai i els permisos d'emmagatzematge del navegador."};}
    }
    async function claim(result,playerId,mode){
      if(locks?.request)return locks.request("tiny-racers-wallet",()=>claimNow(result,playerId,mode));
      return claimNow(result,playerId,mode);
    }
    return {balance,claim};
  }
  const api={create,eligible,STORAGE_KEY,PRIZE};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  root.TinyRacersWallet=api;
})(typeof window!=="undefined"?window:globalThis);
