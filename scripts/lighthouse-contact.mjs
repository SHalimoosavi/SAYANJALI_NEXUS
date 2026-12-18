import {spawn,spawnSync} from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import os from "node:os";
const root=process.cwd(),port=8765,report=path.join(os.tmpdir(),"sayanjali-contact-lighthouse.json");
const site=JSON.parse(fs.readFileSync(path.join(root,"data/site.json"),"utf8"));
const localBase="http://127.0.0.1:"+port+"/SAYANJALI_NEXUS/";
const chrome=spawnSync("node",["-e","process.stdout.write(require('playwright').chromium.executablePath())"],{encoding:"utf8"});
if(chrome.status!==0||!chrome.stdout.trim())throw new Error("Playwright Chromium executable not found.");
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".ico":"image/x-icon",".json":"application/json"};
const basePath="/SAYANJALI_NEXUS/";
const server=http.createServer((req,res)=>{
 try{
  const url=new URL(req.url,"http://127.0.0.1"),relative=url.pathname.startsWith(basePath)?url.pathname.slice(basePath.length):url.pathname.slice(1);
  let filePath=relative||"index.html";if(filePath.endsWith("/"))filePath+="index.html";
  const file=path.resolve(root,filePath);
  if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(error,data)=>{if(error){res.writeHead(404).end("Not found");return;}const body=path.extname(file)===".html"?Buffer.from(data.toString("utf8").split(site.siteUrl).join(localBase)):data;res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream"}).end(body);});
 }catch{res.writeHead(400).end("Bad request");}
});
const url="http://127.0.0.1:"+port+basePath+"contact/";
try{
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",resolve);});
 const ready=await fetch(url);if(!ready.ok)throw new Error("Contact preview returned HTTP "+ready.status);
 const args=["--yes","lighthouse",url,"--chrome-path="+chrome.stdout.trim(),"--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage","--preset=desktop","--throttling-method=provided","--max-wait-for-load=20000","--max-wait-for-fcp=30000","--only-categories=performance,accessibility,best-practices,seo","--output=json","--output-path="+report,"--quiet"];
 let audit={status:1,signal:null},attempt=0,output="";
 while(attempt<3){attempt++;const run=await new Promise((resolve,reject)=>{const child=spawn("npx",["--yes","--prefer-online",...args.slice(1)],{stdio:["ignore","pipe","pipe"]});let stdout="",stderr="";const timer=setTimeout(()=>{child.kill("SIGTERM");reject(new Error("Lighthouse audit exceeded 300 seconds"));},300000);child.stdout.on("data",c=>stdout+=c);child.stderr.on("data",c=>stderr+=c);child.once("error",e=>{clearTimeout(timer);reject(e);});child.once("close",(status,signal)=>{clearTimeout(timer);resolve({status,signal,stdout,stderr});});});audit=run;output=run.stdout+"\\n"+run.stderr;if(run.stdout)process.stdout.write(run.stdout);if(run.stderr)process.stderr.write(run.stderr);if(run.status===0)break;const retryable=/npm error code E404[\\s\\S]*ws-8\\.23\\.4\\.tgz/i.test(output);if(!retryable||attempt===3)break;console.warn("Transient npm registry 404 for ws-8.23.4; retrying Lighthouse install ("+attempt+"/3).");await new Promise(resolve=>setTimeout(resolve,4000*attempt));}
 if(audit.status!==0)throw new Error("Lighthouse command failed after "+attempt+" attempt(s), exit code "+audit.status+" (signal: "+audit.signal+")");
 const result=JSON.parse(fs.readFileSync(report,"utf8"));
 const performance=result.categories.performance;
 const metricIds=["first-contentful-paint","largest-contentful-paint","speed-index","total-blocking-time","cumulative-layout-shift","interactive"];
 const metrics=Object.fromEntries(metricIds.map(id=>{const audit=result.audits[id];return [id,audit?{score:audit.score,displayValue:audit.displayValue||null,numericValue:audit.numericValue??null,scoreDisplayMode:audit.scoreDisplayMode}:null];}));
 console.log("Lighthouse Contact diagnostics:",JSON.stringify({runtimeError:result.runtimeError||null,finalDisplayedUrl:result.finalDisplayedUrl||null,requestedUrl:result.requestedUrl||null,fetchTime:result.fetchTime||null,performanceScore:performance?.score??null,performanceScoreDisplayMode:performance?.scoreDisplayMode||null,metrics},null,2));
 const scores=Object.fromEntries(["performance","accessibility","best-practices","seo"].map(k=>[k,result.categories[k].score===null?null:Math.round(result.categories[k].score*100)]));
 console.log("Lighthouse Contact scores:",JSON.stringify(scores));
 for(const [category,score] of Object.entries(scores))if(score<90)console.error("Target missed:",category,score,"(target 90+)");
 if(Object.values(scores).some(score=>score<90))process.exitCode=1;
}finally{await new Promise(resolve=>server.close(resolve));}
