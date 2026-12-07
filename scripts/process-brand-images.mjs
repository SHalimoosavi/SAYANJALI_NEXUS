import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import sharp from "sharp";
import pngToIco from "png-to-ico";
import {optimize} from "svgo";
import {fileURLToPath} from "node:url";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const sourceDir=path.join(root,"source-assets");
const outputDir=path.join(root,"assets/brand");
const maxBytes=150*1024;
const svgLimit=40*1024;
const sources={
 full:"sayanjali-nexus-logo-full.png",
 mark:"sayanjali-nexus-mark.png",
 openGraph:"sayanjali-nexus-og-1200x630.png",
 markSvg:"sayanjali-nexus-mark.svg",
 tracedLogoSvg:"sayanjali-nexus-logo.svg"
};
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
const readSource=name=>fs.readFileSync(path.join(sourceDir,name));
const full=readSource(sources.full),mark=readSource(sources.mark),og=readSource(sources.openGraph);
const fullMeta=await sharp(full).metadata(),markMeta=await sharp(mark).metadata(),ogMeta=await sharp(og).metadata();
if(fullMeta.format!=="png"||fullMeta.width!==1083||fullMeta.height!==1226||!fullMeta.hasAlpha)throw new Error("Full logo source must be transparent PNG 1083x1226");
if(markMeta.format!=="png"||markMeta.width!==852||markMeta.height!==870||!markMeta.hasAlpha)throw new Error("Mark source must be transparent PNG 852x870");
if(ogMeta.format!=="png"||ogMeta.width!==1200||ogMeta.height!==630)throw new Error("Supplied Open Graph source must be PNG 1200x630");
fs.mkdirSync(outputDir,{recursive:true});
const generated=new Set();
const images=[];
async function writeImage(key,filename,bytes,format,width,height,sourceHasAlpha=false){
 if(bytes.length>=maxBytes)throw new Error(filename+" exceeds 150 KB");
 const file=path.join(root,filename.replace(/^\//,""));
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file,bytes);
 const meta=await sharp(bytes).metadata();
 if(meta.format!==format||meta.width!==width||meta.height!==height)throw new Error("Unexpected output metadata for "+filename);
 if(meta.exif||meta.iptc||meta.xmp)throw new Error("Metadata was not stripped from "+filename);
 if(sourceHasAlpha&&!meta.hasAlpha)throw new Error("Transparency was not preserved for "+filename);
 const item={key,filename,format,width:meta.width,height:meta.height,bytes:bytes.length,sha256:hash(bytes)};
 images.push(item);generated.add(file);
}
async function makeLogo(prefix,source,sourceMeta){
 for(const width of [512,256,112]){
  const resized=await sharp(source).resize({width,fit:"inside",withoutEnlargement:true,kernel:"lanczos3"}).png({palette:true,quality:90,effort:10,dither:0}).toBuffer();
  const meta=await sharp(resized).metadata();
  const expectedHeight=Math.round(sourceMeta.height*width/sourceMeta.width);
  if(meta.width!==width||Math.abs(meta.height-expectedHeight)>1)throw new Error(prefix+" "+width+" px resize dimensions are invalid: "+meta.width+"x"+meta.height+" expected "+width+"x"+expectedHeight);
  const stem=prefix==="full"?"sayanjali-nexus-logo-full":"sayanjali-nexus-mark";
  await writeImage(prefix+"-"+width+"-png","/assets/brand/"+stem+"-"+width+".png",resized,"png",meta.width,meta.height,true);
  const webp=await sharp(source).resize({width,fit:"inside",withoutEnlargement:true,kernel:"lanczos3"}).webp({quality:88,effort:6,alphaQuality:100}).toBuffer();
  const wm=await sharp(webp).metadata();
  await writeImage(prefix+"-"+width+"-webp","/assets/brand/"+stem+"-"+width+".webp",webp,"webp",wm.width,wm.height,true);
 }
}
await makeLogo("full",full,fullMeta);
await makeLogo("mark",mark,markMeta);
async function iconPng(size){
 return sharp(mark).resize(size,size,{fit:"contain",background:{r:0,g:0,b:0,alpha:0},withoutEnlargement:true}).png({palette:true,quality:90,effort:10,dither:0}).toBuffer();
}
for(const size of [192,512]){
 const bytes=await iconPng(size);
 await writeImage("mark-icon-"+size,"/assets/brand/sayanjali-nexus-mark-icon-"+size+".png",bytes,"png",size,size,true);
}
const appleMark=await sharp(mark).resize(140,140,{fit:"contain",background:{r:255,g:255,b:255,alpha:0},withoutEnlargement:true}).png().toBuffer();
const apple=await sharp({create:{width:180,height:180,channels:3,background:"#ffffff"}}).composite([{input:appleMark,left:20,top:20}]).png({palette:true,quality:90,effort:10,dither:0}).toBuffer();
await writeImage("apple-touch-icon","/apple-touch-icon.png",apple,"png",180,180,false);
const icoFrames=await Promise.all([16,32,48].map(size=>iconPng(size)));
const ico=await pngToIco(icoFrames);
const icoBytes=Buffer.from(ico);
if(icoBytes.length>=maxBytes||icoBytes.readUInt16LE(0)!==0||icoBytes.readUInt16LE(2)!==1||icoBytes.readUInt16LE(4)!==3)throw new Error("favicon.ico must be a valid three-frame ICO under 150 KB");
const icoPath=path.join(root,"favicon.ico");fs.writeFileSync(icoPath,icoBytes);generated.add(icoPath);
images.push({key:"favicon-ico",filename:"/favicon.ico",format:"ico",width:48,height:48,frames:[16,32,48],bytes:icoBytes.length,sha256:hash(icoBytes)});
const ogPath=path.join(outputDir,"sayanjali-nexus-og-1200x630.png");
fs.writeFileSync(ogPath,og);
const ogItem={key:"open-graph",filename:"/assets/brand/sayanjali-nexus-og-1200x630.png",format:"png",width:1200,height:630,bytes:og.length,sha256:hash(og),sourceSha256:hash(og),copiedUnchanged:true};
images.push(ogItem);generated.add(ogPath);
const svgSource=readSource(sources.markSvg).toString("utf8");
const optimized=optimize(svgSource,{multipass:true,plugins:["preset-default"]}).data;
const svgBytes=Buffer.from(optimized);
const svgRendered=await sharp(svgBytes,{density:144}).png().toBuffer();
const svgMeta=await sharp(svgRendered).metadata();
if(!svgMeta.width||!svgMeta.height||!svgMeta.hasAlpha)throw new Error("Optimized mark SVG did not rasterize as a transparent image");
const svgIncluded=svgBytes.length<svgLimit;
const svgPath=path.join(outputDir,"sayanjali-nexus-mark.svg");
if(svgIncluded){fs.writeFileSync(svgPath,svgBytes);generated.add(svgPath);}else fs.rmSync(svgPath,{force:true});
const tracedLogoPath=path.join(outputDir,"sayanjali-nexus-logo.svg");fs.rmSync(tracedLogoPath,{force:true});
const manifest={
 schemaVersion:2,
 generatedBy:"scripts/process-brand-images.mjs",
 maxBytes,
 source:{
  full:{filename:"source-assets/"+sources.full,width:fullMeta.width,height:fullMeta.height,hasAlpha:fullMeta.hasAlpha,sha256:hash(full)},
  mark:{filename:"source-assets/"+sources.mark,width:markMeta.width,height:markMeta.height,hasAlpha:markMeta.hasAlpha,sha256:hash(mark)},
  openGraph:{filename:"source-assets/"+sources.openGraph,width:ogMeta.width,height:ogMeta.height,sha256:hash(og)}
 },
 images,
 svg:{included:svgIncluded,filename:svgIncluded?"/assets/brand/sayanjali-nexus-mark.svg":null,optimizedBytes:svgBytes.length,renderedWidth:svgMeta.width,renderedHeight:svgMeta.height,reason:svgIncluded?"SVGO output is below 40 KB and rasterized successfully.":"SVGO output exceeds the 40 KB publishing limit; source remains in source-assets/ and is not shipped."},
 excluded:{tracedLogoSvg:"source-assets/"+sources.tracedLogoSvg,reason:"The traced full-logo SVG is never shipped."}
};
fs.writeFileSync(path.join(outputDir,"brand-image-manifest.json"),JSON.stringify(manifest,null,2)+"\n");
console.log(JSON.stringify({generated:images.map(x=>({key:x.key,filename:x.filename,width:x.width,height:x.height,bytes:x.bytes})),svg:manifest.svg,ogCopiedUnchanged:ogItem.sha256===ogItem.sourceSha256},null,2));
