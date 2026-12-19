import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
const root=process.cwd(),data=JSON.parse(fs.readFileSync("data/team.json","utf8"));
const manifestPath="assets/img/team-image-manifest.json",errors=[];
if(!fs.existsSync(manifestPath))throw new Error("Team image manifest missing; run process-team-images.mjs first");
const manifest=JSON.parse(fs.readFileSync(manifestPath,"utf8"));
const photoPeople=data.people.filter(p=>p.kind==="photo");
const expectedFormats=["avif","webp","jpeg"],expectedSizes=[480,960];
for(const person of photoPeople){
 const source=manifest.sources.find(x=>x.personId===person.id);
 if(!source)errors.push("Missing source/alpha manifest entry: "+person.id);
 else{
  if(source.path!==person.source)errors.push("Source path mismatch: "+person.id);
  if(typeof source.alphaChannelPresent!=="boolean"||typeof source.hasRealTransparency!=="boolean")errors.push("Alpha result missing: "+person.id);
  if(source.alphaChannelPresent&&(!source.alphaRange||source.alphaRange.min<0||source.alphaRange.max>255||source.alphaRange.min>source.alphaRange.max))errors.push("Invalid alpha range: "+person.id);
  if(source.hasRealTransparency&&person.id!=="syed-ali-hasan-moosavi"&&source.backgroundHandling!=="composited onto #F2F4F7")errors.push("Transparent source not composited onto #F2F4F7: "+person.id);
  if((!source.hasRealTransparency||person.id==="syed-ali-hasan-moosavi")&&source.backgroundHandling!=="source background retained; no compositing")errors.push("Opaque source background handling mismatch: "+person.id);
  if(!fs.existsSync(person.source))errors.push("Source image missing: "+person.source);
 }
 for(const size of expectedSizes)for(const format of expectedFormats){
  const ext=format==="jpeg"?"jpg":format,key=person.id+"-"+size+"."+ext;
  const item=manifest.images.find(x=>x.personId===person.id&&x.size===size&&x.format===format&&x.filename==="assets/img/team/"+key);
  if(!item){errors.push("Missing manifest output: "+key);continue;}
  const file=path.join(root,item.filename);
  if(!fs.existsSync(file)){errors.push("Missing output: "+item.filename);continue;}
  const bytes=fs.readFileSync(file),meta=await sharp(bytes).metadata(),actual=meta.format==="heif"&&format==="avif"?"avif":meta.format;
  if(meta.width!==size||meta.height!==size||actual!==format)errors.push("Wrong output dimensions/format: "+item.filename);
  if(bytes.length!==item.bytes)errors.push("Output byte count differs from manifest: "+item.filename);
 }
}
const expectedCount=photoPeople.length*expectedSizes.length*expectedFormats.length;
if(manifest.images.length!==expectedCount)errors.push("Expected "+expectedCount+" outputs; found "+manifest.images.length);
const pagesDir=process.argv[2];
if(!pagesDir||!fs.existsSync(pagesDir))errors.push("Pass an existing Pages artifact directory as the first argument");
else{
 const sourceDir=path.resolve(pagesDir,"source-assets");
 if(fs.existsSync(sourceDir))errors.push("Pages artifact contains source-assets/");
 for(const person of photoPeople)if(fs.existsSync(path.join(pagesDir,person.source)))errors.push("Pages artifact contains source image: "+person.source);
 for(const item of manifest.images)if(!fs.existsSync(path.join(pagesDir,item.filename)))errors.push("Pages artifact is missing generated output: "+item.filename);
}
console.log(JSON.stringify({people:photoPeople.map(p=>p.id),outputs:manifest.images.length,alpha:manifest.sources.map(s=>({personId:s.personId,alphaChannelPresent:s.alphaChannelPresent,alphaRange:s.alphaRange,hasRealTransparency:s.hasRealTransparency,backgroundHandling:s.backgroundHandling})),pagesArtifactChecked:!!pagesDir,errors},null,2));
if(errors.length)process.exitCode=1;
