import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import sharp from "sharp";

const root=process.cwd(),manifestPath="assets/brand/brand-image-manifest.json";
const manifest=JSON.parse(fs.readFileSync(manifestPath,"utf8"));
const errors=[],fail=x=>errors.push(x),hash=b=>createHash("sha256").update(b).digest("hex");
const expected=new Map();
for(const family of ["full","mark"])for(const width of [512,256,112])for(const format of ["png","webp"])expected.set(family+"-"+width+"-"+format,{format,width});
for(const size of [192,512])expected.set("mark-icon-"+size,{format:"png",width:size,height:size});
expected.set("apple-touch-icon",{format:"png",width:180,height:180});
expected.set("favicon-ico",{format:"ico",width:48,height:48});
expected.set("open-graph",{format:"png",width:1200,height:630});
if(manifest.schemaVersion!==2||manifest.generatedBy!=="scripts/process-brand-images.mjs")fail("Brand manifest schema/generator mismatch");
if(manifest.images.length!==expected.size)fail("Expected "+expected.size+" generated brand assets; found "+manifest.images.length);
for(const item of manifest.images){
 const want=expected.get(item.key);
 if(!want){fail("Unexpected manifest key "+item.key);continue;}
 const file=path.join(root,item.filename.replace(/^\//,""));
 if(!fs.existsSync(file)){fail("Missing generated file "+item.filename);continue;}
 const bytes=fs.readFileSync(file);
 if(bytes.length!==item.bytes||hash(bytes)!==item.sha256)fail("Manifest byte count/SHA mismatch: "+item.filename);
 if(item.key!=="open-graph"&&bytes.length>=150*1024)fail("Generated asset exceeds 150 KB: "+item.filename);
 if(item.format==="ico"){
  if(path.extname(file)!==".ico"||bytes.readUInt16LE(0)!==0||bytes.readUInt16LE(2)!==1||bytes.readUInt16LE(4)!==3)fail("Invalid ICO signature or frame count");
  else{
   const frames=[];for(let i=0;i<3;i++){const o=6+i*16;frames.push({w:bytes[o]||256,h:bytes[o+1]||256,offset:bytes.readUInt32LE(o+12),length:bytes.readUInt32LE(o+8)});}
   if(JSON.stringify(frames.map(x=>x.w))!==JSON.stringify([16,32,48])||frames.some(x=>x.offset+x.length>bytes.length))fail("ICO frames are not 16, 32 and 48 px");
   for(const frame of frames){const embedded=bytes.subarray(frame.offset,frame.offset+frame.length);try{const meta=await sharp(embedded).metadata();if(meta.width!==frame.w||meta.height!==frame.h||meta.exif||meta.iptc||meta.xmp)fail("ICO embedded PNG frame metadata/dimensions invalid");}catch(e){fail("ICO embedded frame could not be decoded: "+e.message);}}
  }
  continue;
 }
 const meta=await sharp(bytes).metadata();
 const ext=path.extname(file).slice(1);
 const expectedExt=item.format==="jpeg"?"jpg":item.format;
 if(ext!==expectedExt||meta.format!==item.format)fail("File type does not match extension: "+item.filename);
 if(meta.exif||meta.iptc||meta.xmp)fail("Metadata remains in "+item.filename);
 if(meta.width!==item.width||meta.height!==item.height)fail("Manifest dimensions differ from actual output: "+item.filename);
 if(want.width!==undefined&&meta.width!==want.width)fail("Unexpected width for "+item.key);
 if(want.height!==undefined&&meta.height!==want.height)fail("Unexpected height for "+item.key);
 if(item.key.startsWith("full-")||item.key.startsWith("mark-")&&!item.key.startsWith("mark-icon-"))if(!meta.hasAlpha)fail("Transparency not preserved: "+item.filename);
}
const sourceOg=fs.readFileSync("source-assets/sayanjali-nexus-og-1200x630.png");
const og=manifest.images.find(x=>x.key==="open-graph");
if(!og||og.sha256!==hash(sourceOg)||og.sourceSha256!==hash(sourceOg)||og.copiedUnchanged!==true)fail("Supplied Open Graph image was not copied byte-for-byte");
if(manifest.svg?.included){const file=path.join(root,manifest.svg.filename.replace(/^\//,""));if(!fs.existsSync(file))fail("Manifest says optimized SVG is included but file is absent");else{const bytes=fs.readFileSync(file);if(bytes.length>=40*1024||bytes.length!==manifest.svg.optimizedBytes)fail("Published mark SVG exceeds limit or differs from manifest");if(!bytes.toString("utf8").includes("<svg"))fail("Published mark SVG is invalid");}}
else if(fs.existsSync("assets/brand/sayanjali-nexus-mark.svg"))fail("Oversized mark SVG must not be shipped");
if(fs.existsSync("assets/brand/sayanjali-nexus-logo.svg"))fail("Traced full-logo SVG must never be shipped");
if(errors.length){console.error(JSON.stringify({errors},null,2));process.exitCode=1;}
else console.log(JSON.stringify({assets:manifest.images.length,generatedUnder150KB:manifest.images.filter(x=>x.key!=="open-graph").length,openGraphCopiedUnchanged:true,svg:manifest.svg,tracedLogoSvgShipped:false,errors},null,2));
