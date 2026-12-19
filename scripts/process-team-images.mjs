import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {fileURLToPath} from "node:url";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const data=JSON.parse(fs.readFileSync(path.join(root,"data/team.json"),"utf8"));
const outputDir=path.join(root,"assets/img/team");
fs.mkdirSync(outputDir,{recursive:true});
const background="#F2F4F7",images=[],sources=[];
const formats=["avif","webp","jpeg"],sizes=[480,960];

function position(value){
 const m=String(value||"50% 50%").trim().match(/^(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%$/);
 if(!m)throw new Error("objectPosition must use percentage x/y: "+value);
 return {x:Math.max(0,Math.min(1,Number(m[1])/100)),y:Math.max(0,Math.min(1,Number(m[2])/100))};
}
async function alphaInfo(buffer){
 const image=sharp(buffer).rotate();
 const meta=await image.metadata();
 const {data:raw,info}=await image.clone().ensureAlpha().raw().toBuffer({resolveWithObject:true});
 let min=255,max=0;
 for(let i=3;i<raw.length;i+=info.channels){const a=raw[i];if(a<min)min=a;if(a>max)max=a;}
 return {meta,alphaChannelPresent:meta.hasAlpha===true,alphaRange:meta.hasAlpha===true?{min,max}:null,hasRealTransparency:meta.hasAlpha===true&&min<255};
}
for(const person of [...data.people].sort((a,b)=>a.order-b.order)){
 if(!person.source)continue;
 if(!person.source)throw new Error("Photo source missing for "+person.id);
 const sourcePath=path.resolve(root,person.source);
 if(!sourcePath.startsWith(root+path.sep)||!fs.existsSync(sourcePath))throw new Error("Missing or unsafe source: "+person.source);
 const source=fs.readFileSync(sourcePath),alpha=await alphaInfo(source);
 const oriented=sharp(source).rotate();
 const meta=alpha.meta;
 const crop=person.crop||{left:0,top:0,width:1,height:1,unit:"normalized"};
 if(!crop||crop.unit!=="normalized")throw new Error("Normalized crop required for "+person.id);
 const left=Math.round(crop.left*meta.width),top=Math.round(crop.top*meta.height);
 const width=Math.round(crop.width*meta.width),height=Math.round(crop.height*meta.height);
 if(left<0||top<0||width<1||height<1||left+width>meta.width||top+height>meta.height)throw new Error("Crop out of bounds for "+person.id);
 const pos=position(person.objectPosition),side=Math.min(width,height);
 const x=left+Math.round((width-side)*pos.x),y=top+Math.round((height-side)*pos.y);
 let pipeline=oriented.extract({left:x,top:y,width:side,height:side});
 const preserveFounder=person.id==="syed-ali-hasan-moosavi";
 const handling=preserveFounder?"source background retained; no compositing":alpha.hasRealTransparency?"composited onto "+background:"source background retained; no compositing";
 if(alpha.hasRealTransparency&&!preserveFounder)pipeline=pipeline.flatten({background});
 const square=await pipeline.png().toBuffer();
 const sourceRecord={personId:person.id,path:person.source,format:meta.format,width:meta.width,height:meta.height,alphaChannelPresent:alpha.alphaChannelPresent,alphaRange:alpha.alphaRange,hasRealTransparency:alpha.hasRealTransparency,backgroundHandling:handling,crop:{left,top,width:side,height:side,unit:"pixels",configured:crop},objectPosition:person.objectPosition};
 sources.push(sourceRecord);
 console.log("TEAM_SOURCE "+JSON.stringify(sourceRecord));
 for(const size of sizes){
  const base=path.join(outputDir,person.id+"-"+size);
  for(const format of formats){
   let out=sharp(square).resize(size,size,{fit:"fill"});
   if(format==="avif")out=out.avif({quality:55,effort:6});
   else if(format==="webp")out=out.webp({quality:82,effort:6});
   else out=out.jpeg({quality:84,mozjpeg:true,progressive:true});
   const bytes=await out.toBuffer(),ext=format==="jpeg"?"jpg":format;
   const filename="assets/img/team/"+person.id+"-"+size+"."+ext;
   fs.writeFileSync(path.join(root,filename),bytes);
   const check=await sharp(bytes).metadata(),actual=check.format==="heif"&&format==="avif"?"avif":check.format;
   if(check.width!==size||check.height!==size||actual!==format)throw new Error("Output verification failed: "+filename);
   images.push({personId:person.id,size,format,mime:"image/"+(format==="jpeg"?"jpeg":format),filename,width:check.width,height:check.height,bytes:bytes.length});
  }
 }
}
const manifest={schemaVersion:1,frame:data.frame,backgroundForTransparency:background,sources,images};
fs.writeFileSync(path.join(root,"assets/img/team-image-manifest.json"),JSON.stringify(manifest,null,2)+"\n");
console.log("TEAM_ALPHA_SUMMARY "+JSON.stringify(sources.map(x=>({personId:x.personId,alphaChannelPresent:x.alphaChannelPresent,alphaRange:x.alphaRange,hasRealTransparency:x.hasRealTransparency,backgroundHandling:x.backgroundHandling}))));
console.log("TEAM_IMAGE_OUTPUTS "+JSON.stringify(images.map(x=>({personId:x.personId,filename:x.filename,bytes:x.bytes,width:x.width,height:x.height,format:x.format}))));
