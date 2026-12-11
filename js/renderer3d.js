"use strict";
window.TinyRacersRenderer3D=(()=>{
  const C=window.TinyRacersCatalog;
  const color=(hex)=>{const n=parseInt(hex.slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];};
  const normalize=(v)=>{const n=Math.hypot(...v)||1;return v.map((x)=>x/n);};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const subtract=(a,b)=>a.map((x,i)=>x-b[i]);
  function multiply(a,b){const out=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)out[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return out;}
  function perspective(aspect){const f=1/Math.tan(Math.PI/6),near=1,far=2200;return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);}
  function lookAt(eye,target){const z=normalize(subtract(eye,target)),x=normalize(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-x.reduce((s,v,i)=>s+v*eye[i],0),-y.reduce((s,v,i)=>s+v*eye[i],0),-z.reduce((s,v,i)=>s+v*eye[i],0),1]);}
  function triangle(out,a,b,c,hex,shade=1){const rgb=color(hex).map((v)=>v*shade);for(const p of [a,b,c])out.push(...p,...rgb);}
  function solid(out,type,x,y,z,sx,sy,sz,hex,angle=0) {
    const convert=([a,b,c])=>[x+Math.cos(angle)*a*sx-Math.sin(angle)*c*sz,y+b*sy,z+Math.sin(angle)*a*sx+Math.cos(angle)*c*sz];
    if(type==="box"){
      const p=[[-1,-1,-1],[1,-1,-1],[-1,1,-1],[1,1,-1],[-1,-1,1],[1,-1,1],[-1,1,1],[1,1,1]].map(convert);
      [[0,1,2,3,.72],[4,6,5,7,.85],[0,4,1,5,.65],[2,3,6,7,1],[0,2,4,6,.78],[1,5,3,7,.9]].forEach(([a,b,c,d,shade])=>{triangle(out,p[a],p[b],p[c],hex,shade);triangle(out,p[c],p[b],p[d],hex,shade);});
    }else{
      const rings=type==="sphere"?6:1,sides=12;
      for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){
        const point=(ring,side)=>{const theta=side/sides*Math.PI*2;const phi=-Math.PI/2+ring/rings*Math.PI;const radius=type==="sphere"?Math.cos(phi):1;const height=type==="sphere"?Math.sin(phi):ring*2-1;return convert([Math.cos(theta)*radius,height,Math.sin(theta)*radius]);};
        const a=point(j,i),b=point(j,i+1),c=point(j+1,i),d=point(j+1,i+1),shade=.75+.2*(j+1)/rings;
        triangle(out,a,b,c,hex,shade);triangle(out,c,b,d,hex,shade);
        if(type!=="sphere"){triangle(out,convert([0,1,0]),c,d,hex,1);triangle(out,convert([0,-1,0]),b,a,hex,.7);}
      }
    }
  }
  function kart(out,runner) {
    const p=runner.pose,car=C.getCar(runner.carId),character=C.getCharacter(runner.characterId);
    const shape=(type,x,y,z,sx,sy,sz,hex)=>solid(out,type,p.x+Math.cos(p.angle)*x-Math.sin(p.angle)*z,y,p.y+Math.sin(p.angle)*x+Math.cos(p.angle)*z,sx,sy,sz,hex,p.angle);
    for(const x of [-10,10])for(const z of [-8,8]){shape("sphere",x,4,z,4,4,3,"#342c3e");shape("sphere",x,4,z+(z>0?1:-1),2,2,3,"#fff0cf");}
    if(car.id==="galeta"){
      shape("box",0,6,0,15,3,8,car.color);shape("box",10,10,0,6,2,7,car.accent);
      for(const x of [-11,-5,2])for(const z of [-6,6])shape("sphere",x,9,z,1.8,1,1.8,car.accent);
    }else if(car.id==="gominola"){
      shape("sphere",0,7,0,16,6,9,car.color);shape("box",-13,12,0,2,1.5,12,car.accent);shape("sphere",10,10,0,5,3,7,"#ffcf75");
    }else if(car.id==="cupcake"){
      shape("cylinder",0,7,0,12,5,10,car.color);shape("sphere",0,12,0,13,4,11,car.accent);shape("sphere",12,15,0,3,3,3,"#e95070");
    }else{
      for(const z of [-6,6]){shape("box",0,7,z,17,3,3,car.color);for(let x=-15;x<=15;x+=6)shape("box",x,7.2,z,1.6,3,3.1,car.accent);shape("sphere",15,10,z,4,6,3,car.accent);}
      shape("box",-9,5,0,6,1,8,car.accent);
    }
    // A seated character is independent of the selected chassis.
    shape(character.shape==="chocolate"?"box":"sphere",-3,15,0,4,5,4,character.color);
    shape(character.shape==="chocolate"?"box":"sphere",-3,22,0,5,5,5,character.color);
    shape("box",1,16,-4,4,1.3,1.3,character.accent);shape("box",1,16,4,4,1.3,1.3,character.accent);
    shape("box",2,12,-2,4,1.5,1.5,character.accent);shape("box",2,12,2,4,1.5,1.5,character.accent);
    for(const z of [-2,2])shape("sphere",1.3,23,z,1,1.4,1,"#302a3d");
    if(character.shape==="cream"){shape("sphere",-3,27,0,5,3,5,"#fff8e4");shape("sphere",-4,30,0,3,2,3,"#fff8e4");shape("sphere",-4,33,0,2,2,2,character.accent);}
    if(character.shape==="chocolate")shape("box",-3,27,0,5.5,1.8,5.5,character.accent);
    if(character.shape==="jelly"){shape("sphere",-4,27,0,4,3,4,character.color);shape("box",1.7,23,0,1,1,5,character.accent);}
    if(character.shape==="mint"){shape("cylinder",-3,27,0,5,2,5,character.accent);shape("box",1,27,0,4,1,4,character.color);}
  }
  function scenery(track) {
    const out=[],env=C.getEnvironment(track.environment),width=track.roadHalfWidth;
    solid(out,"box",500,-4,380,1600,3,1600,env.ground);
    for(let i=0;i<track.points.length;i++){
      const a=track.points[i],b=track.points[(i+1)%track.points.length],angle=Math.atan2(b.y-a.y,b.x-a.x);
      const tangent=(index)=>{const prev=track.points[(index-1+track.points.length)%track.points.length],next=track.points[(index+1)%track.points.length];return Math.atan2(next.y-prev.y,next.x-prev.x);};
      const aAngle=tangent(i),bAngle=tangent((i+1)%track.points.length);
      const side=(p,offset,height,heading)=>[p.x-Math.sin(heading)*offset,height,p.y+Math.cos(heading)*offset];
      const strip=(left,right,height,hex)=>{const x=side(a,left,height,aAngle),y=side(b,left,height,bAngle),z=side(a,right,height,aAngle),w=side(b,right,height,bAngle);triangle(out,x,y,z,hex);triangle(out,z,y,w,hex);};
      strip(-width,width,.1,env.road);strip(-width-4,-width,1.2,i%5<3?env.edge:"#ed82a1");strip(width,width+4,1.2,i%5<3?env.edge:"#ed82a1");
      if(i%5===0){const p=track.pointAt(track.segments[i].distance);solid(out,"box",p.x,.3,p.y,5,.1,1.2,env.edge,p.angle);}
    }
    const finish=track.finish;
    for(let i=-6;i<6;i++)for(let j=0;j<2;j++)solid(out,"box",finish.x+Math.cos(finish.angle)*(j*6-3)-Math.sin(finish.angle)*i*8,1,finish.y+Math.sin(finish.angle)*(j*6-3)+Math.cos(finish.angle)*i*8,3,.25,4,(i+j)%2?"#fff8e4":"#453445",finish.angle);
    for(const offset of [-58,58]){const p=track.pointAt(0,offset);solid(out,"cylinder",p.x,30,p.y,3,30,3,env.edge);}
    solid(out,"box",finish.x,60,finish.y,5,5,62,"#e26891",finish.angle);
    for(const obstacle of track.obstacles){
      const o=obstacle;
      if(o.type==="xocolata"){solid(out,"sphere",o.x,.7,o.y,o.radius,.6,o.radius,"#50312b");solid(out,"sphere",o.x-5,1.4,o.y-4,5,.3,2,"#ac7651");}
      else if(o.type==="galeta"){solid(out,"cylinder",o.x,5,o.y,o.radius,5,o.radius,"#d4a165");for(const [x,z]of [[-4,-4],[4,-2],[0,5]])solid(out,"box",o.x+x,10.3,o.y+z,2,.5,2,"#654336");}
      else{solid(out,"sphere",o.x,8,o.y,o.radius,8,o.radius,"#ed6f9f");solid(out,"box",o.x,8,o.y,4,9,o.radius+.1,"#fff2dc",.7);}
    }
    // Decorations are outside the physical road and identify each environment.
    for(let d=40,index=0;d<track.length;d+=88,index++){
      const p=track.pointAt(d,(index%2?1:-1)*(width+36));
      if(track.nearest(p).distance<width+18)continue;
      if(track.environment==="xocolata"){
        solid(out,"box",p.x,14,p.y,17,14,13,env.decor,p.angle);
        solid(out,"cylinder",p.x+5,37,p.y,5,13,5,"#bd8b71");
        solid(out,"sphere",p.x+5,55,p.y,8,5,8,"#f1d3d8");
        for(let x=-9;x<=9;x+=9)solid(out,"box",p.x+x,19,p.y-13.2,2,4,.5,"#ffdb8d");
      }else if(track.environment==="galetes"){
        solid(out,"cylinder",p.x,6,p.y,19,6,19,env.decor);
        solid(out,"sphere",p.x,26,p.y,17,16,17,"#e2b778");
        for(const z of [-8,6])solid(out,"box",p.x+5,39,p.y+z,3,1,3,"#77503b");
      }else{
        solid(out,"cylinder",p.x,18,p.y,2,18,2,"#fff2da");
        solid(out,"sphere",p.x,42,p.y,18,18,8,index%3?"#ef88b5":"#8c80d4");
        solid(out,"sphere",p.x,42,p.y-8,8,8,1,"#fff0d6");
        solid(out,"sphere",p.x+22,6,p.y+7,9,9,9,"#f5cb65");
      }
    }
    return out;
  }
  function create(canvas){
    const gl=canvas.getContext("webgl",{antialias:true})||canvas.getContext("experimental-webgl");
    if(!gl)throw new Error("Aquest navegador no té WebGL disponible. Activa l'acceleració gràfica.");
    const compile=(type,source)=>{const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error("No s'ha pogut preparar el dibuix 3D.");return shader;};
    const program=gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,"attribute vec3 a_position; attribute vec3 a_color; uniform mat4 u_matrix; varying vec3 v_color; void main(){v_color=a_color;gl_Position=u_matrix*vec4(a_position,1.0);}"));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,"precision mediump float; varying vec3 v_color; void main(){gl_FragColor=vec4(v_color,1.0);}"));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error("No s'ha pogut iniciar el dibuix 3D.");
    const position=gl.getAttribLocation(program,"a_position"),rgb=gl.getAttribLocation(program,"a_color"),matrix=gl.getUniformLocation(program,"u_matrix");
    const dynamic=gl.createBuffer();let currentTrack=null,staticBuffer=null,staticCount=0,camera=null,previousPose=null;
    gl.enable(gl.DEPTH_TEST);
    const draw=(buffer,count,view)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.vertexAttribPointer(position,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(rgb,3,gl.FLOAT,false,24,12);gl.uniformMatrix4fv(matrix,false,view);gl.drawArrays(gl.TRIANGLES,0,count);};
    function begin(sky){gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(...color(sky),1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.enableVertexAttribArray(position);gl.enableVertexAttribArray(rgb);}
    function render(track,runners,localId,dt=.016){
      const me=runners.find((r)=>r.id===localId)||runners[0];if(!me)return;
      if(currentTrack!==track){if(staticBuffer)gl.deleteBuffer(staticBuffer);const mesh=scenery(track);staticBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW);staticCount=mesh.length/6;currentTrack=track;camera=null;}
      const p=me.pose,eye=[p.x-Math.cos(p.angle)*88,64,p.y-Math.sin(p.angle)*88];
      if(!camera||previousPose&&Math.hypot(p.x-previousPose.x,p.y-previousPose.y)>90)camera=eye;
      else camera=camera.map((n,i)=>n+(eye[i]-n)*(1-Math.exp(-dt*7)));
      previousPose={...p};
      const next=track.pointAt(track.nearest(p).along+75);
      const target=[p.x+Math.cos(p.angle)*42+(next.x-p.x)*.18,7,p.y+Math.sin(p.angle)*42+(next.y-p.y)*.18];
      const view=multiply(perspective(canvas.width/canvas.height),lookAt(camera,target));begin(C.getEnvironment(track.environment).sky);draw(staticBuffer,staticCount,view);
      const mesh=[];runners.forEach((runner)=>kart(mesh,runner));gl.bindBuffer(gl.ARRAY_BUFFER,dynamic);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.DYNAMIC_DRAW);draw(dynamic,mesh.length/6,view);
    }
    function preview(characterId,carId,time=0){
      const mesh=[];solid(mesh,"cylinder",0,-2,0,32,2,27,"#f5ceab");
      kart(mesh,{pose:{x:0,y:0,angle:-.35+Math.sin(time)*.15},characterId,carId});
      const view=multiply(perspective(canvas.width/canvas.height),lookAt([60,47,83],[0,12,0]));begin("#f5e1d7");
      gl.bindBuffer(gl.ARRAY_BUFFER,dynamic);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.DYNAMIC_DRAW);draw(dynamic,mesh.length/6,view);
    }
    return {render,preview,gl};
  }
  function map(canvas,track,runners=[],localId=null){
    const ctx=canvas.getContext("2d");if(!ctx)return;
    const scale=Math.min((canvas.width-30)/track.width,(canvas.height-32)/track.height);
    const ox=(canvas.width-track.width*scale)/2,oy=(canvas.height-track.height*scale)/2;
    ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#302e43";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);ctx.lineJoin="round";ctx.lineCap="round";
    const route=()=>{ctx.beginPath();track.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();};
    route();ctx.strokeStyle="#fff0d6";ctx.lineWidth=track.roadHalfWidth*2+10;ctx.stroke();route();ctx.strokeStyle=C.getEnvironment(track.environment).road;ctx.lineWidth=track.roadHalfWidth*2;ctx.stroke();
    ctx.save();ctx.translate(track.finish.x,track.finish.y);ctx.rotate(track.finish.angle);ctx.fillStyle="#fff";ctx.fillRect(-6,-track.roadHalfWidth,12,track.roadHalfWidth*2);ctx.restore();ctx.restore();
    ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle="#fff3d4";ctx.fillText("META",ox+track.finish.x*scale,oy+track.finish.y*scale+17);
    const markers=runners.map((r)=>({runner:r,x:ox+r.pose.x*scale,y:oy+r.pose.y*scale}));
    for(const marker of markers){
      const {runner:r,x:actualX,y:actualY}=marker;
      const close=markers.filter((m)=>Math.hypot(m.x-actualX,m.y-actualY)<21);
      let x=actualX,y=actualY;
      if(close.length>1){
        const cx=close.reduce((sum,m)=>sum+m.x,0)/close.length,cy=close.reduce((sum,m)=>sum+m.y,0)/close.length;
        let dx=actualX-cx,dy=actualY-cy;
        if(Math.hypot(dx,dy)<1){dx=Math.cos(r.number*Math.PI/2);dy=Math.sin(r.number*Math.PI/2);}
        const length=Math.hypot(dx,dy);x+=dx/length*16;y+=dy/length*16;
        // The small dot stays at the true position; only the number is displaced.
        ctx.strokeStyle=r.color;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(actualX,actualY);ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle=r.color;ctx.beginPath();ctx.arc(actualX,actualY,3,0,Math.PI*2);ctx.fill();
      }
      ctx.beginPath();ctx.arc(x,y,r.id===localId?9:7,0,Math.PI*2);ctx.fillStyle=r.color;ctx.fill();ctx.lineWidth=r.id===localId?3:1.5;ctx.strokeStyle=r.id===localId?"#ffffff":"#201c2b";ctx.stroke();ctx.fillStyle="#fff";ctx.fillText(String(r.number),x,y+.5);
      if(r.id===localId){ctx.save();ctx.translate(x,y);ctx.rotate(r.pose.angle);ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(10,-4);ctx.lineTo(10,4);ctx.closePath();ctx.fillStyle="#fff";ctx.fill();ctx.restore();}
    }
  }
  return {create,map};
})();
