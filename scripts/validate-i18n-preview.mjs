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
 {file:"pt-br/global-operations/it-technical-support/index.html",route:"/global-operations/it-technical-support/",meta:"localized.globalOperations.service.it-technical-support",body:["localized.globalOperations.service.it-technical-support.lead","localized.globalOperations.service.it-technical-support.boundaries.0","localized.globalOperations.service.it-technical-support.faq.7.a"]},
 {file:"pt-br/global-operations/accounting-documentation/index.html",route:"/global-operations/accounting-documentation/",meta:"localized.globalOperations.service.accounting-documentation",body:["localized.globalOperations.service.accounting-documentation.lead","localized.globalOperations.service.accounting-documentation.boundaries.0","localized.globalOperations.service.accounting-documentation.faq.7.a"]},
 {file:"pt-br/global-operations/crm-management/index.html",route:"/global-operations/crm-management/",meta:"localized.globalOperations.service.crm-management",body:["localized.globalOperations.service.crm-management.lead","localized.globalOperations.service.crm-management.boundaries.0","localized.globalOperations.service.crm-management.faq.7.a"]},
 {file:"pt-br/global-operations/voice-call-centre/index.html",route:"/global-operations/voice-call-centre/",meta:"localized.globalOperations.service.voice-call-centre",body:["localized.globalOperations.service.voice-call-centre.lead","localized.globalOperations.service.voice-call-centre.boundaries.0","localized.globalOperations.service.voice-call-centre.faq.7.a"]},
 {file:"pt-br/global-operations/email-chat-support/index.html",route:"/global-operations/email-chat-support/",meta:"localized.globalOperations.service.email-chat-support",body:["localized.globalOperations.service.email-chat-support.lead","localized.globalOperations.service.email-chat-support.boundaries.0","localized.globalOperations.service.email-chat-support.faq.7.a"]},
 {file:"pt-br/global-operations/lead-generation/index.html",route:"/global-operations/lead-generation/",meta:"localized.globalOperations.service.lead-generation",body:["localized.globalOperations.service.lead-generation.lead","localized.globalOperations.service.lead-generation.boundaries.0","localized.globalOperations.service.lead-generation.faq.7.a"]},
 {file:"pt-br/global-operations/virtual-assistance/index.html",route:"/global-operations/virtual-assistance/",meta:"localized.globalOperations.service.virtual-assistance",body:["localized.globalOperations.service.virtual-assistance.lead","localized.globalOperations.service.virtual-assistance.boundaries.0","localized.globalOperations.service.virtual-assistance.faq.7.a"]},
 {file:"pt-br/global-operations/data-entry-processing/index.html",route:"/global-operations/data-entry-processing/",meta:"localized.globalOperations.service.data-entry-processing",body:["localized.globalOperations.service.data-entry-processing.lead","localized.globalOperations.service.data-entry-processing.boundaries.0","localized.globalOperations.service.data-entry-processing.faq.7.a"]},
 {file:"pt-br/global-operations/index.html",route:"/global-operations/",meta:"generic.globalOperations",body:["localized.globalOperations.pillar.intro","localized.globalOperations.pillar.definition","localized.globalOperations.pillar.whoFor","localized.globalOperations.pillar.section.0.body","localized.globalOperations.pillar.faq.0.a"]},
 {file:"pt-br/careers/index.html",route:"/careers/",meta:"generic.careers",body:["localized.careers.applicationForm","localized.careers.formIntro","localized.careers.jobTitle","localized.careers.jobDescription"]},
 {file:"pt-br/careers/remote-freelance-business-development-lead-generation-associate/index.html",route:"/careers/remote-freelance-business-development-lead-generation-associate/",meta:"generic.careerJob",body:["localized.careers.jobTitle","localized.careers.jobDescription","localized.careers.jobCompensation","localized.careers.jobQualifications"]},
 {file:"pt-br/open-source/index.html",route:"/open-source/",meta:"generic.os",body:["localized.os.title","localized.os.lead","localized.os.projects"]},
 {file:"pt-br/syj-token/index.html",route:"/syj-token/",meta:"generic.token",body:["localized.token.text.0","localized.token.text.1","localized.token.text.13"]},
 {file:"pt-br/blockchain/index.html",route:"/blockchain/",meta:"generic.blockchain",body:["localized.blockchain.text.0","localized.blockchain.text.1","localized.blockchain.text.13"]},
 {file:"pt-br/contact/index.html",route:"/contact/",meta:"generic.contact",body:["localized.contact.title","localized.contact.lead","localized.contact.details","localized.contact.careers"]},
 {file:"pt-br/faq/index.html",route:"/faq/",meta:"generic.faq",body:["localized.faq.title","localized.faq.lead","localized.faq.section","localized.faq.0.question","localized.faq.19.answer"]},
 {file:"pt-br/index.html",route:"/",meta:"home",body:["content.site.heroLine","content.site.about","page.home.facts","page.home.buildPublic"]},
 {file:"pt-br/about/index.html",route:"/about/",meta:"about",body:["page.about.title","page.about.brand","page.about.facts","page.about.founderTeam","team.hyder-ali-khan.text"]},
 {file:"pt-br/founder-team/index.html",route:"/founder-team/",meta:"team",body:["page.team.title","page.team.description","page.team.leadership","team.syed-ali-hasan-moosavi.text","team.hyder-ali-khan.text"]},
 {file:"pt-br/products/index.html",route:"/products/",meta:"products",body:["page.products.title","page.products.description","page.products.catalogue"]},
 {file:"pt-br/ecosystem/index.html",route:"/ecosystem/",meta:"generic.ecosystem",body:["localized.ecosystem.title","localized.ecosystem.lead","localized.ecosystem.section.verticals","localized.ecosystem.section.relationships"]},
 {file:"pt-br/founder-team/hyder-ali-khan/index.html",route:"/founder-team/hyder-ali-khan/",meta:"generic.hyder",body:["localized.hyder.lead","localized.hyder.section","localized.hyder.roleSummary"]}
];
const nav=[["nav.products","/products/"],["nav.ecosystem","/ecosystem/"],["nav.blockchain","/blockchain/"],["nav.docs","/docs/"],["nav.openSource","/open-source/"],["nav.careers","/careers/"],["nav.globalOperations","/global-operations/"],["nav.about","/about/"],["nav.founderTeam","/founder-team/"],["nav.contact","/contact/"]];
const htmlByFile={};
for(const spec of specs){
 const html=fs.readFileSync(path.join(root,spec.file),"utf8");
 htmlByFile[spec.file]=html;
 assert.match(html,/<html lang="pt-BR">/,"Wrong document language: "+spec.file);
 assert.ok(html.includes('<link rel="canonical" href="'+base+"pt-br"+(spec.route==="/" ? "/" : spec.route)+'">'),"Wrong localized canonical: "+spec.file);
 assert.ok(html.includes("<title>"+esc(translate(locale,spec.meta.startsWith("localized.globalOperations.service.")?spec.meta+".metaTitle":"meta."+spec.meta+".title"))+"</title>"),"Wrong localized title: "+spec.file);
 assert.ok(html.includes('<meta name="description" content="'+esc(translate(locale,spec.meta.startsWith("localized.globalOperations.service.")?spec.meta+".metaDescription":"meta."+spec.meta+".description"))+'">'),"Wrong localized description: "+spec.file);
 for(const key of spec.body)assert.ok(html.includes(esc(translate(locale,key))),"Localized body content missing "+key+" in "+spec.file);
 for(const [key,route] of nav){
  assert.ok(html.includes('href="'+base+"pt-br"+route+'">'+esc(translate(locale,key))+"</a>"),"Localized navigation missing "+key+" in "+spec.file);
 }
 const hrefs=[...html.replace(/<link\b[^>]*\bhreflang="(?:en-IN|x-default)"[^>]*>/gi,"").replace(/<a\b[^>]*\blang="en-IN"[^>]*>[\s\S]*?<\/a>/gi,"").matchAll(/href="([^"]+)"/g)].map(match=>match[1]);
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
 const hrefs=[...html.replace(/<link\b[^>]*\bhreflang="(?:en-IN|x-default)"[^>]*>/gi,"").replace(/<a\b[^>]*\blang="en-IN"[^>]*>[\s\S]*?<\/a>/gi,"").matchAll(/href="([^"]+)"/g)].map(match=>match[1]);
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
 const hrefs=[...html.replace(/<link\b[^>]*\bhreflang="(?:en-IN|x-default)"[^>]*>/gi,"").replace(/<a\b[^>]*\blang="en-IN"[^>]*>[\s\S]*?<\/a>/gi,"").matchAll(/href="([^"]+)"/g)].map(match=>match[1]);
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
const walk=(dir,prefix="")=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(dir,entry.name),prefix+entry.name+"/"):[prefix+entry.name]);
const actualHtml=walk(path.join(root,"pt-br")).filter(file=>file.endsWith(".html")).map(file=>"pt-br/"+file).sort();
assert.deepEqual(actualHtml,[...specs.map(spec=>spec.file),...genericFiles,...productFiles].sort(),"Unexpected pt-BR HTML output set");
assert.equal(actualHtml.length,56,"Expected 56 localized preview pages");
for(const file of actualHtml){const html=fs.readFileSync(path.join(root,file),"utf8");assert.ok(!/NOT PRODUCTION-READY|NOT MAINNET-READY/.test(html),"Untranslated blockchain readiness banner remains in "+file);}

