import {spawn,spawnSync} from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import os from "node:os";

const root=process.cwd(),port=8766;
const reportDir=process.env.LIGHTHOUSE_REPORT_DIR||path.join(os.tmpdir(),"sayanjali-global-operations-lighthouse");
const site=JSON.parse(fs.readFileSync(path.join(root,"data/site.json"),"utf8"));
const basePath="/SAYANJALI_NEXUS/";
const localBase="http://127.0.0.1:"+port+basePath;
const routes=["/global-operations/","/global-operations/data-entry-processing/","/global-operations/virtual-assistance/","/global-operations/lead-generation/","/global-operations/email-chat-support/","/global-operations/voice-call-centre/","/global-operations/crm-management/","/global-operations/accounting-documentation/","/global-operations/it-technical-support/"];
const chrome=spawnSync("node",["-e","process.stdout.write(require('playwright').chromium.executablePath())"],{encoding:"utf8"});
if(chrome.status!==0||!chrome.stdout.trim())throw new Error("Playwright Chromium executable not found.");
fs.mkdirSync(reportDir,{recursive:true});
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".avif":"image/avif",".ico":"image/x-icon",".json":"application/json",".txt":"text/plain"};
const server=http.createServer((req,res)=>{
 try{
  const url=new URL(req.url,"http://127.0.0.1"),relative=url.pathname.startsWith(basePath)?url.pathname.slice(basePath.length):url.pathname.slice(1);
  let filePath=relative||"index.html";if(filePath.endsWith("/"))filePath+="index.html";
  const file=path.resolve(root,filePath);
  if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(error,data)=>{if(error){res.writeHead(404).end("Not found");return;}const body=path.extname(file)===".html"?Buffer.from(data.toString("utf8").split(site.siteUrl).join(localBase)):data;res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream"}).end(body);});
 }catch{res.writeHead(400).end("Bad request");}
});
const run=(args)=>new Promise((resolve,reject)=>{const child=spawn("npx",args,{stdio:"inherit"});const timer=setTimeout(()=>{child.kill("SIGTERM");reject(new Error("Lighthouse exceeded 300 seconds"));},300000);child.once("error",error=>{clearTimeout(timer);reject(error);});child.once("close",(code,signal)=>{clearTimeout(timer);resolve({code,signal});});});
const summary=[];
try{
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",resolve);});
 for(const route of routes){
  const url=localBase+route.replace(/^\//,"");
  const ready=await fetch(url);if(!ready.ok)throw new Error(route+" preview returned HTTP "+ready.status);
  const file=path.join(reportDir,route.replaceAll("/","_").replace(/^_+|_+$/g,"")+".json");
  const args=["--yes","lighthouse",url,"--chrome-path="+chrome.stdout.trim(),"--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage","--preset=desktop","--throttling-method=provided","--max-wait-for-load=20000","--max-wait-for-fcp=30000","--only-categories=performance,accessibility,best-practices,seo","--output=json","--output-path="+file,"--quiet"];
  const status=await run(args);if(status.code!==0)throw new Error("Lighthouse failed for "+route+" with exit code "+status.code);
  const result=JSON.parse(fs.readFileSync(file,"utf8"));
  const scores=Object.fromEntries(["performance","accessibility","best-practices","seo"].map(k=>[k,result.categories[k].score===null?null:Math.round(result.categories[k].score*100)]));
  const metrics=Object.fromEntries(["first-contentful-paint","largest-contentful-paint","speed-index","total-blocking-time","cumulative-layout-shift"].map(k=>{const a=result.audits[k];return [k,a?{displayValue:a.displayValue||null,numericValue:a.numericValue??null}:null];}));
  const item={route,scores,metrics,requestedUrl:result.requestedUrl,finalDisplayedUrl:result.finalDisplayedUrl,fetchTime:result.fetchTime};
  summary.push(item);console.log("GLOBAL OPERATIONS LIGHTHOUSE:",JSON.stringify(item));
  const cls=metrics["cumulative-layout-shift"]?.numericValue??Infinity;
  if(scores.performance<90||scores.accessibility<95||scores["best-practices"]<95||scores.seo!==100||cls>0.02)throw new Error("Acceptance threshold missed for "+route+": "+JSON.stringify({scores,cls}));
 }
 fs.writeFileSync(path.join(reportDir,"summary.json"),JSON.stringify(summary,null,2)+"\n");
 console.log("All nine Global Operations Lighthouse audits met Performance >=90, Accessibility >=95, Best Practices >=95, SEO =100 and CLS <=0.02.");
}finally{await new Promise(resolve=>server.close(resolve));}
