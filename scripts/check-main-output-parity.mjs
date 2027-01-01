import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
// Compare generated published pages with the checked-out main revision.
// Only the selector and alternate-language annotations are excluded.
const base=process.env.I18N_BASE_REF||'origin/main';
const normalize=s=>s.replace(/<nav class="language-selector[^"]*"[^>]*>[\s\S]*?<\/nav>/g,'').replace(/<link rel="alternate" hreflang="[^"]*"[^>]*>/g,'');
const files=execFileSync('git',['ls-tree','-r','--name-only',base],{encoding:'utf8'}).split('\n').filter(p=>p.endsWith('.html')&&(p==='index.html'||p==='404.html'||p.endsWith('/index.html'))&&!p.startsWith('node_modules/'));
let failures=0,checked=0;
for(const p of files){
 if(!fs.existsSync(p)){console.error('Missing generated page:',p);failures++;continue;}
 const before=execFileSync('git',['show',base+':'+p],{encoding:'utf8',maxBuffer:20*1024*1024});
 const after=fs.readFileSync(p,'utf8');checked++;
 if(normalize(before)!==normalize(after)){console.error('Output differs beyond selector/hreflang:',p);failures++;}
}
console.log('Compared',checked,'main HTML files; differences:',failures);
if(!checked||failures)process.exitCode=1;
