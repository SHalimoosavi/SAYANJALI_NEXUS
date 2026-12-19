import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
const data=JSON.parse(fs.readFileSync("data/director.json","utf8"));
const manifest=JSON.parse(fs.readFileSync("assets/img/director-image-manifest.json","utf8"));
const errors=[];
if(manifest.source?.path!==data.source||manifest.source?.width!==1449||manifest.source?.height!==2576)errors.push("Director source manifest mismatch");
if(JSON.stringify(manifest.crop)!==JSON.stringify(data.crop)||data.crop.left!==200||data.crop.top!==180||data.crop.width!==1048||data.crop.height!==1310)errors.push("Director head-and-shoulders crop does not match the approved source bounds");
if(fs.existsSync(data.source)===false)errors.push("Director source missing from source-assets");
if(fs.existsSync("assets/img/shabber-ali-khan-original.jpg"))errors.push("Original director source must not be published under assets/img");
const expected={
 "portrait-480-avif":[480,600,"avif"],"portrait-480-webp":[480,600,"webp"],
 "portrait-960-avif":[960,1200,"avif"],"portrait-960-webp":[960,1200,"webp"],"portrait-jpeg":[960,1200,"jpeg"],
 "square-480-avif":[480,480,"avif"],"square-480-webp":[480,480,"webp"],
 "square-960-avif":[960,960,"avif"],"square-960-webp":[960,960,"webp"],"square-jpeg":[960,960,"jpeg"]
};
if(manifest.images?.length!==10)errors.push("Expected exactly ten director image variants");
for(const [key,[width,height,format]] of Object.entries(expected)){
 const item=manifest.images.find(x=>x.key===key),filename=data.images[key];
 if(!item||item.filename!==filename){errors.push("Manifest/data mismatch: "+key);continue;}
 const file=path.join(process.cwd(),filename);
 if(!fs.existsSync(file)){errors.push("Missing director image: "+filename);continue;}
 const bytes=fs.readFileSync(file),m=await sharp(bytes).metadata();
 const actualFormat=format==="avif"&&m.format==="heif"?"avif":m.format;if(m.width!==width||m.height!==height||actualFormat!==format)errors.push("Wrong dimensions or format: "+filename);
 if(bytes.length!==item.bytes)errors.push("Manifest byte count mismatch: "+filename);
 if(m.exif||m.iptc||m.xmp)errors.push("Image metadata remains: "+filename);
}
const about=fs.readFileSync("founder-team/index.html","utf8");
if(!about.includes('alt="Portrait of '+data.name+', '+data.title+'"'))errors.push("Director portrait alt text mismatch");
if(!about.includes('width="960"')||!about.includes('height="1200"'))errors.push("Director portrait intrinsic dimensions missing");
if(!about.includes('loading="lazy"'))errors.push("Director portrait must load lazily");
if(!about.includes(data.name)||!about.includes(data.title))errors.push("Visible director identity missing");
const marker='<script type="application/ld+json">';
const markerStart=about.indexOf(marker),markerEnd=markerStart<0?-1:about.indexOf("</script>",markerStart+marker.length);
const jsonLd=markerStart>=0&&markerEnd>markerStart?about.slice(markerStart+marker.length,markerEnd):"";
const graph=jsonLd?JSON.parse(jsonLd)["@graph"]||[]:[];
const person=graph.find(x=>x["@type"]==="Person"&&x.name===data.name);
if(!person||person.jobTitle!==data.title||person.worksFor?.["@id"]!=="https://shalimoosavi.github.io/SAYANJALI_NEXUS/#organization")errors.push("Director Person schema must match visible identity and Organization");
if(person&&Object.keys(person).some(k=>!["@type","@id","name","jobTitle","worksFor"].includes(k)))errors.push("Director Person schema contains unapproved facts");
const careers=fs.readFileSync("careers/index.html","utf8");
if(careers.includes(data.name)||careers.includes("shabber-ali-khan"))errors.push("Director profile must not alter Careers pages");
const sitemap=fs.readFileSync("sitemap.xml","utf8");
for(const key of ["portrait-jpeg","square-jpeg"]){const item=manifest.images.find(x=>x.key===key);if(!item||!sitemap.includes("https://shalimoosavi.github.io/SAYANJALI_NEXUS/"+item.filename))errors.push("Director image sitemap missing "+key);}
console.log(JSON.stringify({variants:manifest.images?.length,sourceExcludedFromAssets:!fs.existsSync("assets/img/shabber-ali-khan-original.jpg"),errors},null,2));
if(errors.length)process.exitCode=1;
