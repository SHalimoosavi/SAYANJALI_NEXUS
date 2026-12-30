import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {chromium} from "playwright";
const root=path.resolve("_site");
const localeRoot=path.join(root,"pt-br");
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
const pages=walk(localeRoot).filter(file=>file.endsWith(".html"));
assert.equal(pages.length,49,"Expected current 49 localized preview pages");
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

// Language selector: same page in the other language, with and without JavaScript.
{
 const browser=await chromium.launch({headless:true});
 const site="https://shalimoosavi.github.io/SAYANJALI_NEXUS/";
 const failures=[];
 for(const javaScriptEnabled of [true,false])for(const width of [375,1440]){
  const context=await browser.newContext({javaScriptEnabled,viewport:{width,height:900}});
  const page=await context.newPage();
  await page.route(site+"**",async request=>{
   const url=new URL(request.request().url());
   const response=await request.fetch({url:"http://127.0.0.1:4173/"+url.pathname.replace(/^\/SAYANJALI_NEXUS\//,"")});
   await request.fulfill({response});
  });
  for(const route of ["","about/","products/","careers/"]){
   for(const [from,to,lang] of [["pt-br/"+route,route,"en-IN"],[route,"pt-br/"+route,"pt-BR"]]){
    const label="js="+javaScriptEnabled+" width="+width+" /"+from+" -> "+lang;
    await page.goto(site+from);
    const link=page.locator('.language-selector a[lang="'+lang+'"]');
    if(!await link.count()){failures.push(label+": no selector link");continue;}
    if(!await link.first().isVisible()){failures.push(label+": link not visible");continue;}
    await link.first().click();
    await page.waitForLoadState();
    if(page.url()!==site+to)failures.push(label+": landed on "+page.url());
   }
  }
  await context.close();
 }
 await browser.close();
 if(failures.length)throw new Error("Language selector failures ("+failures.length+"):\n"+failures.join("\n"));
 console.log("Language selector checks passed");
}
