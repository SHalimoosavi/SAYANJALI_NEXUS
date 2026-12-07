import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import http from "node:http";

const root=process.cwd(),base="https://shalimoosavi.github.io/SAYANJALI_NEXUS/";
const data=JSON.parse(fs.readFileSync("data/founder.json","utf8"));
const manifest=JSON.parse(fs.readFileSync("assets/img/founder-image-manifest.json","utf8"));
const jobs=JSON.parse(fs.readFileSync("data/jobs.json","utf8"));
const errors=[],fail=x=>errors.push(x);
const expected=new Map([
 ["square-507-webp",[507,507,"webp"]],["square-507-jpeg",[507,507,"jpeg"]],
 ["square-400-webp",[400,400,"webp"]],["square-400-jpeg",[400,400,"jpeg"]],
 ["og-1200x630-webp",[1200,630,"webp"]],["og-1200x630-jpeg",[1200,630,"jpeg"]]
]);
if(manifest.source?.width!==507||manifest.source?.height!==508)fail("Founder source must remain 507x508");
if(manifest.images.length!==expected.size)fail("Expected exactly six founder image variants");
for(const item of manifest.images){
 const wanted=expected.get(item.key);
 if(!wanted){fail("Unexpected founder image key: "+item.key);continue;}
 const file=path.join(root,item.filename);
 if(!fs.existsSync(file)){fail("Missing image "+item.filename);continue;}
 const bytes=fs.readFileSync(file),meta=await sharp(bytes).metadata(),ext=path.extname(file);
 const signature=ext===".jpg"?(bytes[0]===255&&bytes[1]===216&&bytes[2]===255):ext===".webp"?(bytes.toString("ascii",0,4)==="RIFF"&&bytes.toString("ascii",8,12)==="WEBP"):false;
 if(!signature||meta.format!==item.format)fail("File type/extension mismatch: "+item.filename);
 if(meta.exif||meta.iptc||meta.xmp)fail("Image metadata remains: "+item.filename);
 if(bytes.length>=150*1024)fail("File exceeds 150 KB: "+item.filename);
 if(bytes.length!==item.bytes||meta.width!==item.width||meta.height!==item.height)fail("Manifest mismatch: "+item.filename);
 if(meta.width!==wanted[0]||meta.height!==wanted[1]||meta.format!==wanted[2])fail("Wrong dimensions/format for "+item.key);
}
for(const [key,filename] of Object.entries(data.images||{})){
 const item=manifest.images.find(x=>x.key===key);
 if(!item||item.filename!==filename)fail("Founder data/manifest mismatch: "+key);
}
if(/blur|composite|square-800|wide-16x9/i.test(manifest.treatment||""))fail("Manifest still describes blurred or superseded image variants");
const mime={jpeg:"image/jpeg",webp:"image/webp"};
const server=http.createServer((req,res)=>{
 const rel=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname.slice(1));
 const item=manifest.images.find(x=>x.filename===rel);
 if(!item){res.writeHead(404).end();return;}
 fs.readFile(path.join(root,rel),(error,bytes)=>{if(error){res.writeHead(404).end();return;}res.writeHead(200,{"content-type":mime[item.format]}).end(bytes);});
});
await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(4180,"127.0.0.1",resolve);});
try{
 for(const item of manifest.images){
  const response=await fetch("http://127.0.0.1:4180/"+item.filename);
  if(response.status!==200)fail("Built image URL did not return HTTP 200: "+item.filename+" ("+response.status+")");
  if(!response.headers.get("content-type")?.includes(item.mime))fail("Built image URL returned wrong MIME: "+item.filename);
 }
}finally{await new Promise(resolve=>server.close(resolve));}
function graphFor(file){
 const html=fs.readFileSync(file,"utf8");
 for(const m of html.matchAll(/<img\b[^>]*>/gi)){
  if(!/\balt=["'][^"']+["']/.test(m[0]))fail(file+" image missing alt");
  if(!/\bwidth=["']\d+["']/.test(m[0])||!/\bheight=["']\d+["']/.test(m[0]))fail(file+" image missing dimensions");
  const src=(m[0].match(/\bsrc=["']([^"']+)["']/)||[])[1];
  if(src?.startsWith(base)){const rel=new URL(src).pathname.replace("/SAYANJALI_NEXUS/","");if(!fs.existsSync(path.join(root,rel)))fail(file+" image URL missing: "+src);}
 }
 const block=(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)||[])[1];
 if(!block){fail(file+" JSON-LD missing");return [];}
 try{return JSON.parse(block)["@graph"]||[];}catch(e){fail(file+" invalid JSON-LD: "+e.message);return [];}
}
const home=fs.readFileSync("index.html","utf8"),about=fs.readFileSync("about/index.html","utf8"),careers=fs.readFileSync("careers/index.html","utf8");
for(const route of ["index.html","about/index.html"])for(const fact of [data.name,data.title,data.bio])if(!fs.readFileSync(route,"utf8").includes(fact))fail(route+" visible founder fact missing: "+fact);
if(!about.includes('alt="'+data.alt+'"'))fail("About image alt text does not exactly match founder data");
const caption=data.name+" — "+data.title;
for(const value of [data.name,data.title,data.bio,caption])if(!about.includes(value))fail("About visible founder fact missing: "+value);
if(/founder-card|Syed Ali Hasan Moosavi|#person-syed-ali-hasan-moosavi|#founder-image|Application status/i.test(careers))fail("Careers page still contains founder content/schema or Application status");
for(const route of ["careers/index.html",...jobs.map(j=>"careers/"+j.slug+"/index.html")]){
 const graph=graphFor(route);
 if(graph.some(n=>n["@type"]==="Person"||n["@type"]==="ImageObject"))fail(route+" must not include Person or ImageObject schema");
}
const aboutGraph=graphFor("about/index.html"),person=aboutGraph.find(n=>n["@type"]==="Person"&&n.name===data.name),org=aboutGraph.find(n=>n["@type"]==="Organization"&&n["@id"]===base+"#organization"),profile=aboutGraph.find(n=>n["@type"]==="ProfilePage"),image=aboutGraph.find(n=>n["@type"]==="ImageObject"&&n.caption===caption);
if(!person||person.jobTitle!==data.title)fail("Person schema and visible founder title differ");
if(!person||person.address?.addressLocality!=="Hyderabad"||person.address?.addressCountry!=="IN")fail("Person address incorrect");
if(!person||person.image?.length!==2||!person.image.some(x=>x.includes("square-507"))||!person.image.some(x=>x.includes("square-400")))fail("Person image array must contain the 507 and 400 px crops");
if(!person||JSON.stringify(person.sameAs)!==JSON.stringify(data.profileLinks))fail("Person sameAs mismatch");
if(!org||org.founder?.["@id"]!==person?.["@id"])fail("Organization founder reference mismatch");
if(!profile||profile.mainEntity?.["@id"]!==person?.["@id"])fail("ProfilePage mainEntity mismatch");
if(!image||!image.contentUrl?.includes("square-507")||image.width!==507||image.height!==507)fail("Founder ImageObject must use the 507x507 crop");
const sitemap=fs.readFileSync("sitemap.xml","utf8");
if(!sitemap.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'))fail("Image sitemap namespace missing");
for(const key of ["square-507-jpeg","square-400-jpeg","og-1200x630-jpeg"]){const item=manifest.images.find(x=>x.key===key);if(!item||!sitemap.includes(base+item.filename))fail("Image sitemap entry missing: "+key);}
if(!/<url>[\s\S]*?<loc>[^<]*\/about\/<\/loc>[\s\S]*?<image:image>/.test(sitemap))fail("Image entries are not nested under About URL");
const robots=fs.readFileSync("robots.txt","utf8");
if(/Disallow:\s*\/assets\//i.test(robots)||!/Allow:\s*\/assets\//i.test(robots))fail("robots.txt does not explicitly allow /assets/");
const expectedIntro="Complete the form below and attach your CV (PDF, DOC or DOCX, up to 5 MB).";
if(!careers.includes(expectedIntro))fail("Careers form introduction is incorrect");
console.log(JSON.stringify({images:manifest.images.length,source:"507x508",squareCrops:["507x507","400x400"],openGraph:"1200x630 solid #041e3f with native-size centered photo",aboutFounderVisible:true,careersFounderAbsent:true,personSchema:!!person,profilePage:!!profile,imageObject:!!image,imageSitemap:true,robotsAssetsAllowed:true,errors},null,2));
if(errors.length)process.exitCode=1;
