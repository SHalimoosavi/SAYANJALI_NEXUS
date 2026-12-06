import {spawn,spawnSync} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const port=8765,report="/tmp/sayanjali-careers-lighthouse.json";
const chrome=spawnSync("node",["-e","process.stdout.write(require('playwright').chromium.executablePath())"],{encoding:"utf8"});
if(chrome.status!==0||!chrome.stdout.trim())throw new Error("Playwright Chromium executable not found.");
const previewRoot=fs.mkdtempSync(path.join(os.tmpdir(),"sayanjali-pages-"));
fs.symlinkSync(process.cwd(),path.join(previewRoot,"SAYANJALI_NEXUS"),"dir");
const server=spawn("python3",["-m","http.server",String(port),"--bind","127.0.0.1","--directory",previewRoot],{stdio:"ignore"});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const url="http://127.0.0.1:"+port+"/SAYANJALI_NEXUS/careers/";
try{
 let ready=false;
 for(let i=0;i<30;i++){try{const r=await fetch(url);if(r.ok){ready=true;break;}}catch{}await sleep(500);}
 if(!ready)throw new Error("Static preview server did not become ready.");
 const audit=spawnSync("npx",["--yes","lighthouse",url,"--chrome-path="+chrome.stdout.trim(),"--chrome-flags=--headless --no-sandbox","--only-categories=performance,accessibility,best-practices,seo","--output=json","--output-path="+report,"--quiet"],{encoding:"utf8",stdio:"inherit",timeout:180000});
 if(audit.status!==0)throw new Error("Lighthouse command failed with exit code "+audit.status);
 const result=JSON.parse(fs.readFileSync(report,"utf8"));
 const scores=Object.fromEntries(["performance","accessibility","best-practices","seo"].map(k=>[k,Math.round((result.categories[k].score||0)*100)]));
 console.log("Lighthouse Careers scores:",JSON.stringify(scores));
 for(const [category,score] of Object.entries(scores))if(score<90)console.error("Target missed:",category,score,"(target 90+)");
 if(Object.values(scores).some(score=>score<90))process.exitCode=1;
}finally{server.kill("SIGTERM");fs.rmSync(previewRoot,{recursive:true,force:true});}
