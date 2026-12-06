import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {fileURLToPath} from "node:url";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const founder=JSON.parse(fs.readFileSync(path.join(root,"data/founder.json"),"utf8"));
const source=fs.readFileSync(path.join(root,founder.source));
const outputDir=path.join(root,"assets/img");
const maxBytes=150*1024;

function detectFormat(bytes){
 if(bytes.length>=8&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return "png";
 if(bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return "jpeg";
 if(bytes.length>=12&&bytes.toString("ascii",0,4)==="RIFF"&&bytes.toString("ascii",8,12)==="WEBP")return "webp";
 throw new Error("Unsupported source image signature");
}
const detected=detectFormat(source);
const oriented=await sharp(source).rotate().toBuffer();
const sourceMeta=await sharp(oriented).metadata();
if(sourceMeta.format!==detected)throw new Error("Signature/decoder mismatch: "+detected+" / "+sourceMeta.format);
fs.rmSync(outputDir,{recursive:true,force:true});
fs.mkdirSync(outputDir,{recursive:true});
const images=[];
async function save(key,buffer,width,height,format){
 let quality=82,bytes;
 while(quality>=52){
  bytes=format==="webp"
   ?await sharp(buffer).webp({quality,effort:6}).toBuffer()
   :await sharp(buffer).jpeg({quality,mozjpeg:true,progressive:true}).toBuffer();
  if(bytes.length<maxBytes)break;
  quality-=5;
 }
 if(!bytes||bytes.length>=maxBytes)throw new Error(key+" cannot be compressed below 150 KB");
 const filename=path.basename(founder.images[key]);
 fs.writeFileSync(path.join(outputDir,filename),bytes);
 const meta=await sharp(bytes).metadata();
 if(meta.width!==width||meta.height!==height||meta.format!==format)throw new Error("Unexpected output format/dimensions: "+filename+" "+JSON.stringify({actual:{width:meta.width,height:meta.height,format:meta.format},expected:{width,height,format}}));
 images.push({key,filename:"assets/img/"+filename,width:meta.width,height:meta.height,format,mime:format==="jpeg"?"image/jpeg":"image/webp",bytes:bytes.length});
}
async function savePair(key,buffer,width,height){
 await save(key+"-webp",buffer,width,height,"webp");
 await save(key+"-jpeg",buffer,width,height,"jpeg");
}
async function squareCanvas(size){
 const crop=await sharp(oriented).resize({width:sourceMeta.width,height:sourceMeta.width,fit:"cover",position:"attention",withoutEnlargement:true}).png().toBuffer();
 const background=await sharp(crop).resize(size,size,{fit:"cover"}).blur(26).png().toBuffer();
 const foreground=await sharp(crop).resize({width:sourceMeta.width,height:sourceMeta.width,fit:"inside",withoutEnlargement:true}).png().toBuffer();
 const fg=await sharp(foreground).metadata();
 return sharp({create:{width:size,height:size,channels:3,background:"#0A0A0A"}}).composite([
  {input:background,left:0,top:0},
  {input:foreground,left:Math.round((size-fg.width)/2),top:Math.round((size-fg.height)/2)}
 ]).png().toBuffer();
}
const square800=await squareCanvas(800);
const square400=await sharp(oriented).resize(400,400,{fit:"cover",position:"attention",withoutEnlargement:true}).png().toBuffer();
await savePair("square-800",square800,800,800);
await savePair("square-400",square400,400,400);
const wideWidth=sourceMeta.width,wideHeight=Math.round(wideWidth*9/16);
const wide=await sharp(oriented).resize(wideWidth,wideHeight,{fit:"cover",position:"attention",withoutEnlargement:true}).png().toBuffer();
const wideMeta=await sharp(wide).metadata();
if(wideMeta.width>sourceMeta.width||wideMeta.height>sourceMeta.height)throw new Error("Photo foreground was enlarged");
async function canvas(width,height){
 const background=await sharp(wide).resize(width,height,{fit:"cover",position:"attention"}).blur(28).png().toBuffer();
 const foreground=await sharp(wide).resize({width:sourceMeta.width,height,fit:"inside",withoutEnlargement:true}).png().toBuffer();
 const fg=await sharp(foreground).metadata();
 return sharp({create:{width,height,channels:3,background:"#0A0A0A"}}).composite([
  {input:background,left:0,top:0},
  {input:foreground,left:Math.round((width-fg.width)/2),top:Math.round((height-fg.height)/2)}
 ]).png().toBuffer();
}
await savePair("wide-16x9",await canvas(1200,675),1200,675);
await savePair("og-1200x630",await canvas(1200,630),1200,630);
const manifest={
 source:{path:founder.source,detectedFormat:detected,width:sourceMeta.width,height:sourceMeta.height,autoOriented:true,metadataStripped:true},
 canvasTreatment:"The source is "+sourceMeta.width+" × "+sourceMeta.height+" px. Wide and Open Graph files use a blurred charcoal background canvas. The foreground photo is never enlarged beyond source dimensions.",
 maxBytes,
 images
};
fs.writeFileSync(path.join(outputDir,"founder-image-manifest.json"),JSON.stringify(manifest,null,2)+"\n");
console.log(JSON.stringify({source:manifest.source,images},null,2));
