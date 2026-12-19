import {chromium} from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs';
const out='fidelity-artifact';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1200,height:700},deviceScaleFactor:1});
 await page.goto('https://shalimoosavi.github.io/SAYANJALI_NEXUS/about/',{waitUntil:'networkidle'});
 const img=page.locator('.founder-profile img').first();await img.waitFor();
 const src=await img.evaluate(e=>e.currentSrc);
 await img.evaluate(e=>{e.style.cssText='display:block;width:380px;height:380px;object-fit:cover;background:#0a0a0a;border-radius:0';});
 const live=await sharp(await img.screenshot()).resize(380,380,{fit:"fill"}).png().toBuffer();
 const candidate=fs.readFileSync('assets/img/team/syed-ali-hasan-moosavi-480.jpg');
 await page.setContent('<img id="candidate" style="display:block;width:380px;height:380px;object-fit:cover;background:#0a0a0a" src="data:image/jpeg;base64,'+candidate.toString('base64')+'">');
 await page.locator('#candidate').evaluate(e=>e.decode());
 const next=await sharp(await page.locator('#candidate').screenshot()).resize(380,380,{fit:'fill'}).png().toBuffer();
 const norm=b=>sharp(b).removeAlpha().raw().toBuffer();
 const a=await norm(live),b=await norm(next);let sum=0,max=0,changed=0,signed=0;
 for(let i=0;i<a.length;i++){const d=b[i]-a[i];sum+=Math.abs(d);signed+=d;max=Math.max(max,Math.abs(d));if(Math.abs(d)>5)changed++;}
 const result={liveUrl:src,width:380,height:380,meanAbsoluteChannelDifference:sum/a.length,meanSignedChannelDifference:signed/a.length,maxChannelDifference:max,fractionChannelsDifferenceOver5:changed/a.length,method:'Chromium element screenshots at 380 square, same black background; live left, candidate right. Differences include resampling and encoding.'};
 fs.writeFileSync(out+'/metrics.json',JSON.stringify(result,null,2));
 await sharp({create:{width:760,height:380,channels:3,background:'#0a0a0a'}}).composite([{input:live,left:0,top:0},{input:next,left:380,top:0}]).png().toFile(out+'/live-left-candidate-right.png');
 console.log(JSON.stringify(result,null,2));
}finally{await browser.close();}
