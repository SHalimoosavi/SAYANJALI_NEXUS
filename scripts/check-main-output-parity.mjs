import fs from 'node:fs';
import path from 'node:path';
const baseline=process.argv[2];
if(!baseline)throw Error('Usage: check-main-output-parity.mjs <built-main-directory>');
const normalize=s=>s.replace(/<nav class="language-selector(?: wrap)?"[^>]*>[\s\S]*?<\/nav>/g,'').replace(/<link rel="alternate" hreflang="[^"]*"[^>]*>/g,'').replace(/<script>(?:(?!<\/script>)[\s\S])*?location\.pathname\.includes\("\/pt-br\/"\)(?:(?!<\/script>)[\s\S])*?<\/script>/g,'');
function inventory(root,rel=''){
 const out=[];
 for(const e of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){
  const p=rel?rel+'/'+e.name:e.name;
  if(e.isDirectory()){if(!['.git','node_modules','_site','source-assets','pt-br','ar','templates'].includes(e.name))out.push(...inventory(root,p));}
  else if(p.endsWith('.html'))out.push(p);
 }
 return out.sort();
}
const a=inventory(baseline),b=inventory('.');let failures=0;
for(const p of new Set([...a,...b])){
 if(!a.includes(p)||!b.includes(p)){console.log('Inventory mismatch:',p);failures++;continue;}
 const x=normalize(fs.readFileSync(path.join(baseline,p),'utf8')),y=normalize(fs.readFileSync(p,'utf8'));
 if(x!==y){let i=0;while(i<x.length&&x[i]===y[i])i++;console.log('Content mismatch:',p,'at',i,'main:',JSON.stringify(x.slice(Math.max(0,i-80),i+250)),'branch:',JSON.stringify(y.slice(Math.max(0,i-80),i+250)));failures++;}
}
console.log('Compared',a.length,'built main HTML files; differences:',failures);
if(!a.length||failures)process.exitCode=1;
