import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {LOCALE_REGISTRY,assertLocaleParity,loadLocale,localeForPath,localizedPath,translate} from "./i18n.mjs";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const english=loadLocale(root,"en-IN");
const site=JSON.parse(fs.readFileSync(path.join(root,"data/site.json"),"utf8"));
assert.equal(english.direction,"ltr");
assert.equal(translate(english,"nav.products"),"Products");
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
    assert.equal(config.published,false,"Incomplete locale must remain unpublished: "+locale);
    localeChecks.push({locale,keys:Object.keys(bundle.strings).length,direction:bundle.direction,published:config.published});
  }
}
console.log(JSON.stringify({localeRegistry:Object.keys(LOCALE_REGISTRY),englishKeys:Object.keys(english.strings).length,nonEnglishBundles:localeChecks,tests:"passed"}));
