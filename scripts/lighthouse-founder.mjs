import {spawn,spawnSync} from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import os from "node:os";
const root=process.cwd(),port=8766,report=path.join(os.tmpdir(),"sayanjali-about-lighthouse.json");
const site=JSON.parse(fs.readFileSync(path.join(root,"data/site.json"),"utf8"));
const basePath="/SAYANJALI_NEXUS/",localBase="http://127.0.0.1:"+port+basePath;
const chrome=spawnSync("node",["-e","process.stdout.write(require('playwright').chromium.executablePath())"],{encoding:"utf8"});
if(chrome.status!==0||!chrome.stdout.trim())throw new Error("Playwright Chromium executable not found");
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".avif":"image/avif",".ico":"image/x-icon",".json":"application/json"};
const server=http.createServer((req,res)=>{const u=new URL(req.url,"http://127.0.0.1"),rel=u.pathname.startsWith(basePath)?u.pathname.slice(basePath.length):u.pathname.slice(1);let name=rel||"index.html";if(name.endsWith("/"))name+="index.html";const file=path.resolve(root,name);if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(file,(e,bytes)=>{if(e){res.writeHead(404).end();return;}const body=path.extname(file)===".html"?Buffer.from(bytes.toString("utf8").split(site.siteUrl).join(localBase)):bytes;res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream"}).end(body);});});
const url=localBase+"about/";
try{
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",resolve);});
 const response=await fetch(url);if(!response.ok)throw new Error("About preview returned HTTP "+response.status);
 const args=["--yes","lighthouse",url,"--chrome-path="+chrome.stdout.trim(),"--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage","--preset=desktop","--throttling-method=provided","--max-wait-for-load=20000","--max-wait-for-fcp=30000","--only-categories=performance,accessibility,best-practices,seo","--output=json","--output-path="+report,"--quiet"];
 const run=await new Promise((resolve,reject)=>{const child=spawn("npx",args,{stdio:"inherit"}),timer=setTimeout(()=>{child.kill("SIGTERM");reject(new Error("Lighthouse audit exceeded 300 seconds"));},300000);child.once("error",error=>{clearTimeout(timer);reject(error);});child.once("close",(code,signal)=>{clearTimeout(timer);resolve({code,signal});});});
 if(run.code!==0)throw new Error("Lighthouse command failed: "+run.code+" "+run.signal);
 const result=JSON.parse(fs.readFileSync(report,"utf8"));
 const scores=Object.fromEntries(["performance","accessibility","best-practices","seo"].map(k=>[k,Math.round(result.categories[k].score*100)]));
 console.log("Lighthouse About scores:",JSON.stringify(scores));
 const minimums={performance:90,accessibility:95,"best-practices":95,seo:100};for(const [key,minimum] of Object.entries(minimums))if(scores[key]<minimum){console.error("Lighthouse "+key+" score "+scores[key]+" is below "+minimum);process.exitCode=1;}
}finally{await new Promise(resolve=>server.close(resolve));}
