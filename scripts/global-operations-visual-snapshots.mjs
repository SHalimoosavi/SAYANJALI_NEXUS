import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {chromium} from "playwright";

const root=process.cwd();
const baseSha=process.env.GLOBAL_OPS_BASE_SHA;
if(!baseSha)throw new Error("GLOBAL_OPS_BASE_SHA must identify the exact PR base commit.");
const baselineRoot=path.join("/tmp","sayanjali-global-operations-before-"+process.pid);
const basePath="/SAYANJALI_NEXUS/";
const routes=[
 ["pillar","/global-operations/"],
 ["lead-generation","/global-operations/lead-generation/"],
 ["virtual-assistance","/global-operations/virtual-assistance/"]
];
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".avif":"image/avif",".ico":"image/x-icon",".json":"application/json",".txt":"text/plain"};
const makeServer=rootDir=>http.createServer((req,res)=>{
 try{
  const url=new URL(req.url,"http://127.0.0.1");
  let relative=url.pathname.startsWith(basePath)?url.pathname.slice(basePath.length):url.pathname.slice(1);
  if(!relative)relative="index.html";
  if(relative.endsWith("/"))relative+="index.html";
  const file=path.resolve(rootDir,relative);
  if(file!==rootDir&&!file.startsWith(rootDir+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(error,data)=>{if(error){res.writeHead(404).end("Not found");return;}res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream"}).end(data);});
 }catch{res.writeHead(400).end("Bad request");}
});
const worktree=spawnSync("git",["worktree","add","--detach",baselineRoot,baseSha],{cwd:root,encoding:"utf8"});
if(worktree.status!==0)throw new Error("Could not create baseline worktree: "+worktree.stderr);
let browser;const servers=[];
try{
 fs.symlinkSync(path.join(root,"node_modules"),path.join(baselineRoot,"node_modules"),"dir");
 const directorProcessor=path.join(baselineRoot,"scripts/process-director-image.mjs");
 if(fs.existsSync(directorProcessor)&&fs.existsSync(path.join(baselineRoot,"data/director.json"))){
  fs.copyFileSync(path.join(root,"scripts/process-director-image.mjs"),directorProcessor);
  fs.copyFileSync(path.join(root,"data/director.json"),path.join(baselineRoot,"data/director.json"));
  const directorBuild=spawnSync(process.execPath,[directorProcessor],{cwd:baselineRoot,encoding:"utf8",stdio:"inherit"});
  if(directorBuild.status!==0)throw new Error("Baseline director image generation failed at "+baseSha);
 }
 const teamProcessor=path.join(baselineRoot,"scripts/process-team-images.mjs");
 if(fs.existsSync(teamProcessor)&&fs.existsSync(path.join(baselineRoot,"data/team.json"))){
  fs.copyFileSync(path.join(root,"scripts/process-team-images.mjs"),teamProcessor);
  const teamBuild=spawnSync(process.execPath,[teamProcessor],{cwd:baselineRoot,encoding:"utf8",stdio:"inherit"});
  if(teamBuild.status!==0)throw new Error("Baseline team image generation failed at "+baseSha);
 }
 const build=spawnSync(process.execPath,[path.join(baselineRoot,"scripts/build.mjs")],{cwd:baselineRoot,encoding:"utf8",stdio:"inherit"});
 if(build.status!==0)throw new Error("Baseline build failed at "+baseSha);
 const beforeServer=makeServer(baselineRoot),afterServer=makeServer(root);
 await Promise.all([[beforeServer,4174],[afterServer,4175]].map(([server,port])=>new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",resolve);servers.push(server);})));
 browser=await chromium.launch({headless:true});
 const out=path.join(root,"artifacts","screenshots");
 fs.mkdirSync(out,{recursive:true});
 for(const [variant,port,rootDir] of [["before",4174,baselineRoot],["after",4175,root]]){
  fs.mkdirSync(path.join(out,variant),{recursive:true});
  const page=await browser.newPage();
  await page.route("https://shalimoosavi.github.io/SAYANJALI_NEXUS/**",async route=>{
   const url=new URL(route.request().url());
   let relative=url.pathname.startsWith(basePath)?url.pathname.slice(basePath.length):url.pathname.slice(1);
   if(!relative)relative="index.html";
   if(relative.endsWith("/"))relative+="index.html";
   const file=path.resolve(rootDir,relative);
   if(file!==rootDir&&!file.startsWith(rootDir+path.sep)){await route.fulfill({status:403,body:"Forbidden"});return;}
   try{await route.fulfill({status:200,contentType:mime[path.extname(file)]||"application/octet-stream",body:fs.readFileSync(file)});}
   catch{await route.fulfill({status:404,body:"Not found"});}
  });
  for(const width of [375,1440]){
   await page.setViewportSize({width,height:1000});
   for(const [name,route] of routes){
    const response=await page.goto("http://127.0.0.1:"+port+basePath+route.slice(1),{waitUntil:"networkidle",timeout:30000});
    if(!response?.ok())throw new Error(variant+" screenshot route failed: "+route+" at "+width+"px");
    await page.evaluate(()=>document.fonts.ready.then(()=>true));
    const images=page.locator("main .ops-art img");
    for(let index=0;index<await images.count();index++){
     const image=images.nth(index);
     await image.scrollIntoViewIfNeeded();
     try{await page.waitForFunction(element=>element.complete&&element.naturalWidth>0,await image.elementHandle(),{timeout:15000});}
     catch{const state=await image.evaluate(element=>({src:element.currentSrc,complete:element.complete,naturalWidth:element.naturalWidth}));throw new Error("Screenshot illustration failed to load: "+JSON.stringify(state));}
    }
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:path.join(out,variant,"global-operations-"+name+"-"+width+".png"),fullPage:true});
   }
  }
  await page.close();
 }
 console.log("Captured six before and six after Global Operations screenshots at 375px and 1440px for pillar, Lead Generation and Virtual Assistance.");
}finally{
 if(browser)await browser.close();
 await Promise.all(servers.map(server=>new Promise(resolve=>server.close(resolve))));
 const remove=spawnSync("git",["worktree","remove","--force",baselineRoot],{cwd:root,encoding:"utf8"});
 if(remove.status!==0)console.error("Baseline worktree cleanup warning:",remove.stderr);
}
