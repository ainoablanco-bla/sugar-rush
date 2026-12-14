"use strict";
// This driver uses only ordinary keyboard events and read-only diagnostics.
// It follows a wide racing line that reproduced the missed checkpoint bug.
function keyboardDriver({delay=0,lane=-36,speed=135}={}) {
  return `(()=>{
    const initial=TinyRacersApp.getState(),track=TinyRacersTrack.createTrack(initial.trackChoice.environment,initial.trackChoice.seed);
    let duty=0,held=new Set(),previous=track.nearest(initial.runners[0].pose).along,wraps=0,wasFinished=false;
    window.__drivingReport={transitions:[],arrivalCount:0,arrival:null,wraps:0};
    function release(){for(const code of held)window.dispatchEvent(new KeyboardEvent("keyup",{code,bubbles:true}));held.clear();}
    function drive(){
      const state=TinyRacersApp.getState(),me=state.runners.find(r=>r.id===state.localId),report=window.__drivingReport;
      if(!me)return;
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
        if(ahead<160||ahead>track.length-50){offset=-Math.sign(obstacle.offset)*32;break;}
      }
      const target=track.pointAt(near.along+50,offset),error=TinyRacersPhysics.angleDiff(Math.atan2(target.y-me.pose.y,target.x-me.pose.x),me.pose.angle),steer=Math.max(-1,Math.min(1,error*1.9)),next=new Set([me.pose.speed>${speed}?"KeyS":"KeyW"]);
      duty+=Math.abs(steer);if(duty>=1){duty--;next.add(steer>0?"KeyD":"KeyA");}
      for(const code of held)if(!next.has(code))window.dispatchEvent(new KeyboardEvent("keyup",{code,bubbles:true}));
      for(const code of next)if(!held.has(code))window.dispatchEvent(new KeyboardEvent("keydown",{code,bubbles:true}));
      held=next;requestAnimationFrame(drive);
    }
    document.getElementById("game").focus();requestAnimationFrame(drive);
  })()`;
}
module.exports={keyboardDriver};
