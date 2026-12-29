import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {loadLocale,translate} from "./i18n.mjs";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const html=fs.readFileSync(path.join(root,"pt-br/index.html"),"utf8");
const site=JSON.parse(fs.readFileSync(path.join(root,"data/site.json"),"utf8"));
const locale=loadLocale(root,"pt-BR");
const base=site.siteUrl;
const esc=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
assert.match(html,/<html lang="pt-BR">/,"Preview document language must be pt-BR");
assert.ok(html.includes('<link rel="canonical" href="'+base+'pt-br/">'),"Preview canonical must target pt-br homepage");
assert.ok(html.includes("<title>"+esc(translate(locale,"meta.home.title"))+"</title>"),"Preview title must be localized");
assert.ok(html.includes('<meta name="description" content="'+esc(translate(locale,"meta.home.description"))+'">'),"Preview description must be localized");
for(const [key,route] of [["nav.products","/products/"],["nav.ecosystem","/ecosystem/"],["nav.blockchain","/blockchain/"],["nav.docs","/docs/"],["nav.openSource","/open-source/"],["nav.careers","/careers/"],["nav.globalOperations","/global-operations/"],["nav.about","/about/"],["nav.founderTeam","/founder-team/"],["nav.contact","/contact/"]]){
 const label=esc(translate(locale,key));
 assert.ok(html.includes('href="'+base+"pt-br"+route+'">'+label+"</a>"),"Localized navigation link missing: "+key);
}
assert.ok(html.includes(esc(translate(locale,"content.site.heroLine"))),"Localized homepage hero/body copy missing");
assert.ok(html.includes(esc(translate(locale,"content.site.about"))),"Localized homepage company body copy missing");
assert.ok(html.includes(esc(translate(locale,"page.home.facts"))),"Localized homepage section heading missing");
const hrefs=[...html.matchAll(/href="([^"]+)"/g)].map(match=>match[1]);
for(const href of hrefs.filter(value=>value.startsWith(base))){
 if(href.includes("/assets/")||/\/(favicon\.ico|apple-touch-icon\.png|site\.webmanifest)$/.test(href))continue;
 assert.ok(href.startsWith(base+"pt-br/"),"Internal page link escaped preview locale: "+href);
}
const assetRefs=[...html.matchAll(/(?:href|src|srcset)="([^"]+)"/g)].flatMap(match=>match[1].split(",").map(part=>part.trim().split(/\\s+/)[0])).filter(value=>value.startsWith(base+"assets/"));
assert.ok(assetRefs.length>=3,"Expected CSS, JS and image assets");
const basePath=new URL(base).pathname;
for(const asset of assetRefs){
 const relative=new URL(asset).pathname.slice(basePath.length);
 assert.ok(fs.existsSync(path.join(root,relative)),"Referenced asset file is missing from the build: "+asset);
}
assert.ok(!html.includes(base+"pt-br/assets/"),"Preview must not prefix static asset paths");
const staticWorkflow=fs.readFileSync(path.join(root,".github/workflows/static.yml"),"utf8");
assert.ok(!staticWorkflow.includes("I18N_PREVIEW_LOCALE"),"Production static.yml must never enable incomplete locale previews");
console.log(JSON.stringify({locale:"pt-BR",file:"pt-br/index.html",canonical:base+"pt-br/",navigation:"10 translated links",localizedBody:true,metadata:true,assets:assets.length,tests:"passed"},null,2));
