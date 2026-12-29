import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {LOCALE_REGISTRY,assertLocaleParity,loadLocale,localeForPath,localizedPath,translate} from "./i18n.mjs";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const english=loadLocale(root,"en-IN");
const site=JSON.parse(fs.readFileSync(path.join(root,"data/site.json"),"utf8"));
const products=JSON.parse(fs.readFileSync(path.join(root,"data/products.json"),"utf8"));
const team=JSON.parse(fs.readFileSync(path.join(root,"data/team.json"),"utf8"));
const founder=JSON.parse(fs.readFileSync(path.join(root,"data/founder.json"),"utf8"));
const faqs=JSON.parse(fs.readFileSync(path.join(root,"data/faq.json"),"utf8"));
const statusLabels=["Beta","Testnet-stage","Experimental","Prototype","Planned","Active","Early work"];
const builder=fs.readFileSync(path.join(root,"scripts/build.mjs"),"utf8");
const translatorDeclaration=builder.indexOf("const tr=");
const leadershipFaqDeclaration=builder.indexOf("const leadershipFaq=");
assert.ok(translatorDeclaration>=0&&leadershipFaqDeclaration>translatorDeclaration,"Translated FAQ data must initialize after the translator");
assert.ok(!builder.includes('faqs.slice(0,4).map(x=>({"@type":"Question"'),"Homepage FAQ JSON-LD must use translated homeFaq data");
assert.equal(english.direction,"ltr");
assert.equal(translate(english,"nav.products"),"Products");
const referencedKeys=[...builder.matchAll(/tr\("([^"]+)"/g)].map(match=>match[1]).filter(key=>!key.endsWith("."));
for(const key of referencedKeys) assert.ok(Object.hasOwn(english.strings,key),"Builder references missing English key: "+key);
for(const product of products) assert.equal(translate(english,"product."+product.slug+".description"),product.description,"Product description source mismatch: "+product.slug);
const productDetailLabels=["vertical","status","primaryStack","platforms","license","latestRelease","lastPush","evidenceSource","repository","liveDemo","verified","whatItDoes","architecture","engineeringEvidence","latestWorkflow","noWorkflow","evidenceSnapshot","limitations","gettingStarted","readmeInstructions","readReadme","faq","relatedProducts","noRelated","browseProducts","viewVerticals"];
// Some valid translations are identical to English (Portuguese "Status" is one example).
const validUnchangedTranslations=new Set(["pt-BR:productDetail.status"]);
assert.equal(translate(loadLocale(root,"pt-BR"),"productDetail.status"),"Status","Portuguese cognate regression: Status is valid Portuguese");
for(const key of productDetailLabels) assert.ok(translate(english,"productDetail."+key),"Missing English product detail label: "+key);
const productDetailSupport=["statusExplanation","faqSourceQuestion","faqSourceAnswer","faqStatusQuestion","faqStatusAnswer","faqSetupQuestion","faqSetupAnswer","viewRepository","careersLink","faqLimitationsQuestion"];
for(const key of productDetailSupport) assert.ok(translate(english,"productDetail."+key),"Missing product detail support key: "+key);
for(const locale of Object.keys(LOCALE_REGISTRY)) { const bundle=loadLocale(root,locale); assert.ok(translate(bundle,"productDetail.faqSourceQuestion"),"Missing product-specific FAQ question: "+locale); assert.ok(translate(bundle,"productDetail.faqLimitationsQuestion"),"Missing product limitations FAQ question: "+locale); }

const nexusintelFields=["description","features.0","features.1","features.2","features.3","features.4","architecture","tests","limitations","metaDescription"];
const nexusintelSource=products.find(product=>product.slug==="nexusintel-ai");
assert.ok(nexusintelSource,"NexusIntel AI product source missing");
assert.equal(translate(english,"product.nexusintel-ai.description"),nexusintelSource.description);
for(let index=0;index<nexusintelSource.features.length;index++) assert.equal(translate(english,"product.nexusintel-ai.features."+index),nexusintelSource.features[index],"NexusIntel feature source mismatch: "+index);
for(const field of ["architecture","tests","limitations","metaDescription"]) assert.equal(translate(english,"product.nexusintel-ai."+field),nexusintelSource[field],"NexusIntel source mismatch: "+field);
for(const locale of Object.keys(LOCALE_REGISTRY).filter(locale=>locale!=="en-IN")){
 const bundle=loadLocale(root,locale);
 for(const field of nexusintelFields) assert.notEqual(translate(bundle,"product.nexusintel-ai."+field),translate(english,"product.nexusintel-ai."+field),"Untranslated NexusIntel detail: "+locale+"/"+field);
}
const localizedProductSlugs=["sayanjali-blockchain","syj-opentrade-logic","syj-aegis","syj-edgemind","syj-llm","syj-deploy","syj-launchpad","syj-hcm","devxchange","syj-video-forge"];
for(const slug of localizedProductSlugs){
 const source=products.find(product=>product.slug===slug);
 assert.ok(source,"Localized product source missing: "+slug);
 const fields=["description","architecture","tests","limitations","metaDescription"];
 for(const field of fields) assert.equal(translate(english,"product."+slug+"."+field),source[field],"English product source mismatch: "+slug+"/"+field);
 for(let index=0;index<source.features.length;index++) assert.equal(translate(english,"product."+slug+".features."+index),source.features[index],"English product feature mismatch: "+slug+"/"+index);
 for(const locale of Object.keys(LOCALE_REGISTRY).filter(locale=>locale!=="en-IN")){
  const bundle=loadLocale(root,locale);
  for(const field of fields) assert.notEqual(translate(bundle,"product."+slug+"."+field),translate(english,"product."+slug+"."+field),"Untranslated product content: "+locale+"/"+slug+"/"+field);
  for(let index=0;index<source.features.length;index++) assert.notEqual(translate(bundle,"product."+slug+".features."+index),translate(english,"product."+slug+".features."+index),"Untranslated product feature: "+locale+"/"+slug+"/"+index);
 }
}

for(const person of team.people) {
  if(person.text) assert.equal(translate(english,"team."+person.id+".text"),person.text,"Team profile source mismatch: "+person.id);
  assert.equal(translate(english,"team."+person.id+".title"),person.title,"Team title source mismatch: "+person.id);
  if(person.source) assert.equal(translate(english,"team."+person.id+".alt"),person.alt,"Team alt source mismatch: "+person.id);
}
assert.equal(translate(english,"team.syed-ali-hasan-moosavi.text"),founder.bio,"Founder profile source mismatch");
const leadershipFaqs={location:"Where is SAYANJALI NEXUS PRIVATE LIMITED located?",hyder:"Who is Hyder Ali Khan?",ceo:"Who is the CEO of SAYANJALI NEXUS?",founder:"Who founded SAYANJALI NEXUS?"};
for(let index=0;index<4;index++){
  const source=faqs[index];
  assert.equal(translate(english,"faq.home."+index+".question"),source.question,"Homepage FAQ question source mismatch: "+index);
  assert.equal(translate(english,"faq.home."+index+".answer"),source.answer,"Homepage FAQ answer source mismatch: "+index);
}
for(const status of statusLabels) assert.equal(translate(english,"status."+status),status,"English maturity label mismatch: "+status);
for(const [id,question] of Object.entries(leadershipFaqs)){
  const source=faqs.find(item=>item.question===question);
  assert.ok(source,"Leadership FAQ source missing: "+id);
  assert.equal(translate(english,"faq.leadership."+id+".question"),source.question,"FAQ question source mismatch: "+id);
  assert.equal(translate(english,"faq.leadership."+id+".answer"),source.answer,"FAQ answer source mismatch: "+id);
}
for(const [route,key] of Object.entries({"/":"home","/about/":"about","/products/":"products","/founder-team/":"team"})){
  assert.equal(translate(english,"meta."+key+".title"),site.pageMeta[route]?.title||"Founder & Team | SAYANJALI NEXUS","English metadata title mismatch: "+route);
  assert.ok(translate(english,"meta."+key+".description").length>40,"Metadata description too short: "+route);
}
assert.equal(translate(english,"common.lastUpdated",{date:"27 December 2026"}),"Last updated: 27 December 2026");
for(const [field,key] of Object.entries({heroLine:"content.site.heroLine",about:"content.site.about",philosophy:"content.site.philosophy",founderQuote:"content.site.founderQuote",footerQuote:"content.site.footerQuote",vision:"content.site.vision",ventures:"content.site.ventures",footer:"content.site.footer"})){
  assert.equal(translate(english,key),site[field],"English locale source must preserve data/site.json field: "+field);
}
site.mission.forEach((value,index)=>assert.equal(translate(english,"content.site.mission."+index),value,"English mission source mismatch: "+index));
assert.equal(localeForPath("/"),"en-IN");
assert.equal(localeForPath("/pt-br/products/"),"pt-BR");
assert.equal(localeForPath("/ur/about/"),"ur");
assert.equal(localizedPath("en-IN","/about/"),"/about/");
assert.throws(()=>localizedPath("ur","/about/"),/not complete/);
assert.throws(()=>translate(english,"missing.key"),/Missing translation key/);
assert.throws(()=>translate(english,"common.lastUpdated"),/Missing interpolation value/);
assert.throws(()=>assertLocaleParity(english,{locale:"es",strings:{}}),/incomplete/);
assert.throws(()=>assertLocaleParity({locale:"en-IN",strings:{label:"Updated {date}"}},{locale:"es",strings:{label:"Actualizado"}}),/placeholder mismatch/);
const localeChecks=[];
for(const [locale,config] of Object.entries(LOCALE_REGISTRY)){
  assert.ok(config.prefix!==undefined);
  assert.ok(["ltr","rtl"].includes(config.direction));
  if(locale!=="en-IN"){
    const bundle=loadLocale(root,locale);
    assertLocaleParity(english,bundle);
    for(const product of products) assert.notEqual(translate(bundle,"product."+product.slug+".description"),translate(english,"product."+product.slug+".description"),"Untranslated product description: "+locale+"/"+product.slug);
    for(const key of productDetailLabels) if(!validUnchangedTranslations.has(locale+":productDetail."+key)) assert.notEqual(translate(bundle,"productDetail."+key),translate(english,"productDetail."+key),"Untranslated product detail interface: "+locale+"/"+key);
    for(let index=0;index<4;index++) {
      assert.notEqual(translate(bundle,"faq.home."+index+".question"),translate(english,"faq.home."+index+".question"),"Untranslated homepage FAQ: "+locale+"/"+index);
      assert.notEqual(translate(bundle,"faq.home."+index+".answer"),translate(english,"faq.home."+index+".answer"),"Untranslated homepage FAQ answer: "+locale+"/"+index);
    }
    for(const status of statusLabels) assert.notEqual(translate(bundle,"status."+status),translate(english,"status."+status),"Untranslated status label: "+locale+"/"+status);
    for(const person of team.people) {
      if(person.text) assert.notEqual(translate(bundle,"team."+person.id+".text"),translate(english,"team."+person.id+".text"),"Untranslated team text: "+locale+"/"+person.id);
      assert.notEqual(translate(bundle,"team."+person.id+".title"),translate(english,"team."+person.id+".title"),"Untranslated team title: "+locale+"/"+person.id);
    }
    for(const id of Object.keys(leadershipFaqs)) {
      assert.notEqual(translate(bundle,"faq.leadership."+id+".question"),translate(english,"faq.leadership."+id+".question"),"Untranslated FAQ: "+locale+"/"+id);
      assert.notEqual(translate(bundle,"faq.leadership."+id+".answer"),translate(english,"faq.leadership."+id+".answer"),"Untranslated FAQ answer: "+locale+"/"+id);
    }
    assert.equal(config.published,false,"Incomplete locale must remain unpublished: "+locale);
    localeChecks.push({locale,keys:Object.keys(bundle.strings).length,direction:bundle.direction,published:config.published});
  }
}
console.log(JSON.stringify({localeRegistry:Object.keys(LOCALE_REGISTRY),englishKeys:Object.keys(english.strings).length,nonEnglishBundles:localeChecks,tests:"passed"}));
