import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import http from "node:http";
const root=process.cwd(),base="https://shalimoosavi.github.io/SAYANJALI_NEXUS/";
const data=JSON.parse(fs.readFileSync("data/founder.json","utf8"));
const manifest=JSON.parse(fs.readFileSync("assets/img/founder-image-manifest.json","utf8"));
const errors=[],fail=x=>errors.push(x);
if(manifest.images.length!==8)fail("Expected eight founder image variants");
for(const item of manifest.images){
 const file=path.join(root,item.filename);
 if(!fs.existsSync(file)){fail("Missing image "+item.filename);continue;}
 const bytes=fs.readFileSync(file),meta=await sharp(bytes).metadata(),ext=path.extname(file);
 const signature=ext===".jpg"?(bytes[0]===255&&bytes[1]===216&&bytes[2]===255):ext===".webp"?(bytes.toString("ascii",0,4)==="RIFF"&&bytes.toString("ascii",8,12)==="WEBP"):false;
 if(!signature||meta.format!==item.format)fail("File type/extension mismatch: "+item.filename);
 if(meta.exif)fail("EXIF remains: "+item.filename);
 if(bytes.length>=150*1024)fail("File exceeds 150 KB: "+item.filename);
 if(bytes.length!==item.bytes||meta.width!==item.width||meta.height!==item.height)fail("Manifest mismatch: "+item.filename);
}
const mime={jpeg:"image/jpeg",webp:"image/webp"};
const server=http.createServer((req,res)=>{
 const rel=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname.slice(1));
 const item=manifest.images.find(x=>x.filename===rel);
 if(!item){res.writeHead(404).end();return;}
 fs.readFile(path.join(root,rel),(error,bytes)=>{
  if(error){res.writeHead(404).end();return;}
  res.writeHead(200,{"content-type":mime[item.format]}).end(bytes);
 });
});
await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(4180,"127.0.0.1",resolve);});
try{
 for(const item of manifest.images){
  const response=await fetch("http://127.0.0.1:4180/"+item.filename);
  if(response.status!==200)fail("Built image URL did not return HTTP 200: "+item.filename+" ("+response.status+")");
  if(!response.headers.get("content-type")?.includes(item.mime))fail("Built image URL returned wrong MIME: "+item.filename);
 }
}finally{await new Promise(resolve=>server.close(resolve));}
for(const route of ["index.html","about/index.html","careers/index.html"]){
 const html=fs.readFileSync(route,"utf8");
 for(const m of html.matchAll(/<img\b[^>]*>/gi)){
  if(!/\balt=["'][^"']+["']/.test(m[0]))fail(route+" image missing alt");
  if(!/\bwidth=["']\d+["']/.test(m[0])||!/\bheight=["']\d+["']/.test(m[0]))fail(route+" image missing dimensions");
  const src=(m[0].match(/\bsrc=["']([^"']+)["']/)||[])[1];
  if(src&&src.startsWith(base)){
   const rel=new URL(src).pathname.replace("/SAYANJALI_NEXUS/","");
   if(!fs.existsSync(path.join(root,rel)))fail(route+" image URL missing: "+src);
  }
 }
 const blocks=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
 if(!blocks.length)fail(route+" JSON-LD missing");
 for(const block of blocks){try{JSON.parse(block[1]);}catch(e){fail(route+" invalid JSON-LD: "+e.message);}}
}
const about=fs.readFileSync("about/index.html","utf8");
for(const route of ["index.html","about/index.html","careers/index.html"]){const html=fs.readFileSync(route,"utf8");for(const fact of [data.name,data.title,data.bio])if(!html.includes(fact))fail(route+" visible founder fact missing: "+fact);}
if(!about.includes('alt="'+data.alt+'"'))fail("About image alt text does not exactly match founder data");
const caption=data.name+" — "+data.title;
for(const value of [data.name,data.title,data.bio,caption])if(!about.includes(value))fail("About visible founder fact missing: "+value);
const json=JSON.parse((about.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)||[])[1]||"{}");
const graph=json["@graph"]||[],person=graph.find(n=>n["@type"]==="Person"&&n.name===data.name);
const org=graph.find(n=>n["@type"]==="Organization"&&n["@id"]===base+"#organization");
const profile=graph.find(n=>n["@type"]==="ProfilePage");
const image=graph.find(n=>n["@type"]==="ImageObject"&&n.caption===caption);
if(!person||person.jobTitle!==data.title)fail("Person schema and visible founder title differ");
if(!person||person.address?.addressLocality!=="Hyderabad"||person.address?.addressCountry!=="IN")fail("Person address incorrect");
if(!person||person.image?.length!==2)fail("Person image array must contain square and wide URLs");
if(!person||JSON.stringify(person.sameAs)!==JSON.stringify(data.profileLinks))fail("Person sameAs mismatch");
if(!org||org.founder?.["@id"]!==person?.["@id"])fail("Organization founder reference mismatch");
if(!profile||profile.mainEntity?.["@id"]!==person?.["@id"])fail("ProfilePage mainEntity mismatch");
if(!image||!image.contentUrl)fail("ImageObject missing");
const sitemap=fs.readFileSync("sitemap.xml","utf8");
if(!sitemap.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'))fail("Image sitemap namespace missing");
if(!sitemap.includes(base+"assets/img/")||!sitemap.includes(base+"about/"))fail("Founder image sitemap entries missing");
if(!/<url>[\s\S]*?<loc>[^<]*\/about\/<\/loc>[\s\S]*?<image:image>/.test(sitemap))fail("Image entries are not nested under About URL");
const robots=fs.readFileSync("robots.txt","utf8");
if(/Disallow:\s*\/assets\//i.test(robots)||!/Allow:\s*\/assets\//i.test(robots))fail("robots.txt does not explicitly allow /assets/");
console.log(JSON.stringify({images:manifest.images.length,aboutFounderVisible:true,personSchema:!!person,profilePage:!!profile,imageObject:!!image,imageSitemap:true,robotsAssetsAllowed:true,errors},null,2));
if(errors.length)process.exitCode=1;
