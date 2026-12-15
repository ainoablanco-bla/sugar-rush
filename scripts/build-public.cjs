"use strict";
const fs=require("node:fs/promises"),path=require("node:path");
async function build(){
  const root=path.resolve(__dirname,".."),names=["catalog","track","race","physics","presentation","wallet","renderer2d","network-firebase","network","lobby","game"];
  await fs.mkdir(path.join(root,"public/js"),{recursive:true});await fs.mkdir(path.join(root,"public/css"),{recursive:true});
  for(const name of names)await fs.copyFile(path.join(root,"js",name+".js"),path.join(root,"public/js",name+".js"));
  await fs.copyFile(path.join(root,"css/styles.css"),path.join(root,"public/css/styles.css"));
  await require("esbuild").build({entryPoints:[path.join(root,"js/firebase-sdk.js")],bundle:true,minify:true,format:"iife",platform:"browser",target:"es2020",outfile:path.join(root,"public/js/firebase-client.js")});
  console.log("Public: HTML, CSS i scripts del joc preparats.");
}
build().catch(error=>{console.error(error);process.exitCode=1;});
