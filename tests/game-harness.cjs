"use strict";
// Real headless Chromium through CDP. No mocked DOM or Canvas.
const fs=require("node:fs/promises"),path=require("node:path"),{spawn}=require("node:child_process"),{WebSocket}=require("ws");
const delay=(ms)=>new Promise((resolve)=>setTimeout(resolve,ms));
async function startBrowser(){
  const candidates=[process.env.BROWSER_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","/usr/bin/chromium","/usr/bin/google-chrome"].filter(Boolean);
  let executable;for(const candidate of candidates){try{await fs.access(candidate);executable=candidate;break;}catch{}}
  if(!executable)throw new Error("No s'ha trobat Chrome o Edge. Indica'n el camí amb BROWSER_PATH.");
  const profile=path.resolve(__dirname,"../.tmp/browser-"+Date.now());await fs.mkdir(profile,{recursive:true});
  const processHandle=spawn(executable,["--headless=new","--remote-debugging-port=0","--remote-debugging-address=127.0.0.1","--user-data-dir="+profile,"--no-first-run","--no-default-browser-check","--disable-background-timer-throttling","--disable-renderer-backgrounding","--disable-backgrounding-occluded-windows","--window-size=1280,1000","about:blank"],{stdio:["ignore","ignore","pipe"],windowsHide:true});
  let stderr="";
  const endpoint=await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(new Error("Chrome no ha exposat CDP: "+stderr.slice(-500))),20000);
    processHandle.once("error",(err)=>{clearTimeout(timeout);reject(err);});
    processHandle.once("exit",(code)=>{clearTimeout(timeout);reject(new Error("Chrome s'ha tancat: "+code+" "+stderr.slice(-500)));});
    processHandle.stderr.on("data",(chunk)=>{stderr+=chunk;const match=stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);if(match){clearTimeout(timeout);resolve(match[1]);}});
  });
  const socket=new WebSocket(endpoint);await new Promise((resolve,reject)=>{socket.once("open",resolve);socket.once("error",reject);});
  let counter=0;const pending=new Map(),listeners=new Map();
  socket.on("message",(data)=>{const m=JSON.parse(data);if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(new Error(m.error.message)):p.resolve(m.result);}else for(const fn of listeners.get(m.sessionId)||[])fn(m);});
  const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++counter;const timer=setTimeout(()=>{pending.delete(id);reject(new Error("CDP sense resposta: "+method+" · "+stderr.slice(-500)));},20000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params,sessionId}));});
  async function page(url,{isolated=false,initScript=null}={}){
    const context=isolated?await send("Target.createBrowserContext"):null;
    const {targetId}=await send("Target.createTarget",{url:"about:blank",newWindow:true,...(context?{browserContextId:context.browserContextId}:{})}),{sessionId}=await send("Target.attachToTarget",{targetId,flatten:true});
    const errors=[],failedRequests=[];
    listeners.set(sessionId,[(m)=>{if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method==="Runtime.consoleAPICalled"&&m.params.type==="error")errors.push(m.params.args.map((a)=>a.value||a.description).join(" "));if(m.method==="Network.responseReceived"&&m.params.response.status>=400)failedRequests.push([m.params.response.url,m.params.response.status]);}]);
    const call=(method,params)=>send(method,params,sessionId);
    await call("Runtime.enable");await call("Page.enable");await call("Network.enable");await call("Emulation.setDeviceMetricsOverride",{width:1280,height:1000,deviceScaleFactor:1,mobile:false});
    await call("Emulation.setFocusEmulationEnabled",{enabled:true});
    if(initScript)await call("Page.addScriptToEvaluateOnNewDocument",{source:initScript});
    async function evaluate(expression){const result=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;}
    await call("Page.navigate",{url});
    const p={targetId,call,evaluate,errors,failedRequests,
      async waitFor(expression,timeout=5000){const end=Date.now()+timeout;while(Date.now()<end){if(await evaluate(expression))return;await delay(30);}throw new Error("No s'ha complert: "+expression);},
      async click(id){await evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)});if(!e||e.disabled||e.closest('[hidden]'))throw Error("Botó no disponible: "+${JSON.stringify(id)});e.focus();e.click();})()`);},
      async select(id,value){await evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}));})()`);},
      async screenshot(name){const {data}=await call("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});const destination=path.resolve(__dirname,"../.tmp/"+name+".png");await fs.writeFile(destination,Buffer.from(data,"base64"));return destination;},
      async close(){await send("Target.closeTarget",{targetId});listeners.delete(sessionId);if(context)await send("Target.disposeBrowserContext",{browserContextId:context.browserContextId});}
    };
    await p.waitFor("Boolean(window.TinyRacersApp)");return p;
  }
  return {page,async close(){try{await send("Browser.close");}catch{}socket.close();if(processHandle.exitCode===null)processHandle.kill();}};
}
module.exports={startBrowser,delay};
