import fs from 'node:fs';
import path from 'node:path';
const [base, branch] = process.argv.slice(2);
if (!base || !branch) throw new Error('Usage: compare-english-main.mjs baseline branch');
const excluded = new Set(['.git','node_modules','_site','templates','source-assets','pt-br']);
function inventory(root) {
  const files = [];
  function walk(dir, rel='') {
    for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
      const name=entry.name, p=rel ? rel+'/'+name : name;
      if (excluded.has(name)) continue;
      if (entry.isDirectory()) walk(path.join(dir,name),p);
      else if (entry.isFile() && (p.endsWith('.html') || p==='sitemap.xml' || p==='robots.txt' || /^llms.*\.txt$/.test(p))) files.push(p);
    }
  }
  walk(root); return files.sort();
}
function normalize(p,s) {
  if (p.endsWith('.html')) {
    s=s.replace(/<nav class="language-selector(?: wrap)?"[^>]*>[\s\S]*?<\/nav>/g,'')
       .replace(/<link rel="alternate" hreflang="[^"]*"[^>]*>/g,'');
    if (p==='404.html') s=s.replace(/<script>(?:(?!<\/script>)[\s\S])*?location\.pathname\.includes\("\/pt-br\/"\)(?:(?!<\/script>)[\s\S])*?<\/script>/g,'');
  }
  if (p==='sitemap.xml') {
    s=s.replace(/<url>[\s\S]*?<\/url>/g, block => /<loc>[^<]*\/pt-br\//.test(block) ? '' : block.replace(/<xhtml:link rel="alternate" hreflang="[^"]*" href="[^"]*"\/>/g,''));
    s=s.replace(/ xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/g,'').replace(/^\s*$/gm,'').replace(/\n{2,}/g,'\n');
  }
  return s;
}
const a=inventory(base), b=inventory(branch);
let failures=0;
for (const p of new Set([...a,...b])) {
  if (!a.includes(p)||!b.includes(p)) { console.log('Inventory mismatch:',p); failures++; continue; }
  const x=normalize(p,fs.readFileSync(path.join(base,p),'utf8')), y=normalize(p,fs.readFileSync(path.join(branch,p),'utf8'));
  if (x!==y) { console.log('Content mismatch:',p); let i=0; while(i<x.length && x[i]===y[i]) i++; console.log('First difference at',i,'baseline:',JSON.stringify(x.slice(Math.max(0,i-100),i+350)),'branch:',JSON.stringify(y.slice(Math.max(0,i-100),i+350))); failures++; }
}
console.log('Compared',a.length,'baseline files;',failures,'differences.');
if (failures) process.exitCode=1;
