"use strict";
// This driver uses only ordinary keyboard events and read-only diagnostics.
// It follows a wide racing line that reproduced the missed checkpoint bug.
function keyboardDriver({delay=0,lane=-36,speed=null}={}) {
  return `(()=>{
    const initial=TinyRacersApp.getState(),track=TinyRacersTrack.createTrack(initial.trackChoice.environment,initial.trackChoice.seed);
    let duty=0,held=new Set(),previous=track.nearest(initial.runners[0].pose).along,wraps=0,wasFinished=false;
    window.__stopDriver=false;
    window.__drivingReport={transitions:[],arrivalCount:0,arrival:null,wraps:0,rankChanges:[],bonusBoundsValid:true};
    function release(){for(const code of held)window.dispatchEvent(new KeyboardEvent("keyup",{code,bubbles:true}));held.clear();}
    function drive(){
      if(window.__stopDriver){release();return;}
      const state=TinyRacersApp.getState(),me=state.runners.find(r=>r.id===state.localId),report=window.__drivingReport;
      if(!me)return;
      if(state.phase==="racing"&&!me.race.finished){
        const rank=TinyRacersRace.standings(state.runners).findIndex(r=>r.id===me.id)+1;
        if(report.rankChanges.at(-1)?.rank!==rank)report.rankChanges.push({rank,elapsed:state.elapsed});
      }
      report.bonusBoundsValid&&=state.runners.every(r=>!r.speedAssist||(r.speedAssist.limit>=261&&r.speedAssist.limit<=(r.bot?326.25:300.15)+1e-8&&r.pose.speed<=r.speedAssist.limit+1e-8));
      const along=track.nearest(me.pose).along;
      if(previous>track.length*.85&&along<track.length*.15)wraps++;
      previous=along;report.wraps=wraps;report.laps=me.race.laps;report.nextPass=me.race.nextPass;report.elapsed=state.elapsed;
      if(report.transitions.at(-1)?.laps!==me.race.laps)report.transitions.push({laps:me.race.laps,hud:document.getElementById("lap-counter").textContent});
      if(me.race.finished&&!wasFinished){wasFinished=true;report.arrivalCount++;report.arrival={time:me.race.finishTime,position:me.race.finishPosition,pose:me.pose,wraps,otherFinished:state.runners.filter(r=>r.id!==me.id&&r.race.finished).length};}
      if(state.screen!=="race"){release();return;}
      if(me.race.finished||state.phase!=="racing"||state.elapsed<${delay}){release();requestAnimationFrame(drive);return;}
      const near=track.nearest(me.pose);let offset=${lane};
      for(const obstacle of track.obstacles){
        const ahead=(obstacle.distance-near.along+track.length)%track.length;
        if(ahead<230||ahead>track.length-50){const signed=ahead>track.length-50?ahead-track.length:ahead,weight=Math.max(0,Math.min(1,(230-signed)/140));offset+=(-Math.sign(obstacle.offset)*32-offset)*weight;break;}
      }
      const target=track.pointAt(near.along+100,offset),error=TinyRacersPhysics.angleDiff(Math.atan2(target.y-me.pose.y,target.x-me.pose.x),me.pose.angle),steer=Math.max(-1,Math.min(1,error*1.9)),next=new Set([me.pose.speed>(${speed}??me.speedAssist?.limit??TinyRacersPhysics.settings.maxSpeed)?"KeyS":"KeyW"]);
      duty+=Math.abs(steer);if(duty>=1){duty--;next.add(steer>0?"KeyD":"KeyA");}
      for(const code of held)if(!next.has(code))window.dispatchEvent(new KeyboardEvent("keyup",{code,bubbles:true}));
      for(const code of next)if(!held.has(code))window.dispatchEvent(new KeyboardEvent("keydown",{code,bubbles:true}));
      held=next;requestAnimationFrame(drive);
    }
    document.getElementById("game").focus();requestAnimationFrame(drive);
  })()`;
}
module.exports={keyboardDriver};
