import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd();
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.json':'application/json'};
const server=http.createServer((req,res)=>{
 const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/SAYANJALI_NEXUS\//,'').replace(/^\//,'');
 const file=path.resolve(root,rel.endsWith('/')?rel+'index.html':rel||'index.html');
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 try{res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(fs.readFileSync(file));}catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(4174,'127.0.0.1',r));
const browser=await chromium.launch();let failed=false;
fs.mkdirSync('artifacts/contrast',{recursive:true});
try{
 for(const width of [320,375,768,1024,1440]){
  const context=await browser.newContext({viewport:{width,height:900}});
  const page=await context.newPage();
  const locale=process.env.SCREENSHOT_LOCALE||'en';
  await page.goto('http://127.0.0.1:4174/SAYANJALI_NEXUS/'+(locale==='ar'?'ar/':''),{waitUntil:'networkidle'});
  if([375,1440].includes(width)){
   const selector=page.locator('.language-selector details');
   if(await selector.count()!==1)throw new Error('Expected one language selector');
   await page.screenshot({path:'artifacts/contrast/selector-'+locale+'-'+width+'-closed.png'});
   await selector.locator('summary').click();
   await page.screenshot({path:'artifacts/contrast/selector-'+locale+'-'+width+'-open.png'});
   await selector.locator('summary').click();
  }
  for(const state of ['default','selector','menu']){
   if(state==='selector'){const s=page.locator('.language-selector summary');if(await s.count())await s.click();}
   if(state==='menu'){const m=page.locator('.menu-toggle');if(await m.isVisible())await m.click();}
   await page.screenshot({path:'artifacts/contrast/'+locale+'-'+width+'-'+state+'.png',fullPage:true});
   const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
   const violations=result.violations.filter(v=>v.id==='color-contrast'||v.id==='svg-img-alt'||v.id==='button-name'||v.id==='link-name');
   if(violations.length){failed=true;console.error(width,state,JSON.stringify(violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))));}
   const incomplete=result.incomplete.filter(v=>v.id==='color-contrast');
   if(incomplete.length)console.warn(width,state,'Manual contrast review needed',JSON.stringify(incomplete.map(v=>v.nodes.map(n=>n.target))));
  }
  await context.close();
 }
}finally{await browser.close();server.close();}
if(failed)process.exitCode=1;
