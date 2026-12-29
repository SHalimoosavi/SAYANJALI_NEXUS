import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {chromium} from "playwright";
const root=path.resolve("_site");
const localeRoot=path.join(root,"pt-br");
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
const pages=walk(localeRoot).filter(file=>file.endsWith(".html"));
assert.equal(pages.length,44,"Expected current 44 localized preview pages");
const routes=pages.map(file=>"/"+path.relative(root,file).replaceAll(path.sep,"/").replace(/index\.html$/,""));
const browser=await chromium.launch({headless:true});
fs.mkdirSync(path.join(root,"browser-screenshots"),{recursive:true});
const results=[];
try{
 for(const width of [320,375,768,1024,1440]){
  const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1});
  await page.route("https://shalimoosavi.github.io/SAYANJALI_NEXUS/**",async routeRequest=>{
   const requested=new URL(routeRequest.request().url());
   const localPath=requested.pathname.replace(/^\/SAYANJALI_NEXUS\//,"/");
   const response=await routeRequest.fetch({url:"http://127.0.0.1:4173"+localPath+requested.search});
   await routeRequest.fulfill({response});
  });
  for(const route of routes){
   const response=await page.goto("http://127.0.0.1:4173"+route,{waitUntil:"networkidle"});
   assert.ok(response&&response.status()===200,"HTTP failure at "+width+"px: "+route);
   const state=await page.evaluate(()=>({lang:document.documentElement.lang,scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth,title:document.title}));
   assert.equal(state.lang,"pt-BR","Wrong language at "+route);
   assert.ok(state.title.length>0,"Missing page title at "+route);
   assert.ok(state.scrollWidth<=state.clientWidth+1,"Horizontal overflow at "+width+"px: "+route+" ("+state.scrollWidth+">"+state.clientWidth+")");
  }
  await page.goto("http://127.0.0.1:4173/pt-br/",{waitUntil:"networkidle"});
  await page.screenshot({path:"_site/browser-screenshots/pt-br-"+width+".png",fullPage:true});
  results.push({width,pages:routes.length,horizontalOverflow:false,screenshot:"browser-screenshots/pt-br-"+width+".png"});
  await page.close();
 }
}finally{await browser.close();}
console.log(JSON.stringify({locale:"pt-BR",pageCount:pages.length,viewports:results},null,2));
