import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root=process.cwd();
const data=JSON.parse(fs.readFileSync("data/director.json","utf8"));
const sourcePath=path.join(root,data.source);
if(!fs.existsSync(sourcePath))throw new Error("Director source image missing: "+data.source);
const source=fs.readFileSync(sourcePath);
const image=sharp(source).rotate();
const meta=await image.metadata();
if(meta.format!=="jpeg"||meta.width!==1449||meta.height!==2576)throw new Error("Director source must remain the supplied 1449x2576 JPEG; received "+meta.format+" "+meta.width+"x"+meta.height);
const {left,top,width,height}=data.crop;
if(left<0||top<0||left+width>meta.width||top+height>meta.height||width!==1048||height!==1310)throw new Error("Director portrait crop is invalid.");
const outputDir=path.join(root,"assets/img");
fs.mkdirSync(outputDir,{recursive:true});
const images=[];
async function render(kind,size,format){
 const crop=kind==="portrait"?{left,top,width,height}:{left:200,top,width:1048,height:1048};
 const target=kind==="portrait"?{width:size,height:Math.round(size*1.25)}:{width:size,height:size};
 const pipeline=sharp(source).rotate().extract(crop).resize(target.width,target.height,{fit:"fill"});
 let output;
 if(format==="avif")output=await pipeline.avif({quality:54,effort:6}).toBuffer();
 else if(format==="webp")output=await pipeline.webp({quality:82,effort:6}).toBuffer();
 else output=await pipeline.jpeg({quality:84,mozjpeg:true,progressive:true}).toBuffer();
 const key=kind+"-"+size+"-"+format,filename=path.basename(data.images[key]||data.images[kind+"-jpeg"]);
 const dest=path.join(root,filename.startsWith("assets/")?filename:data.images[key]);
 fs.writeFileSync(dest,output);
 const m=await sharp(output).metadata();
 const actualFormat=format==="avif"&&m.format==="heif"?"avif":m.format;if(m.width!==target.width||m.height!==target.height||actualFormat!==format)throw new Error("Invalid generated image: "+dest);
 images.push({key,filename:data.images[key],width:m.width,height:m.height,format,mime:"image/"+(format==="jpeg"?"jpeg":format),bytes:output.length});
}
for(const kind of ["portrait","square"]){
 for(const size of [480,960])for(const format of ["avif","webp"])await render(kind,size,format);
 const size=960;
 const crop=kind==="portrait"?{left,top,width,height}:{left:0,top,width:1449,height:1449};
 const target=kind==="portrait"?{width:size,height:1200}:{width:size,height:size};
 const output=await sharp(source).rotate().extract(crop).resize(target.width,target.height,{fit:"fill"}).jpeg({quality:84,mozjpeg:true,progressive:true}).toBuffer();
 const key=kind+"-jpeg",filename=data.images[key];
 fs.writeFileSync(path.join(root,filename),output);
 const m=await sharp(output).metadata();
 images.push({key,filename,width:m.width,height:m.height,format:"jpeg",mime:"image/jpeg",bytes:output.length});
}
const manifest={source:{path:data.source,format:meta.format,width:meta.width,height:meta.height,metadataStripped:false},crop:data.crop,treatment:"Unretouched crop of the supplied photograph. The portrait crop excludes the lower-left socket and cable; no face or background retouching.",images};
fs.writeFileSync(path.join(outputDir,"director-image-manifest.json"),JSON.stringify(manifest,null,2)+"\n");
console.log(JSON.stringify(manifest,null,2));
