import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import sharp from "sharp";

const root=process.cwd();
const sourceDir=path.join(root,"source-assets");
const outputDir=path.join(root,"assets","brand");
fs.mkdirSync(outputDir,{recursive:true});
const sources={
  full:"sayanjali-nexus-logo-full.png",
  mark:"sayanjali-nexus-mark.png",
  og:"sayanjali-nexus-og-1200x630.png"
};
const sourcePath=key=>path.join(sourceDir,sources[key]);
for(const [key,file] of Object.entries(sources)){
  if(!fs.existsSync(sourcePath(key)))throw new Error("Missing required supplied source asset: "+file);
}
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
const entries=[];
async function record(key,filename,format,bytes){
  const meta=await sharp(bytes).metadata();
  if(!meta.width||!meta.height||meta.format!==format)throw new Error("Unexpected output metadata for "+filename);
  if(format!=="ico"&&bytes.length>=150*1024)throw new Error(filename+" exceeds the 150 KB output budget: "+bytes.length);
  entries.push({key,filename:"/"+path.relative(root,path.join(root,filename)).split(path.sep).join("/"),format,width:meta.width,height:meta.height,bytes:bytes.length,sha256:hash(bytes)});
}
async function resizeTransparent(input,width,format){
  let pipeline=sharp(input).resize({width,fit:"inside",withoutEnlargement:true});
  if(format==="png")pipeline=pipeline.png({compressionLevel:9,adaptiveFiltering:true,palette:true,quality:100,effort:10});
  else pipeline=pipeline.webp({quality:90,alphaQuality:100,effort:6,smartSubsample:true});
  return pipeline.toBuffer();
}
async function squareMark(input,size){
  return sharp(input).resize({width:size,height:size,fit:"contain",withoutEnlargement:true,background:{r:0,g:0,b:0,alpha:0}}).png({compressionLevel:9,adaptiveFiltering:true,palette:true,quality:100,effort:10}).toBuffer();
}
const full=fs.readFileSync(sourcePath("full")),mark=fs.readFileSync(sourcePath("mark")),og=fs.readFileSync(sourcePath("og"));
const fullMeta=await sharp(full).metadata(),markMeta=await sharp(mark).metadata(),ogMeta=await sharp(og).metadata();
if(fullMeta.width!==1083||fullMeta.height!==1226||!fullMeta.hasAlpha)throw new Error("Full logo source must be the supplied 1083x1226 transparent PNG");
if(markMeta.width!==852||markMeta.height!==870||!markMeta.hasAlpha)throw new Error("Mark source must be the supplied 852x870 transparent PNG");
if(ogMeta.width!==1200||ogMeta.height!==630||ogMeta.format!=="png")throw new Error("Supplied Open Graph image must be 1200x630 PNG");
for(const [kind,input] of [["full",full],["mark",mark]]){
  for(const width of [512,256,112]){
    for(const format of ["png","webp"]){
      const bytes=await resizeTransparent(input,width,format);
      const filename="assets/brand/"+(kind==="full"?"sayanjali-nexus-logo-full":"sayanjali-nexus-mark")+"-"+width+"."+format;
      fs.writeFileSync(path.join(root,filename),bytes);
      await record(kind+"-"+width+"-"+format,filename,format,bytes);
    }
  }
}
for(const size of [192,512]){
  const bytes=await squareMark(mark,size),filename="assets/brand/sayanjali-nexus-mark-icon-"+size+".png";
  fs.writeFileSync(path.join(root,filename),bytes);
  await record("mark-icon-"+size,filename,"png",bytes);
}
const appleMark=await sharp(mark).resize({width:136,height:136,fit:"inside",withoutEnlargement:true}).png().toBuffer();
const apple=await sharp({create:{width:180,height:180,channels:4,background:"#ffffff"}}).composite([{input:appleMark,gravity:"centre"}]).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
fs.writeFileSync(path.join(root,"apple-touch-icon.png"),apple);
await record("apple-touch-icon","apple-touch-icon.png","png",apple);
const faviconFrames=[];
for(const size of [16,32,48]){
  const bytes=await squareMark(mark,size);
  faviconFrames.push({size,bytes});
}
const icoHeader=Buffer.alloc(6);
icoHeader.writeUInt16LE(0,0);icoHeader.writeUInt16LE(1,2);icoHeader.writeUInt16LE(faviconFrames.length,4);
const directory=Buffer.alloc(16*faviconFrames.length);
let offset=6+directory.length;
for(let i=0;i<faviconFrames.length;i++){
  const frame=faviconFrames[i],at=i*16;
  directory[at]=frame.size===256?0:frame.size;
  directory[at+1]=frame.size===256?0:frame.size;
  directory[at+2]=0;directory[at+3]=0;
  directory.writeUInt16LE(1,at+4);directory.writeUInt16LE(32,at+6);
  directory.writeUInt32LE(frame.bytes.length,at+8);directory.writeUInt32LE(offset,at+12);
  offset+=frame.bytes.length;
}
const ico=Buffer.concat([icoHeader,directory,...faviconFrames.map(x=>x.bytes)]);
fs.writeFileSync(path.join(root,"favicon.ico"),ico);
const webmanifest={name:"SAYANJALI NEXUS PRIVATE LIMITED",short_name:"SAYANJALI",start_url:"./",display:"standalone",background_color:"#041e3f",theme_color:"#041e3f",icons:[{src:"assets/brand/sayanjali-nexus-mark-icon-192.png",sizes:"192x192",type:"image/png"},{src:"assets/brand/sayanjali-nexus-mark-icon-512.png",sizes:"512x512",type:"image/png"}]};
fs.writeFileSync(path.join(root,"site.webmanifest"),JSON.stringify(webmanifest,null,2)+"\n");
entries.push({key:"favicon-ico",filename:"/favicon.ico",format:"ico",width:48,height:48,frames:[16,32,48],bytes:ico.length,sha256:hash(ico)});
fs.copyFileSync(sourcePath("og"),path.join(outputDir,"sayanjali-nexus-og-1200x630.png"));
entries.push({key:"open-graph",filename:"/assets/brand/sayanjali-nexus-og-1200x630.png",format:"png",width:ogMeta.width,height:ogMeta.height,bytes:og.length,sha256:hash(og),sourceSha256:hash(og),copiedUnchanged:true,metadata:{exif:!!ogMeta.exif,iptc:!!ogMeta.iptc,xmp:!!ogMeta.xmp}});
let svg={included:false,reason:"Optimized mark SVG exceeds the 40 KB publishing limit."};
const svgSource=path.join(sourceDir,"sayanjali-nexus-mark.svg"),svgTemp=path.join(outputDir,"sayanjali-nexus-mark.optimized.svg"),svgDest=path.join(outputDir,"sayanjali-nexus-mark.svg");
if(!fs.existsSync(svgSource))throw new Error("Missing required supplied source asset: sayanjali-nexus-mark.svg");
execFileSync("npx",["--yes","svgo@4.0.0","--input",svgSource,"--output",svgTemp],{cwd:root,stdio:"inherit"});
const optimized=fs.readFileSync(svgTemp);
const svgMeta=await sharp(optimized).metadata();
if(!svgMeta.width||!svgMeta.height)throw new Error("SVGO mark output did not render to measurable dimensions");
if(optimized.length<40*1024){
  fs.renameSync(svgTemp,svgDest);
  fs.copyFileSync(svgDest,path.join(root,"favicon.svg"));
  svg={included:true,filename:"/assets/brand/sayanjali-nexus-mark.svg",favicon:"/favicon.svg",width:svgMeta.width,height:svgMeta.height,bytes:optimized.length,sha256:hash(optimized)};
}else{
  fs.rmSync(svgTemp,{force:true});
  fs.rmSync(path.join(root,"favicon.svg"),{force:true});
  svg={included:false,reason:"SVGO output is "+optimized.length+" bytes, above the 40 KB publishing limit.",optimizedBytes:optimized.length};
}
const manifest={schemaVersion:1,generatedBy:"scripts/process-brand-assets.mjs",source:{full:{filename:"source-assets/"+sources.full,width:fullMeta.width,height:fullMeta.height,hasAlpha:fullMeta.hasAlpha,sha256:hash(full)},mark:{filename:"source-assets/"+sources.mark,width:markMeta.width,height:markMeta.height,hasAlpha:markMeta.hasAlpha,sha256:hash(mark)},openGraph:{filename:"source-assets/"+sources.og,width:ogMeta.width,height:ogMeta.height,sha256:hash(og)}},images:entries,svg};
fs.writeFileSync(path.join(outputDir,"brand-image-manifest.json"),JSON.stringify(manifest,null,2)+"\n");
console.log(JSON.stringify({source:manifest.source,images:entries.map(({key,filename,width,height,bytes})=>({key,filename,width,height,bytes})),svg,openGraphCopiedUnchanged:true},null,2));
