import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {loadLocale,translate} from "./i18n.mjs";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const site=JSON.parse(fs.readFileSync(path.join(root,"data/site.json"),"utf8"));
const locale=loadLocale(root,"pt-BR");
const base=site.siteUrl;
const esc=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const specs=[
 {file:"pt-br/index.html",route:"/",meta:"home",body:["content.site.heroLine","content.site.about","page.home.facts","page.home.buildPublic"]},
 {file:"pt-br/about/index.html",route:"/about/",meta:"about",body:["page.about.title","page.about.brand","page.about.facts","page.about.founderTeam","team.hyder-ali-khan.text"]},
 {file:"pt-br/founder-team/index.html",route:"/founder-team/",meta:"team",body:["page.team.title","page.team.description","page.team.leadership","team.syed-ali-hasan-moosavi.text","team.hyder-ali-khan.text"]},
 {file:"pt-br/products/index.html",route:"/products/",meta:"products",body:["page.products.title","page.products.description","page.products.catalogue"]}
];
const nav=[["nav.products","/products/"],["nav.ecosystem","/ecosystem/"],["nav.blockchain","/blockchain/"],["nav.docs","/docs/"],["nav.openSource","/open-source/"],["nav.careers","/careers/"],["nav.globalOperations","/global-operations/"],["nav.about","/about/"],["nav.founderTeam","/founder-team/"],["nav.contact","/contact/"]];
const htmlByFile={};
for(const spec of specs){
 const html=fs.readFileSync(path.join(root,spec.file),"utf8");
 htmlByFile[spec.file]=html;
 assert.match(html,/<html lang="pt-BR">/,"Wrong document language: "+spec.file);
 assert.ok(html.includes('<link rel="canonical" href="'+base+"pt-br"+(spec.route==="/" ? "/" : spec.route)+'">'),"Wrong localized canonical: "+spec.file);
 assert.ok(html.includes("<title>"+esc(translate(locale,"meta."+spec.meta+".title"))+"</title>"),"Wrong localized title: "+spec.file);
 assert.ok(html.includes('<meta name="description" content="'+esc(translate(locale,"meta."+spec.meta+".description"))+'">'),"Wrong localized description: "+spec.file);
 for(const key of spec.body)assert.ok(html.includes(esc(translate(locale,key))),"Localized body content missing "+key+" in "+spec.file);
 for(const [key,route] of nav){
  assert.ok(html.includes('href="'+base+"pt-br"+route+'">'+esc(translate(locale,key))+"</a>"),"Localized navigation missing "+key+" in "+spec.file);
 }
 const hrefs=[...html.matchAll(/href="([^"]+)"/g)].map(match=>match[1]);
 for(const href of hrefs.filter(value=>value.startsWith(base))){
  if(href.includes("/assets/")||/\/(favicon\.ico|apple-touch-icon\.png|site\.webmanifest)$/.test(href))continue;
  assert.ok(href.startsWith(base+"pt-br/"),"Internal page link escaped pt-BR prefix in "+spec.file+": "+href);
 }
}
const genericRoutes={docs:"/docs/",engineering:"/engineering/",roadmap:"/roadmap/",changelog:"/changelog/",press:"/press/",privacy:"/privacy/",terms:"/terms/",security:"/security/"};
const genericFiles=[];
for(const [slug,route] of Object.entries(genericRoutes)){
 const file="pt-br/"+route.slice(1)+"index.html";
 const html=fs.readFileSync(path.join(root,file),"utf8");
 genericFiles.push(file);
 assert.match(html,/<html lang="pt-BR">/,"Wrong generic page language: "+slug);
 assert.ok(html.includes('<link rel="canonical" href="'+base+"pt-br"+route+'">'),"Wrong generic canonical: "+slug);
 assert.ok(html.includes("<title>"+esc(translate(locale,"meta.generic."+slug+".title"))+"</title>"),"Wrong generic title: "+slug);
 assert.ok(html.includes('<meta name="description" content="'+esc(translate(locale,"meta.generic."+slug+".description"))+'">'),"Wrong generic description: "+slug);
 assert.ok(html.includes(translate(locale,"localized."+slug+".body",{company:site.company,location:site.location,tagline:site.tagline})),"Missing localized generic body: "+slug);
 for(const [key,navRoute] of nav)assert.ok(html.includes('href="'+base+"pt-br"+navRoute+'">'+esc(translate(locale,key))+"</a>"),"Localized navigation missing "+key+" on "+slug);
 const hrefs=[...html.matchAll(/href="([^"]+)"/g)].map(match=>match[1]);
 for(const href of hrefs.filter(value=>value.startsWith(base))){
  if(href.includes("/assets/")||/\/(favicon\.ico|apple-touch-icon\.png|site\.webmanifest)$/.test(href))continue;
  assert.ok(href.startsWith(base+"pt-br/"),"Generic internal link escaped pt-BR prefix in "+slug+": "+href);
 }
}
const products=JSON.parse(fs.readFileSync(path.join(root,"data/products.json"),"utf8"));
const productHtml=htmlByFile["pt-br/products/index.html"];
for(const product of products)assert.ok(productHtml.includes(esc(translate(locale,"product."+product.slug+".description"))),"Missing translated catalogue description: "+product.slug);
const productFiles=[];
for(const product of products){
 const route="/products/"+product.slug+"/";
 const file="pt-br/products/"+product.slug+"/index.html";
 const html=fs.readFileSync(path.join(root,file),"utf8");
 productFiles.push(file);
 assert.match(html,/<html lang="pt-BR">/,"Wrong product document language: "+product.slug);
 assert.ok(html.includes('<link rel="canonical" href="'+base+"pt-br"+route+'">'),"Wrong product canonical: "+product.slug);
 for(const key of ["description","architecture","tests","limitations","metaDescription"])assert.ok(html.includes(esc(translate(locale,"product."+product.slug+"."+key))),"Missing localized product "+key+": "+product.slug);
 assert.ok(html.includes(esc(translate(locale,"productVertical."+product.vertical))),"Missing localized product vertical: "+product.slug);
 for(let i=0;i<product.features.length;i++)assert.ok(html.includes(esc(translate(locale,"product."+product.slug+".features."+i))),"Missing localized product feature "+i+": "+product.slug);
 for(const key of ["productDetail.whatItDoes","productDetail.architecture","productDetail.engineeringEvidence","productDetail.limitations","productDetail.gettingStarted","productDetail.faq","productDetail.relatedProducts"])assert.ok(html.includes(esc(translate(locale,key))),"Missing localized product detail label "+key+": "+product.slug);
 const hrefs=[...html.matchAll(/href="([^"]+)"/g)].map(match=>match[1]);
 for(const href of hrefs.filter(value=>value.startsWith(base))){
  if(href.includes("/assets/")||/\/(favicon\.ico|apple-touch-icon\.png|site\.webmanifest)$/.test(href))continue;
  assert.ok(href.startsWith(base+"pt-br/"),"Product internal link escaped pt-BR prefix in "+product.slug+": "+href);
 }
}
const localizedRepoCount=String(site.publicRepoCount)+" "+translate(locale,"page.home.fact.repositories")+" "+translate(locale,"page.home.fact.asOf");
assert.ok(htmlByFile["pt-br/products/index.html"].includes(esc(localizedRepoCount)),"Products catalogue repository evidence line must be localized");
const team=JSON.parse(fs.readFileSync(path.join(root,"data/team.json"),"utf8"));
const teamHtml=htmlByFile["pt-br/founder-team/index.html"];
for(const person of team.people){
 assert.ok(teamHtml.includes(esc(translate(locale,"team."+person.id+".title"))),"Missing translated team title: "+person.id);
 if(person.text)assert.ok(teamHtml.includes(esc(translate(locale,"team."+person.id+".text"))),"Missing translated team profile: "+person.id);
}
const assetRefs=Object.values(htmlByFile).flatMap(html=>[...html.matchAll(/(?:href|src|srcset)="([^"]+)"/g)].flatMap(match=>match[1].split(",").map(part=>part.trim().split(/\s+/)[0])).filter(value=>value.startsWith(base+"assets/")));
assert.ok(assetRefs.length>=10,"Expected static CSS, JS, logo and portrait assets across primary pages");
const basePath=new URL(base).pathname;
for(const asset of assetRefs){
 const relative=new URL(asset).pathname.slice(basePath.length);
 assert.ok(fs.existsSync(path.join(root,relative)),"Referenced asset file missing from build: "+asset);
}
const extraRoutes=["/ecosystem/","/founder-team/hyder-ali-khan/"];
const extraFiles=extraRoutes.map(route=>"pt-br"+route+"index.html");
for(const route of extraRoutes){
 const html=fs.readFileSync(path.join(root,"pt-br"+route+"index.html"),"utf8");
 assert.match(html,/<html lang="pt-BR">/,"Wrong document language: "+route);
 assert.ok(html.includes('<link rel="canonical" href="'+base+"pt-br"+route+'">'),"Wrong canonical: "+route);
}
const walk=(dir,prefix="")=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(dir,entry.name),prefix+entry.name+"/"):[prefix+entry.name]);
const actualHtml=walk(path.join(root,"pt-br")).filter(file=>file.endsWith(".html")).map(file=>"pt-br/"+file).sort();
assert.deepEqual(actualHtml,[...specs.map(spec=>spec.file),...genericFiles,...productFiles,...extraFiles].sort(),"Unexpected pt-BR HTML output set");
for(const other of ["es","fr","de","ur","hi","te"])assert.ok(!fs.existsSync(path.join(root,other)),"Other locale must remain unpublished: "+other);
const notFound=fs.readFileSync(path.join(root,"404.html"),"utf8");
for(const phrase of ["location.pathname.includes(\"/pt-br/\")","document.documentElement.lang=\"pt-BR\"","Não foi possível encontrar esta página.","Ir para a página inicial","base+\"pt-br/products/\""])assert.ok(notFound.includes(phrase),"Localized 404 handling missing: "+phrase);
const staticWorkflow=fs.readFileSync(path.join(root,".github/workflows/static.yml"),"utf8");
assert.ok(!staticWorkflow.includes("I18N_PREVIEW_LOCALE"),"Production static.yml must never enable incomplete locale previews");
console.log(JSON.stringify({locale:"pt-BR",generatedHtml:actualHtml,canonicalAndLang:"passed on all pages",navigation:"10 translated links per page",catalogueDescriptions:products.length,productDetailPages:productFiles.length,genericCompanyAndLegalPages:genericFiles.length,teamProfiles:team.people.length,assetReferences:assetRefs.length,tests:"passed"},null,2));
