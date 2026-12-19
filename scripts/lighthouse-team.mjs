import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {chromium} from 'playwright';
const root=process.cwd(),base='/SAYANJALI_NEXUS/',local='http://127.0.0.1:8767'+base,site=JSON.parse(fs.readFileSync('data/site.json')),out='artifacts/lighthouse';
fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.avif':'image/avif','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon'};
const server=http.createServer((req,res)=>{let p=new URL(req.url,'http://localhost').pathname;if(!p.startsWith(base)){res.writeHead(404).end();return;}p=p.slice(base.length);if(!p||p.endsWith('/'))p+='index.html';const f=path.resolve(root,p);if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(f,(e,b)=>{if(e){res.writeHead(404).end();return;}if(f.endsWith('.html'))b=Buffer.from(b.toString().split(site.siteUrl).join(local));res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'}).end(b);});});
await new Promise(r=>server.listen(8767,'127.0.0.1',r));
let failed=false;
try{
for(const route of ['founder-team/','about/','','contact/']){
 const name=route.replace('/','')||'home',file=out+'/'+name+'.json';
 // Async spawn keeps the preview server responsive.
 const {spawn}=await import('node:child_process');
 const args=['--yes','lighthouse',local+route,'--chrome-path='+chromium.executablePath(),'--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage','--preset=desktop','--throttling-method=provided','--only-categories=performance,accessibility,best-practices,seo','--output=json','--output-path='+file,'--quiet'];
 const code=await new Promise((resolve,reject)=>{const c=spawn('npx',args,{stdio:'inherit'});c.on('error',reject);c.on('close',resolve);});
 if(code!==0)throw Error('Lighthouse failed for '+name+': '+code);
 const report=JSON.parse(fs.readFileSync(file)),scores={};for(const [k,min] of Object.entries({performance:90,accessibility:95,'best-practices':95,seo:100})){scores[k]=Math.round(report.categories[k].score*100);if(scores[k]<min)failed=true;}
 console.log(name,JSON.stringify(scores));if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'\n'+name+': '+JSON.stringify(scores)+'\n');
}
}finally{await new Promise(r=>server.close(r));}
if(failed)throw Error('Lighthouse threshold not met');
