import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import sharp from "sharp";

const root=process.cwd(),manifest=JSON.parse(fs.readFileSync("assets/brand/brand-image-manifest.json","utf8"));
const fail=[],check=(ok,message)=>{if(!ok)fail.push(message);};
const hash=b=>createHash("sha256").update(b).digest("hex");
const expected=new Map([
  ["full-512-png",[512,"png"]],["full-512-webp",[512,"webp"]],
  ["full-256-png",[256,"png"]],["full-256-webp",[256,"webp"]],
  ["full-112-png",[112,"png"]],["full-112-webp",[112,"webp"]],
  ["mark-512-png",[512,"png"]],["mark-512-webp",[512,"webp"]],
  ["mark-256-png",[256,"png"]],["mark-256-webp",[256,"webp"]],
  ["mark-112-png",[112,"png"]],["mark-112-webp",[112,"webp"]],
  ["mark-icon-192",[192,"png"]],["mark-icon-512",[512,"png"]],
  ["apple-touch-icon",[180,"png"]]
]);
check(manifest.schemaVersion===1,"Unexpected brand manifest schema version");
check(manifest.source?.full?.width===1083&&manifest.source?.full?.height===1226&&manifest.source.full.hasAlpha,"Full logo source dimensions/transparency mismatch");
check(manifest.source?.mark?.width===852&&manifest.source?.mark?.height===870&&manifest.source.mark.hasAlpha,"Mark source dimensions/transparency mismatch");
check(manifest.images.length===expected.size+2,"Brand manifest must contain all raster variants, favicon and supplied OG image");
const seen=new Set();
for(const item of manifest.images){
  seen.add(item.key);
  const rel=item.filename.replace(/^\\//,""),file=path.join(root,rel);
  if(!fs.existsSync(file)){fail.push("Missing brand output: "+item.filename);continue;}
  const bytes=fs.readFileSync(file);
  check(bytes.length===item.bytes,"Manifest byte count mismatch: "+item.filename);
  check(hash(bytes)===item.sha256,"Manifest SHA-256 mismatch: "+item.filename);
  if(item.key==="favicon-ico"){
    check(bytes.readUInt16LE(0)===0&&bytes.readUInt16LE(2)===1&&bytes.readUInt16LE(4)===3,"favicon.ico must contain three icon frames");
    const sizes=[bytes[6]||256,bytes[22]||256,bytes[38]||256];
    check(sizes.join(",")==="16,32,48","favicon.ico frame sizes must be 16, 32 and 48");
    check(bytes.length<150*1024,"favicon.ico exceeds 150 KB");
    const signature=Buffer.from([137,80,78,71,13,10,26,10]);
    for(let index=0;index<3;index++){const at=6+index*16,offset=bytes.readUInt32LE(at+12),length=bytes.readUInt32LE(at+8);check(bytes.subarray(offset,offset+8).equals(signature),"favicon.ico frame "+index+" is not a PNG image");check(offset+length<=bytes.length,"favicon.ico frame "+index+" exceeds file bounds");}
    continue;
  }
  const meta=await sharp(bytes).metadata();
  check(meta.format===item.format,"File format does not match extension/manifest: "+item.filename);
  check(meta.width===item.width&&meta.height===item.height,"Image dimensions do not match manifest: "+item.filename);
  if(item.key!=="open-graph"){
    check(bytes.length<150*1024,"Generated brand asset exceeds 150 KB: "+item.filename);
    check(!meta.exif&&!meta.iptc&&!meta.xmp,"Generated brand asset contains metadata: "+item.filename);
  }
  const ext=path.extname(file).toLowerCase();
  check((ext===".png"&&meta.format==="png")||(ext===".webp"&&meta.format==="webp"),"File type/extension mismatch: "+item.filename);
  if(item.key==="apple-touch-icon"){
    check(meta.width===180&&meta.height===180,"Apple touch icon must be 180x180");
    const corner=await sharp(bytes).extract({left:0,top:0,width:1,height:1}).removeAlpha().raw().toBuffer();
    check(corner[0]===255&&corner[1]===255&&corner[2]===255,"Apple touch icon canvas corner must be solid white");
  }
}
for(const key of expected.keys())check(seen.has(key),"Missing manifest variant: "+key);
const ico=manifest.images.find(x=>x.key==="favicon-ico");check(!!ico,"favicon.ico missing from manifest");
const og=manifest.images.find(x=>x.key==="open-graph");
check(!!og&&og.width===1200&&og.height===630&&og.format==="png","Supplied Open Graph image must be 1200x630 PNG");
const ogSource=fs.readFileSync("source-assets/sayanjali-nexus-og-1200x630.png");
const ogOutput=fs.readFileSync(path.join(root,"assets/brand/sayanjali-nexus-og-1200x630.png"));
check(hash(ogSource)===hash(ogOutput),"Published Open Graph PNG was changed from the supplied source");
check(og?.copiedUnchanged===true,"Open Graph source must be marked copied unchanged in manifest");
const webmanifest=JSON.parse(fs.readFileSync("site.webmanifest","utf8"));
for(const [size,src] of [[192,"assets/brand/sayanjali-nexus-mark-icon-192.png"],[512,"assets/brand/sayanjali-nexus-mark-icon-512.png"]]){
  const item=webmanifest.icons.find(x=>x.src===src&&x.sizes===size+"x"+size&&x.type==="image/png");
  check(!!item,"site.webmanifest missing "+size+"x"+size+" PNG icon");
}
if(manifest.svg?.included){
  const svgPath=path.join(root,manifest.svg.filename.replace(/^\\//,""));
  check(fs.existsSync(svgPath),"Optimized mark SVG missing");
  if(fs.existsSync(svgPath)){
    const svg=fs.readFileSync(svgPath);
    check(svg.length<40*1024,"Published mark SVG exceeds 40 KB");
    check(hash(svg)===manifest.svg.sha256,"Optimized mark SVG SHA-256 mismatch");
    const meta=await sharp(svg).metadata();
    check(!!meta.width&&!!meta.height,"Optimized mark SVG did not render");
    check(fs.existsSync("favicon.svg")&&hash(fs.readFileSync("favicon.svg"))===hash(svg),"favicon.svg must match optimized mark SVG");
  }
}else{
  check(!fs.existsSync("favicon.svg"),"Oversized mark SVG must not be published as favicon.svg");
}
const sourceLogo=fs.readFileSync("source-assets/sayanjali-nexus-logo.svg","utf8");
check(sourceLogo.length>0,"Supplied full logo SVG source missing");
check(!fs.existsSync("assets/brand/sayanjali-nexus-logo.svg"),"Large traced full logo SVG must not be shipped");
if(fail.length){console.error(JSON.stringify({errors:fail},null,2));process.exitCode=1;}
else console.log(JSON.stringify({sourceAssetsPresent:true,rasterVariants:expected.size,icoFrames:[16,32,48],appleTouchIcon:"180x180 white canvas",suppliedOpenGraph:"1200x630 copied unchanged",optimizedMarkSvg:manifest.svg,outputs:manifest.images.map(x=>({key:x.key,bytes:x.bytes,width:x.width,height:x.height}))},null,2));
