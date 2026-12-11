"use strict";
(function(root){
  function create(track) {
    return {laps:0,nextPass:0,finished:false,finishTime:null,update(from,to,elapsed=0){
      if(this.finished) return;
      const dx=to.x-from.x,dy=to.y-from.y;
      // Internal gates are crossed in order, through a wide plane across the road.
      const crossed=(gate)=>{
        const c=Math.cos(gate.angle),s=Math.sin(gate.angle);
        const before=(from.x-gate.x)*c+(from.y-gate.y)*s, after=(to.x-gate.x)*c+(to.y-gate.y)*s;
        if(!(before<0&&after>=0)) return false;
        const t=before/(before-after),x=from.x+dx*t,y=from.y+dy*t;
        return Math.abs(-(x-gate.x)*s+(y-gate.y)*c)<=track.roadHalfWidth-8;
      };
      const next=track.passPoints[this.nextPass];
      if(next&&crossed(next)) this.nextPass++;
      if(this.nextPass===track.passPoints.length&&crossed(track.finish)) {
        this.laps++;this.nextPass=0;
        if(this.laps===3) {this.finished=true;this.finishTime=elapsed;}
      }
    }};
  }
  function standings(runners) {
    return [...runners].sort((a,b)=>{
      if(a.race.finished!==b.race.finished) return a.race.finished?-1:1;
      if(a.race.finished) return a.race.finishTime-b.race.finishTime||a.number-b.number;
      return b.race.laps-a.race.laps||b.race.nextPass-a.race.nextPass||a.number-b.number;
    });
  }
  const api={create,standings,totalLaps:3};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  root.TinyRacersRace=api;
})(typeof window!=="undefined"?window:globalThis);
