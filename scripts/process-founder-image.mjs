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
if(sourceMeta.width!==507||sourceMeta.height!==508)throw new Error("Founder source dimensions changed: expected 507x508, received "+sourceMeta.width+"x"+sourceMeta.height);
fs.rmSync(outputDir,{recursive:true,force:true});
fs.mkdirSync(outputDir,{recursive:true});
const images=[];
async function save(key,buffer,width,height,format){
 let quality=84,bytes;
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
 if(meta.width!==width||meta.height!==height||meta.format!==format)throw new Error("Unexpected output format/dimensions: "+filename);
 images.push({key,filename:"assets/img/"+filename,width:meta.width,height:meta.height,format,mime:format==="jpeg"?"image/jpeg":"image/webp",bytes:bytes.length});
}
async function savePair(key,buffer,width,height){
 await save(key+"-webp",buffer,width,height,"webp");
 await save(key+"-jpeg",buffer,width,height,"jpeg");
}
const square507=await sharp(oriented).resize(507,507,{fit:"cover",position:"attention",withoutEnlargement:true}).png().toBuffer();
const square400=await sharp(oriented).resize(400,400,{fit:"cover",position:"attention",withoutEnlargement:true}).png().toBuffer();
await savePair("square-507",square507,507,507);
await savePair("square-400",square400,400,400);
const og=await sharp({create:{width:1200,height:630,channels:3,background:"#041e3f"}})
 .composite([{input:square507,left:Math.round((1200-507)/2),top:Math.round((630-507)/2)}]).png().toBuffer();
await savePair("og-1200x630",og,1200,630);
const manifest={
 source:{path:founder.source,detectedFormat:detected,width:sourceMeta.width,height:sourceMeta.height,autoOriented:true,metadataStripped:true},
 treatment:"Square variants are direct 1:1 crops from the 507x508 source, with no enlargement or visual effects. The 1200x630 Open Graph canvas is solid #041e3f with the 507x507 crop centred at native size. Corner radius is applied only in page CSS.",
 maxBytes,
 images
};
fs.writeFileSync(path.join(outputDir,"founder-image-manifest.json"),JSON.stringify(manifest,null,2)+"\n");
console.log(JSON.stringify({source:manifest.source,images},null,2));
