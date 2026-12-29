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
   for(const frame of frames){if(frame.length<=0||frame.offset<54||frame.offset+frame.length>bytes.length)fail("ICO frame data bounds are invalid");}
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

function walkHtml(dir){
 const found=[];
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  if([".git","node_modules","source-assets",".github","templates"].includes(entry.name))continue;
  const full=path.join(dir,entry.name);
  if(entry.isDirectory())found.push(...walkHtml(full));
  else if(entry.isFile()&&entry.name.endsWith(".html"))found.push(full);
 }
 return found;
}
const siteUrl="https://shalimoosavi.github.io/SAYANJALI_NEXUS/";
const mark=manifest.images.find(x=>x.key==="mark-112-webp");
const brandOg=manifest.images.find(x=>x.key==="open-graph");
const founderOg="assets/img/syed-ali-hasan-moosavi-founder-sayanjali-nexus-og-1200x630.jpg";
const htmlFiles=walkHtml(root);
for(const file of htmlFiles){
 const html=fs.readFileSync(file,"utf8"),rel=path.relative(root,file).replaceAll(path.sep,"/");
 const label=rel||"index.html";
 const routePath=rel.replace(new RegExp("^(?:pt-br|es|fr|de|ur|hi|te)/"),"");
 const header=(html.match(/<header class="site-header">[\s\S]*?<\/header>/)||[])[0]||"";
 const footer=(html.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)||[])[0]||"";
 for(const [where,markup] of [["header",header],["footer",footer]]){
  const img=(markup.match(/<img\b[^>]*class="brand-mark"[^>]*>/)||[])[0];
  if(!img){fail(label+" "+where+" brand mark missing");continue;}
  if(!img.includes('src="'+siteUrl+mark.filename.replace(/^\//,"")+'"'))fail(label+" "+where+" brand mark URL incorrect");
  if(!img.includes('width="'+mark.width+'"')||!img.includes('height="'+mark.height+'"'))fail(label+" "+where+" brand mark dimensions missing or incorrect");
  if(!/\balt="[^"]+"/.test(img))fail(label+" "+where+" brand mark alt text missing");
  if(where==="header"&&/loading="lazy"/.test(img))fail(label+" above-the-fold header logo must not be lazy-loaded");
 }
 if(/class="brand-(?:placeholder|initial)"/.test(html))fail(label+" still contains the placeholder brand mark");
 if(!html.includes('href="'+siteUrl+'favicon.ico"'))fail(label+" favicon.ico link missing");
 if(!html.includes('href="'+siteUrl+'apple-touch-icon.png"'))fail(label+" apple-touch-icon link missing");
 if(!html.includes('href="'+siteUrl+'site.webmanifest"'))fail(label+" web manifest link missing");
 if(!html.includes('href="'+siteUrl+'assets/brand/sayanjali-nexus-mark-icon-192.png"'))fail(label+" 192px PNG favicon link missing");
 const globalOpsOg=routePath.startsWith("global-operations/")?(routePath==="global-operations/index.html"?"og-pillar.jpg":"og-"+routePath.split("/")[1]+".jpg"):null;
 const hyderProfileOg=routePath==="founder-team/hyder-ali-khan/index.html"?"assets/img/team/hyder-ali-khan-960.jpg":null;
 const expectedOg=globalOpsOg?siteUrl+"assets/global-operations/"+globalOpsOg:routePath==="founder-team/index.html"?siteUrl+founderOg:hyderProfileOg?siteUrl+hyderProfileOg:siteUrl+brandOg.filename.replace(/^\//,"");
 if(hyderProfileOg&&!fs.existsSync(hyderProfileOg))fail(label+" approved profile portrait social image is missing");
 if(globalOpsOg&&!fs.existsSync(path.join(root,"assets/global-operations",globalOpsOg)))fail(label+" unique Global Operations social image is missing");
 const og=(html.match(/<meta property="og:image" content="([^"]+)"/)||[])[1];
 const tw=(html.match(/<meta name="twitter:image" content="([^"]+)"/)||[])[1];
 const ogAlt=(html.match(/<meta property="og:image:alt" content="([^"]+)"/)||[])[1];
 const twAlt=(html.match(/<meta name="twitter:image:alt" content="([^"]+)"/)||[])[1];
 if(og!==expectedOg||tw!==expectedOg)fail(label+" Open Graph/Twitter image does not match the page's required image");
 if(!ogAlt||!twAlt)fail(label+" Open Graph/Twitter image alt text missing");
 const full=html.includes('src="'+siteUrl+'assets/brand/sayanjali-nexus-logo-full-256.png"');
 if(routePath==="about/index.html"&&!full)fail("About page must display the full logo on its light brand card");
 if(routePath!=="about/index.html"&&full)fail(label+" must not display the full logo as page content");
}

if(errors.length){console.error(JSON.stringify({errors},null,2));process.exitCode=1;}
else console.log(JSON.stringify({assets:manifest.images.length,generatedUnder150KB:manifest.images.filter(x=>x.key!=="open-graph").length,openGraphCopiedUnchanged:true,svg:manifest.svg,tracedLogoSvgShipped:false,errors},null,2));
