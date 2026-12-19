import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {chromium} from 'playwright';
const root=process.cwd(),base='/SAYANJALI_NEXUS/',out='artifacts/team';
fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.avif':'image/avif','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=new URL(req.url,'http://localhost').pathname;if(!p.startsWith(base)){res.writeHead(404).end();return;}p=p.slice(base.length);if(!p||p.endsWith('/'))p+='index.html';const f=path.resolve(root,p);if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(f,(e,b)=>{if(e){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'}).end(b);});});
await new Promise(r=>server.listen(4174,'127.0.0.1',r));
const browser=await chromium.launch({headless:true}),page=await browser.newPage(),rows=[],errors=[];
const site=JSON.parse(fs.readFileSync('data/site.json'));
await page.route(site.siteUrl+'**',async route=>{const u=new URL(route.request().url());const rel=u.pathname.startsWith(base)?u.pathname.slice(base.length):u.pathname.slice(1);const f=path.resolve(root,rel);try{if(!f.startsWith(root+path.sep))throw Error();await route.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});}catch{await route.fulfill({status:404,body:'Not found'});}});
try{
for(const width of [320,375,768,1024,1440]){
 await page.setViewportSize({width,height:900});
 for(const route of ['founder-team','about']){
  await page.goto('http://127.0.0.1:4174'+base+route+'/',{waitUntil:'networkidle'});
  await page.evaluate(async()=>{await document.fonts.ready;for(const i of document.images){i.loading='eager';try{await i.decode();}catch{}}});
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))errors.push(route+' horizontal overflow at '+width);
  if(route==='founder-team'){
   const measurements=await page.locator('[data-team-card]').evaluateAll(cards=>cards.map(c=>{const f=c.querySelector('[data-team-portrait]'),r=f.getBoundingClientRect(),cr=c.getBoundingClientRect(),i=f.querySelector('img'),ir=i?.getBoundingClientRect(),details=c.querySelector('.team-details'),badge=details?.querySelector('.badge'),br=badge?.getBoundingClientRect(),dr=details?.getBoundingClientRect();return {person:c.querySelector('h3').textContent,width:r.width,height:r.height,overflow:!!ir&&(ir.left<cr.left-.1||ir.right>cr.right+.1||ir.top<cr.top-.1||ir.bottom>cr.bottom+.1),badgeOverflow:!!badge&&!!br&&!!dr&&(br.left<dr.left-.1||br.right>dr.right+.1||badge.scrollWidth>badge.clientWidth+1),loaded:!i||i.naturalWidth>0};}));
   if(measurements.length!==4)errors.push('Expected four cards');
   const ref=measurements[0];for(const m of measurements){rows.push({viewport:width,...m});if(Math.abs(m.width-ref.width)>.1||Math.abs(m.height-ref.height)>.1||Math.abs(m.width-m.height)>.1||m.overflow||m.badgeOverflow||!m.loaded)errors.push(JSON.stringify({width,m,ref}));}
  }
  await page.screenshot({path:out+'/'+route+'-'+width+'.png',fullPage:true});
 }
}
}finally{await browser.close();await new Promise(r=>server.close(r));}
const table=['| Person | Viewport | Width | Height |','|---|---:|---:|---:|',...rows.map(r=>'| '+r.person+' | '+r.viewport+' | '+r.width+' | '+r.height+' |')].join('\n');
fs.writeFileSync(out+'/sizes.md',table+'\n');fs.writeFileSync(out+'/sizes.json',JSON.stringify(rows,null,2));
if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,table+'\n');
console.log(table);if(errors.length)throw Error(errors.join('\n'));
