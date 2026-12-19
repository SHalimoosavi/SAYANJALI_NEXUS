import { chromium } from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs';
const out='fidelity-artifact'; fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage({viewport:{width:1200,height:700},deviceScaleFactor:1});
 const url='https://shalimoosavi.github.io/SAYANJALI_NEXUS/about/';
 await page.goto(url,{waitUntil:'networkidle'});
 const img=page.locator('.founder-profile img').first();
 await img.waitFor();
 const src=await img.evaluate(e=>e.currentSrc);
 const response=await page.request.get(src); if(!response.ok())throw Error('Live image HTTP '+response.status());
 const live=await response.body();
 const candidate=fs.readFileSync('assets/img/team/syed-ali-hasan-moosavi-480.jpg');
 const size=380;
 const norm=async b=>sharp(b).resize(size,size,{fit:'cover'}).removeAlpha().raw().toBuffer();
 const a=await norm(live),b=await norm(candidate);
 let sum=0,max=0,changed=0;for(let i=0;i<a.length;i++){let d=Math.abs(a[i]-b[i]);sum+=d;max=Math.max(max,d);if(d>5)changed++;}
 const result={liveUrl:src,width:size,height:size,meanAbsoluteChannelDifference:sum/a.length,maxChannelDifference:max,fractionChannelsDifferenceOver5:changed/a.length,method:'Live currentSrc and generated JPEG, both decoded and cover-resized to 380 square; no color correction.'};
 fs.writeFileSync(out+'/metrics.json',JSON.stringify(result,null,2));
 await sharp({create:{width:size*2,height:size,channels:3,background:'#ffffff'}}).composite([{input:a,raw:{width:size,height:size,channels:3},left:0,top:0},{input:b,raw:{width:size,height:size,channels:3},left:size,top:0}]).png().toFile(out+'/live-left-candidate-right.png');
 console.log(JSON.stringify(result,null,2));
} finally {await browser.close();}
