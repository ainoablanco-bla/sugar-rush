"use strict";
(function(root){
  const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  const blend=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,angle:a.angle+angleDiff(b.angle,a.angle)*t,speed:a.speed+(b.speed-a.speed)*t});
  function createNetworkView(){
    let snapshots=[],display=[],lastLocal=null,clock=null;
    function push(runners,time,received){
      if(snapshots.length&&time<snapshots.at(-1).time)return;
      const frame={time,received,runners:runners.map(r=>({...r,pose:{...r.pose}}))};
      if(snapshots.at(-1)?.time===time)snapshots[snapshots.length-1]=frame;else snapshots.push(frame);
      while(snapshots.length>24)snapshots.shift();
    }
    function sample(id,time,extrapolate){
      let a=snapshots[0],b=a;
      for(const frame of snapshots){if(frame.time<=time)a=frame;if(frame.time>=time){b=frame;break;}b=frame;}
      const first=a.runners.find(r=>r.id===id),last=b.runners.find(r=>r.id===id)||first;if(!first)return null;
      if(a!==b&&b.time>a.time)return {...last,pose:blend(first.pose,last.pose,Math.max(0,Math.min(1,(time-a.time)/(b.time-a.time))))};
      const result={...last,pose:{...last.pose}},previous=snapshots.at(-2);
      if(extrapolate&&time>b.time&&previous&&last.pose.speed!==0&&!last.race.finished){
        const old=previous.runners.find(r=>r.id===id),dt=b.time-previous.time,extra=Math.min(.025,time-b.time);
        if(old&&dt>0&&Math.hypot(last.pose.x-old.pose.x,last.pose.y-old.pose.y)<40){
          result.pose.x+=(last.pose.x-old.pose.x)*extra/dt;result.pose.y+=(last.pose.y-old.pose.y)*extra/dt;
          result.pose.angle+=angleDiff(last.pose.angle,old.pose.angle)*extra/dt;
        }
      }
      return result;
    }
    return {push,render(localId,now,dt){
      if(!snapshots.length)return display;
      const latest=snapshots.at(-1),targetTime=latest.time+Math.max(0,Math.min(.1,now-latest.received)),step=Math.max(0,Math.min(.1,dt));
      if(clock===null)clock=targetTime;
      else {const predicted=clock+step,error=targetTime-predicted;clock=predicted+Math.max(-step*.1,Math.min(step*.1,error));}
      // Packet arrival jitter must not send playback backwards or change its
      // clock in one frame. A stale connection stops at the extrapolation cap.
      clock=Math.min(clock,latest.time+.05);const time=clock;
      if(display.length!==latest.runners.length||display.some(r=>!latest.runners.some(s=>s.id===r.id)))display=latest.runners.map(r=>({...r,pose:{...r.pose}}));
      for(const r of display){
        const target=sample(r.id,time-(r.id===localId ? .025 : .075),r.id===localId);if(!target)continue;
        const pose=r.pose;Object.assign(r,target,{pose});
        if(r.id!==localId||!lastLocal||target.race.finished||Math.hypot(target.pose.x-pose.x,target.pose.y-pose.y)>120)Object.assign(pose,target.pose);
        else Object.assign(pose,blend(pose,target.pose,-Math.expm1(-Math.min(.1,dt)/.025)));
        if(r.id===localId)lastLocal={...pose};
      }
      return display;
    },reset(){snapshots=[];display=[];lastLocal=null;clock=null;}};
  }
  const api={createNetworkView,blend};if(typeof module!=="undefined"&&module.exports)module.exports=api;root.TinyRacersPresentation=api;
})(typeof window!=="undefined"?window:globalThis);
