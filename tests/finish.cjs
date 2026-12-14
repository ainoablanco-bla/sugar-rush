"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const T=require("../js/track.js"),R=require("../js/race.js"),P=require("../js/physics.js");
function humanLineInput(track, runner) {
  const near=track.nearest(runner.pose);let offset=-36;
  for(const obstacle of track.obstacles){
    const ahead=(obstacle.distance-near.along+track.length)%track.length;
    if(ahead<160||ahead>track.length-50){offset=-Math.sign(obstacle.offset)*32;break;}
  }
  const target=track.pointAt(near.along+50,offset);
  const error=P.angleDiff(Math.atan2(target.y-runner.pose.y,target.x-runner.pose.x),runner.pose.angle);
  return {throttle:runner.pose.speed>135?-.5:1,steer:Math.max(-1,Math.min(1,error*1.9))};
}
for(const delay of [0,20])test(delay?"el jugador arriba després d'un bot amb temps i posició conservats":"regressió: tres voltes per la línia que perdia el control 29",()=>{
  const track=T.createTrack("galetes",1);
  const runners=[P.createRunner(track),...[2,3,4].map(number=>P.createRunner(track,{id:"B"+number,number,bot:true}))];
  const player=runners[0],transitions=[0];let wraps=0,previous=track.nearest(player.pose).along,firstArrival=null;
  for(let tick=1;tick<=6000&&!runners.every(r=>r.race.finished);tick++){
    const elapsed=tick*.025;
    player.input=elapsed<delay?{throttle:0,steer:0}:humanLineInput(track,player);
    P.step(track,runners,.025,elapsed);
    const along=track.nearest(player.pose).along;if(previous>track.length*.85&&along<track.length*.15)wraps++;previous=along;
    if(transitions.at(-1)!==player.race.laps)transitions.push(player.race.laps);
    if(player.race.finished&&!firstArrival)firstArrival={pose:{...player.pose},race:{...player.race}};
    if(firstArrival){assert.deepEqual(player.pose,firstArrival.pose);assert.equal(player.race.finishTime,firstArrival.race.finishTime);assert.equal(player.race.finishPosition,firstArrival.race.finishPosition);}
  }
  assert.equal(player.race.finished,true);assert.equal(player.race.laps,3);
  assert.deepEqual(transitions,[0,1,2,3]);assert.equal(wraps,4,"Sortida més tres voltes; no una quarta volta extra.");
  if(delay)assert(player.race.finishPosition>1);else assert.equal(player.race.finishPosition,1);
  assert.equal(player.pose.speed,0);assert(runners.every(r=>r.race.finished));
  assert.deepEqual(R.standings(runners).map(r=>r.race.finishPosition),[1,2,3,4]);
  const arrival={...player.race};
  for(let i=0;i<5;i++)player.race.update(track.pointAt(-2),track.pointAt(2),999);
  assert.deepEqual(player.race,arrival,"La meta repetida no canvia ni la posició ni el temps.");
});
test("els controls omesos invaliden la volta i no es combinen controls de dues voltes",()=>{
  const track=T.createTrack("galetes",1),race=R.create(track);let previous=track.pointAt(1);
  for(let d=3;d<track.length+3;d+=2){
    if(d>track.length*.4&&d<track.length*.5)continue;
    const next=track.pointAt(d);race.update(previous,next,d/100);previous=next;
  }
  assert.equal(race.laps,0);assert.equal(race.nextPass,0);previous=track.pointAt(1);
  for(let d=3;d<track.length+3;d+=2){const next=track.pointAt(d);race.update(previous,next,50+d/100);previous=next;}
  assert.equal(race.laps,1);assert.equal(race.finished,false);
});