const englishMarkers=/\b(the|and|with|from|this|that|for|is|are|to|of|in|on|not|when|what|who|how|can|will|does|do|a|an|as|by|or|be|it|its|their|our|we|you|your|has|have|was|were|but|if|which|than|while|into|before|after|at|they|them|these|those|there|here|about|without|through|using|based|built|designed|support|services|company|page|more|read|view|browse|learn|contact|apply|role|job|remote|work|home|email|phone|open|current|status|development|project|technology|software|business|leadership|team|profile|available|please|must|should|would|could|may|also|all|any|each|every|some|many|other|same|such|between|under|over|because|during|until|then|whether|where|why|whom|whose|frequently|questions|answers|overview|features|limitations|getting|started|related|products|details|evidence|repository|documentation|terms|privacy|security|operations|location|facts|application|form|submit|selected|file|error|attach|choose|responsibilities|qualifications|compensation|engagement|opportunities|process|management|international|global|client|quality|delivery|workflow|workflows|businesses|offers|describes|intended|remains|currently|according|following|however|therefore)\b/gi;
const portugueseMarkers=/\b(o|a|os|as|de|da|do|das|dos|em|no|na|nos|nas|para|por|com|sem|que|uma|um|e|ou|é|são|está|estão|foi|ser|como|mais|menos|não|seu|sua|seus|suas|este|esta|esse|essa|ao|aos|à|às|também|entre|sobre|cada|pelo|pela|pelos|pelas|apenas|pode|podem|deve|devem|será|serão|tem|têm|já|ainda|quando|onde|quem|qual|quais|porque|durante|após|antes|até|desde|caso|outra|outro|outras|outros|todos|todas|muitos|muitas|alguns|algumas|foi|foram|sua|seus)\b/i;
const htmlText=html=>html.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<svg[\s\S]*?<\/svg>/gi," ").replace(/<pre[\s\S]*?<\/pre>/gi," ").replace(/<[^>]+>/g," ").replace(/https?:\/\/\S+/g," ").replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi," ").replace(/&[a-z#0-9]+;/gi," ").replace(/\s+/g," ").trim();
const englishSentenceFindings=[];
for(const file of actualHtml){
 const html=fs.readFileSync(path.join(root,file),"utf8");
 const sentences=htmlText(html).split(/(?<=[.!?])\s+/).map(x=>x.trim()).filter(x=>x.split(/\s+/).length>=6);
 for(const sentence of sentences){
  const markers=sentence.match(englishMarkers)||[];
  if(markers.length>=2&&!portugueseMarkers.test(sentence))englishSentenceFindings.push(file+": "+sentence.slice(0,240));
 }
}
assert.deepEqual(englishSentenceFindings,[],"English sentences remain in generated pt-BR pages: "+englishSentenceFindings.join(" | "));

for(const other of ["es","fr","de","ur","hi","te"])assert.ok(!fs.existsSync(path.join(root,other)),"Other locale must remain unpublished: "+other);
const notFound=fs.readFileSync(path.join(root,"404.html"),"utf8");
for(const phrase of ["location.pathname.includes(\"/pt-br/\")","document.documentElement.lang=\"pt-BR\"","Não foi possível encontrar esta página.","Ir para a página inicial","base+\"pt-br/products/\""])assert.ok(notFound.includes(phrase),"Localized 404 handling missing: "+phrase);
const sitemap=fs.readFileSync(path.join(root,"sitemap.xml"),"utf8");
assert.ok(sitemap.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'),"Sitemap must declare the XHTML namespace");
for(const file of actualHtml){
 const relative=file.replace(/^pt-br\//,"").replace(/index\.html$/,"");
 const route=relative===""?"/":"/"+relative;
 const portugueseUrl=base+"pt-br"+route;
 const englishUrl=base+route.replace(/^\/+/,"");
 assert.ok(sitemap.includes("<loc>"+portugueseUrl+"</loc>"),"Missing localized sitemap URL: "+portugueseUrl);
 assert.ok(sitemap.includes('<xhtml:link rel="alternate" hreflang="en-IN" href="'+englishUrl+'"/>'),"Missing English sitemap alternate: "+route);
 assert.ok(sitemap.includes('<xhtml:link rel="alternate" hreflang="pt-BR" href="'+portugueseUrl+'"/>'),"Missing Portuguese sitemap alternate: "+route);
 assert.ok(sitemap.includes('<xhtml:link rel="alternate" hreflang="x-default" href="'+englishUrl+'"/>'),"Missing x-default sitemap alternate: "+route);
}
for(const file of actualHtml){
 const relative=file.replace(/^pt-br\//,"");
 const englishFile=relative;
 if(specs.some(spec=>spec.file===("pt-br/"+englishFile)&&spec.route?.startsWith("/global-operations/")))continue; // Preview-only route until the full pt-BR locale is publishable.
 const englishHtml=fs.readFileSync(path.join(root,englishFile),"utf8");
 assert.ok(englishHtml.includes('hreflang="en-IN"')&&englishHtml.includes('hreflang="pt-BR"')&&englishHtml.includes('hreflang="x-default"'),"English page is missing reciprocal hreflang: "+englishFile);
}
const staticWorkflow=fs.readFileSync(path.join(root,".github/workflows/static.yml"),"utf8");
assert.ok(!staticWorkflow.includes("I18N_PREVIEW_LOCALE"),"Production static.yml must never enable incomplete locale previews");
console.log(JSON.stringify({locale:"pt-BR",generatedHtml:actualHtml,canonicalAndLang:"passed on all pages",navigation:"10 translated links per page",catalogueDescriptions:products.length,productDetailPages:productFiles.length,genericCompanyAndLegalPages:genericFiles.length,teamProfiles:team.people.length,assetReferences:assetRefs.length,tests:"passed"},null,2));

// Every link into /pt-br/ must point at a generated file.
{
 // Service pages not translated yet. Remove each slug when its page is added.
 const pending=new Set([].map(slug=>"global-operations/"+slug+"/"));
 const siteBase="https://shalimoosavi.github.io/SAYANJALI_NEXUS/pt-br/";
 const dir=path.join(root,"pt-br"),missing=[];
 for(const name of fs.readdirSync(dir,{recursive:true}).filter(n=>n.endsWith(".html"))){
  const page=fs.readFileSync(path.join(dir,name),"utf8");
  for(const [,href] of page.matchAll(/<a\s[^>]*?href="([^"]+)"/g)){
   if(!href.startsWith(siteBase))continue;
   let target=href.slice(siteBase.length).split(/[?#]/)[0];
   if(target===""||target.endsWith("/"))target+="index.html";
   if(!fs.existsSync(path.join(dir,target))&&!pending.has(target.replace(/index\.html$/,"")))missing.push(name+" -> "+target);
  }
 }
 assert.deepEqual(missing,[],"Links to missing pt-BR pages");
 for(const route of pending)assert.ok(!fs.existsSync(path.join(dir,route,"index.html")),"Remove from pending list: "+route);
 console.log("pt-BR link check passed; pending pages: "+pending.size);
}
