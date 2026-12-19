import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import {chromium} from "playwright";
const root=process.cwd(),basePath="/SAYANJALI_NEXUS/",siteUrl="https://shalimoosavi.github.io/SAYANJALI_NEXUS/";
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".avif":"image/avif",".ico":"image/x-icon",".json":"application/json"};
const server=http.createServer((req,res)=>{const u=new URL(req.url,"http://127.0.0.1");let rel=u.pathname.startsWith(basePath)?u.pathname.slice(basePath.length):u.pathname.slice(1);if(!rel)rel="index.html";if(rel.endsWith("/"))rel+="index.html";const file=path.resolve(root,rel);if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404).end("Not found");return;}const body=path.extname(file)===".html"?Buffer.from(b.toString("utf8").split(siteUrl).join("http://127.0.0.1:4174"+basePath)):b;res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream"}).end(body);});});
let browser;
try{
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(4174,"127.0.0.1",resolve);});
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage();
 for(const width of [375,1440]){
  await page.setViewportSize({width,height:width===375?812:1000});
  await page.goto("http://127.0.0.1:4174"+basePath+"founder-team/",{waitUntil:"networkidle"});
  const portrait=page.locator("[data-team-portrait] img").first();
  await portrait.waitFor({state:"visible"});
  await portrait.scrollIntoViewIfNeeded();
  await portrait.evaluate(img=>img.decode());
  const section=page.locator("[data-team-card]").filter({has:page.locator("img")}).first().locator("xpath=ancestor::section[1]");
  if(!(await section.isVisible()))throw new Error("Leadership section is not visible at "+width+"px");
  const out=path.join(root,"artifacts","screenshots","director-leadership-"+width+".png");
  fs.mkdirSync(path.dirname(out),{recursive:true});
  await section.screenshot({path:out});
  console.log("Captured "+out);
 }
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
