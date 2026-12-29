import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {buildCareersPages} from "./careers-build.mjs";
import {localizeCareersHtml} from "./careers-i18n.mjs";
import {loadLocale,translate} from "./i18n.mjs";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const readJson=name=>JSON.parse(fs.readFileSync(path.join(root,name),"utf8"));
const client=fs.readFileSync(new URL("../assets/careers.js",import.meta.url),"utf8");
const browser={window:{},document:{querySelector:()=>null},URLSearchParams};
vm.runInNewContext(client,browser);
const validate=browser.window.SAYANJALI_CAREERS.validateResume;
assert.equal(validate({name:"resume.pdf",type:"application/pdf",size:1024}).ok,true);
assert.equal(validate({name:"resume.pdf",type:"",size:1024}).ok,true,"extension fallback should support browsers without a MIME type");
assert.equal(validate({name:"resume.pdf",type:"application/octet-stream",size:1024}).ok,true,"Android generic MIME should fall back to the allowed file extension");
assert.equal(validate({name:"resume.doc",type:"application/msword",size:1024}).ok,true);
assert.equal(validate({name:"resume.docx",type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",size:1024}).ok,true);
assert.equal(validate({name:"resume.exe",type:"application/pdf",size:1024}).ok,false);
assert.equal(validate({name:"resume.pdf",type:"application/pdf",size:5*1024*1024+1}).ok,false);
assert.equal(validate({name:"resume.pdf",type:"application/pdf",size:0}).ok,false);
assert.equal(validate(null).ok,false);

const source=fs.readFileSync(new URL("../careers/Code.gs",import.meta.url),"utf8");
const sent=[],cache=new Map();
const context={
  JSON,Date,Math,String,Object,Array,Error,RegExp,
  Utilities:{
    base64Decode:s=>Array.from(Buffer.from(s,"base64")),
    newBlob:(bytes,type,name)=>({bytes,type,name}),
    computeDigest:()=>[1,2,3,4],
    base64EncodeWebSafe:()=> "test-key",
    DigestAlgorithm:{SHA_256:"SHA_256"},Charset:{UTF_8:"UTF_8"}
  },
  CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v)})},
  LockService:{getScriptLock:()=>({waitLock:()=>{},releaseLock:()=>{}})},
  GmailApp:{sendEmail:(...args)=>sent.push(args)},
  ContentService:{MimeType:{JSON:"application/json"},createTextOutput:s=>({text:s,setMimeType(){return this;}})}
};
vm.createContext(context);vm.runInContext(source,context);
const pdf=Buffer.from("%PDF-1.7 test").toString("base64");
const payload={fullName:"Test Candidate",email:"candidate@example.org",phone:"+91 9876543210",location:"Hyderabad, India",position:"Remote Freelance Business Development / Lead Generation Associate",experience:"Two years in lead generation",portfolio:"",availability:"Immediate",message:"I would like to apply.",consent:true,honeypot:"",cvName:"resume.pdf",cvMime:"application/pdf",cvBase64:pdf};
function post(p){return JSON.parse(context.doPost({postData:{contents:JSON.stringify(p)}}).text);}
assert.equal(post(payload).ok,true);
assert.equal(sent.length,2);
assert.equal(sent[0][0],"careers.sayanjali@gmail.com");
assert.equal(sent[0][3].attachments[0].name,"resume.pdf");
assert.equal(sent[0][3].replyTo,"candidate@example.org");
assert.equal(post(payload).ok,false,"duplicate submission should be blocked");
const invalidEmail={...payload,email:"not-an-email",cvName:"new.pdf"};
assert.equal(post(invalidEmail).ok,false);
const wrongType={...payload,email:"other@example.org",cvName:"resume.exe"};
assert.equal(post(wrongType).ok,false);
const wrongSignature={...payload,email:"third@example.org",cvBase64:Buffer.from("not a pdf").toString("base64")};
assert.equal(post(wrongSignature).ok,false);
const honeypot={...payload,honeypot:"bot",email:"bot@example.org"};
assert.equal(post(honeypot).ok,false);
const oversized={...payload,email:"large@example.org",cvBase64:Buffer.alloc(5*1024*1024+1,65).toString("base64")};
assert.equal(post(oversized).ok,false);
const missing={...payload,email:"missing@example.org",fullName:""};
assert.equal(post(missing).ok,false);

function makeFormContext(appsScriptUrl,fetchImpl,messages={}){
 const handlers={};let selectedIndex=0;const options=[{value:"GENERAL",textContent:"General application"},{value:"SYJ-BD-001",textContent:"Remote Freelance Business Development / Lead Generation Associate"}];
 const position={options};Object.defineProperty(position,"value",{get:()=>options[selectedIndex].value,set:v=>{selectedIndex=options.findIndex(o=>o.value===v);}});Object.defineProperty(position,"selectedIndex",{get:()=>selectedIndex});
 const status={textContent:"",dataset:{},hidden:true},submit={disabled:false,textContent:"Submit application"},file={name:"resume.pdf",type:"application/pdf",size:1024};
 const fileInput={files:[file],value:"",addEventListener:()=>{}},fileHelp={textContent:""};
 const fields={fullName:{value:"Test Candidate"},email:{value:"candidate@example.org"},phone:{value:"+91 9876543210"},location:{value:"Hyderabad, India"},experience:{value:"Two years in lead generation"},portfolio:{value:""},availability:{value:"Immediate"},message:{value:"Please consider my application."},consent:{checked:true},website:{value:""}};
 const form={elements:fields,reportValidity:()=>true,reset:()=>{},addEventListener:(name,fn)=>{handlers[name]=fn;},querySelector:q=>({"[data-application-status]":status,"[type=submit]":submit,"#cv-file":fileInput,"#cv-help":fileHelp,"#position":position}[q]||null)};
 const window={SAYANJALI_CAREERS_CONFIG:{appsScriptUrl},SAYANJALI_CAREERS_MESSAGES:messages,location:{search:"?position=SYJ-BD-001"}};
 const document={querySelector:()=>form};
 const requests=[];
 const context={window,document,URLSearchParams,FileReader:function(){this.readAsDataURL=()=>{this.result="data:application/pdf;base64,JVBERi0xLjQ=";this.onload();};},fetch:async(url,options)=>{requests.push({url,options});if(fetchImpl)return fetchImpl(url,options);return {json:async()=>({ok:true,acknowledgementSent:true})};}};
 vm.createContext(context);vm.runInContext(client,context);
 return {handlers,position,status,submit,requests,fileInput};
}

const liveForm=makeFormContext("https://script.google.com/macros/s/TEST_DEPLOYMENT/exec");
assert.equal(liveForm.position.value,"SYJ-BD-001","job apply link should preselect its position");
await liveForm.handlers.submit({preventDefault(){}});
assert.equal(liveForm.requests.length,1);
assert.equal(liveForm.requests[0].options.headers["Content-Type"],"text/plain;charset=UTF-8");
assert.equal(liveForm.requests[0].options.redirect,"follow");
assert.equal(JSON.parse(liveForm.requests[0].options.body).position,"Remote Freelance Business Development / Lead Generation Associate");
assert.equal(liveForm.status.dataset.state,"success");
assert.equal(liveForm.submit.disabled,false);

const fallbackForm=makeFormContext("");
await fallbackForm.handlers.submit({preventDefault(){}});
assert.equal(fallbackForm.requests.length,0);
assert.match(fallbackForm.status.textContent,/careers\.sayanjali@gmail\.com/);
assert.match(fallbackForm.status.textContent,/not configured/i,"offline endpoint must not claim applications are being sent");
assert.equal(fallbackForm.status.dataset.state,"error");

const uncertainForm=makeFormContext("https://script.google.com/macros/s/TEST_DEPLOYMENT/exec",async()=>{throw new TypeError("Failed to fetch");});
await uncertainForm.handlers.submit({preventDefault(){}});
assert.match(uncertainForm.status.textContent,/check your inbox and spam folder/i);
assert.match(uncertainForm.status.textContent,/acknowledgement/i);
assert.match(uncertainForm.status.textContent,/careers\.sayanjali@gmail\.com/);
assert.match(uncertainForm.status.textContent,/ten minutes/i);
assert.equal(uncertainForm.submit.disabled,true,"ambiguous delivery must block immediate retry");

const duplicateForm=makeFormContext("https://script.google.com/macros/s/TEST_DEPLOYMENT/exec",async()=>({json:async()=>({ok:false,error:"A recent application from this email address was already received. Please wait before trying again."})}));
await duplicateForm.handlers.submit({preventDefault(){}});
assert.doesNotMatch(duplicateForm.status.textContent,/check your inbox|acknowledgement/i,"definite server rejection must not use ambiguous-delivery guidance");
assert.equal(duplicateForm.submit.disabled,false,"definite server rejection is not an ambiguous network failure");

// Test the real configured production config and generated Careers page.
const site=readJson("data/site.json");
const jobs=readJson("data/jobs.json");
const configuredConfig=readJson("data/careers-config.json");
const brandManifest=readJson("assets/brand/brand-image-manifest.json");
assert.match(configuredConfig.appsScriptUrl,/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/,"production config must contain a valid Apps Script /exec URL");
const generated=fs.readFileSync(new URL("../careers/index.html",import.meta.url),"utf8");
assert.match(generated,/Complete the form below and attach your CV \(PDF, DOC or DOCX, up to 5 MB\)\./,"configured Careers page must use the approved form introduction");
assert.doesNotMatch(generated,/Online applications are not yet available/i,"configured Careers page must not show the offline notice");
assert.doesNotMatch(generated,/Application status/i,"public Application status section must be removed");
assert.doesNotMatch(generated,/founder-card|#founder-image/i,"Careers page must not contain founder content or schema");
assert.match(generated,/id="career-application"/,"configured Careers page must contain the application form");
assert.match(generated,/careers\.sayanjali@gmail\.com/,"configured Careers page must retain the visible recruitment email fallback");
assert.match(generated,/window\.SAYANJALI_CAREERS_CONFIG=\{"appsScriptUrl":"https:\/\/script\.google\.com\/macros\/s\//,"generated page must pass the configured endpoint to the client form");
const generatedSchemaStart=generated.indexOf('<script type="application/ld+json">'),generatedSchemaEnd=generated.indexOf("</script>",generatedSchemaStart);
const generatedGraph=JSON.parse(generated.slice(generatedSchemaStart+'<script type="application/ld+json">'.length,generatedSchemaEnd))["@graph"];
assert.equal(generatedGraph.some(x=>x["@type"]==="Person"||x["@type"]==="ImageObject"),false,"Careers schema must not include Person or ImageObject nodes");
const careersOrganization=generatedGraph.find(x=>x["@type"]==="Organization");
assert.ok((Array.isArray(careersOrganization.founder)?careersOrganization.founder:[careersOrganization.founder]).some(person=>person?.["@id"]===site.siteUrl+"#person-syed-ali-hasan-moosavi"),"Careers Organization must retain the shared founder reference without embedding a Person node");

// Build an unconfigured Careers page in an isolated temporary directory.
// The checked-in production config is read-only and is never changed by this test.
const tempDir=fs.mkdtempSync(path.join(os.tmpdir(),"sayanjali-careers-offline-"));
try {
 const offlinePages=buildCareersPages({
  site,
  jobs,
  careersConfig:{...configuredConfig,appsScriptUrl:""},
  brandManifest
 });
 const offlineHtml=offlinePages["/careers/"];
 assert.ok(offlineHtml,"offline Careers page should be generated");
 assert.match(offlineHtml,/Complete the form below and attach your CV \(PDF, DOC or DOCX, up to 5 MB\)\./,"unconfigured Careers page must use the approved form introduction");
 assert.match(offlineHtml,/Online applications are not yet available/i);
 assert.doesNotMatch(offlineHtml,/Application status/i);
 assert.doesNotMatch(offlineHtml,/founder-card|#founder-image/i);
 assert.match(offlineHtml,/careers\.sayanjali@gmail\.com/,"offline page must retain the recruitment email fallback");
 assert.match(offlineHtml,/<form[^>]*id="career-application"[^>]*hidden/i,"offline form must remain hidden until its client guard initializes");
 assert.match(offlineHtml,/window\.SAYANJALI_CAREERS_CONFIG=\{"appsScriptUrl":""\}/,"offline page must not contain a configured endpoint");
 assert.doesNotMatch(offlineHtml,/Online application submission is configured/i);
 const offlineMarker='<script type="application/ld+json">',offlineSchemaStart=offlineHtml.indexOf(offlineMarker),offlineSchemaEnd=offlineHtml.indexOf("</script>",offlineSchemaStart);
 const offlineGraph=JSON.parse(offlineHtml.slice(offlineSchemaStart+offlineMarker.length,offlineSchemaEnd))["@graph"];
 assert.equal(offlineGraph.some(x=>x["@type"]==="Person"||x["@type"]==="ImageObject"),false,"unconfigured Careers schema must not include founder nodes");
 const offlineOrganization=offlineGraph.find(x=>x["@type"]==="Organization");
 assert.ok((Array.isArray(offlineOrganization.founder)?offlineOrganization.founder:[offlineOrganization.founder]).some(person=>person?.["@id"]===site.siteUrl+"#person-syed-ali-hasan-moosavi"),"unconfigured Careers Organization must retain the shared founder reference");
 fs.mkdirSync(path.join(tempDir,"careers"),{recursive:true});
 fs.writeFileSync(path.join(tempDir,"careers","index.html"),offlineHtml);
 assert.ok(fs.existsSync(path.join(tempDir,"careers","index.html")),"offline build output should exist only in the temporary directory");
} finally {
 fs.rmSync(tempDir,{recursive:true,force:true});
}

const jobData=jobs[0];
const jobHtml=fs.readFileSync(new URL("../careers/"+jobData.slug+"/index.html",import.meta.url),"utf8");
const marker='<script type="application/ld+json">',schemaStart=jobHtml.indexOf(marker),schemaEnd=jobHtml.indexOf("</script>",schemaStart);
const graph=JSON.parse(jobHtml.slice(schemaStart+marker.length,schemaEnd))["@graph"];
const posting=graph.find(x=>x["@type"]==="JobPosting");
assert.equal(posting.datePosted,jobData.datePosted);
assert.equal(posting.validThrough,jobData.validThrough);
assert.match(jobHtml,/7 December 2026/);
assert.match(jobHtml,/7 March 2027/);
const sitemap=fs.readFileSync(new URL("../sitemap.xml",import.meta.url),"utf8");
const jobUrl="https://shalimoosavi.github.io/SAYANJALI_NEXUS/careers/"+jobData.slug+"/";
assert.ok(sitemap.includes("<loc>"+jobUrl+"</loc><lastmod>"+jobData.datePosted+"</lastmod>"),"job sitemap lastmod must match its initial publication date");


// Exercise the actual pt-BR output of both Careers routes and the same client
// script used by the generated pages. Every fetch below is mocked; no live
// Apps Script endpoint is contacted.
const ptLocale=loadLocale(root,"pt-BR");
const ptTranslate=(key,values)=>translate(ptLocale,key,values);
const ptPages=buildCareersPages({site,jobs,careersConfig:configuredConfig,brandManifest});
const ptCareers=localizeCareersHtml({html:ptPages["/careers/"],route:"/careers/",site,jobs,careersConfig:configuredConfig,translate:ptTranslate});
const ptJobRoute="/careers/"+jobs[0].slug+"/";
const ptJob=localizeCareersHtml({html:ptPages[ptJobRoute],route:ptJobRoute,site,jobs,careersConfig:configuredConfig,translate:ptTranslate});
function messagesFrom(html){
 const prefix="window.SAYANJALI_CAREERS_MESSAGES=";const start=html.indexOf(prefix);const end=html.indexOf(";</script>",start);const raw=start>=0&&end>start?html.slice(start+prefix.length,end):"";
 assert.ok(raw,"localized Careers page must inject Portuguese client messages");
 return JSON.parse(raw);
}
for(const [label,html] of [["Careers",ptCareers],["job",ptJob]]){
 assert.match(html,/<html lang="pt-BR">/,label+" page must be Portuguese");
 assert.ok(html.includes(ptTranslate("footer.engineering")),"Engineering footer link must be translated");
 assert.ok(html.includes(ptTranslate("footer.roadmap")),"Roadmap footer link must be translated");
 assert.doesNotMatch(html,/>Engineering<|>Roadmap</,label+" footer must not retain translated labels in English");
 if(label==="Careers")assert.ok(html.includes("window.SAYANJALI_CAREERS_MESSAGES="),"Careers page must load Portuguese form messages");
}
assert.ok(ptJob.includes(site.siteUrl+"pt-br/careers/?position=SYJ-BD-001#application"),"Portuguese job page apply CTA must open the Portuguese Careers form with its position preselected");
const ptMessages=messagesFrom(ptCareers);
assert.equal(ptMessages.fileRequired,"Anexe seu currículo.");
assert.equal(ptMessages.fileType,"O currículo deve estar em formato PDF, DOC ou DOCX.");
assert.equal(ptMessages.fileLarge,"O currículo deve ter no máximo 5 MB.");
const ptJobSchemaStart=ptJob.indexOf(marker),ptJobSchemaEnd=ptJob.indexOf("</script>",ptJobSchemaStart);
const ptJobGraph=JSON.parse(ptJob.slice(ptJobSchemaStart+marker.length,ptJobSchemaEnd))["@graph"];
const ptPosting=ptJobGraph.find(x=>x["@type"]==="JobPosting");
assert.equal(ptPosting.title,ptTranslate("localized.careers.jobTitle"),"JobPosting title must be Portuguese");
assert.equal(ptPosting.description,ptTranslate("localized.careers.jobDescription"),"JobPosting description must be Portuguese");
assert.equal(ptPosting.datePosted,jobs[0].datePosted,"JobPosting publication date must remain unchanged");
assert.equal(ptPosting.validThrough,jobs[0].validThrough,"JobPosting deadline must remain unchanged");
const ptValidationBrowser={window:{SAYANJALI_CAREERS_MESSAGES:ptMessages},document:{querySelector:()=>null},URLSearchParams};
vm.runInNewContext(client,ptValidationBrowser);
const ptValidate=ptValidationBrowser.window.SAYANJALI_CAREERS.validateResume;
assert.equal(ptValidate(null).message,ptMessages.fileRequired);
assert.equal(ptValidate({name:"resume.exe",type:"application/pdf",size:100}).message,ptMessages.fileType);
assert.equal(ptValidate({name:"resume.pdf",type:"application/pdf",size:5*1024*1024+1}).message,ptMessages.fileLarge);
assert.equal(ptValidate({name:"resume.pdf",type:"application/pdf",size:0}).message,ptMessages.fileEmpty);
const ptInvalid=makeFormContext("",undefined,ptMessages);
ptInvalid.fileInput.files=[];
await ptInvalid.handlers.submit({preventDefault(){}});
assert.equal(ptInvalid.status.textContent,ptMessages.fileRequired);
assert.equal(ptInvalid.requests.length,0,"Portuguese validation must not submit a request");
const ptOffline=makeFormContext("",undefined,ptMessages);
await ptOffline.handlers.submit({preventDefault(){}});
assert.match(ptOffline.status.textContent,/As candidaturas online ainda não estão configuradas/);
assert.ok(ptOffline.status.textContent.includes("careers.sayanjali@gmail.com"));
assert.equal(ptOffline.status.dataset.state,"error");
assert.equal(ptOffline.requests.length,0,"offline Portuguese form must not call any endpoint");
const ptSuccess=makeFormContext("https://script.google.com/macros/s/TEST_DEPLOYMENT/exec",async()=>({json:async()=>({ok:true,acknowledgementSent:true})}),ptMessages);
await ptSuccess.handlers.submit({preventDefault(){}});
assert.equal(ptSuccess.status.textContent,ptMessages.success);
assert.equal(ptSuccess.status.dataset.state,"success");
assert.equal(ptSuccess.requests.length,1,"only the mocked fetch may receive the Portuguese form submission");
const ptFailure=makeFormContext("https://script.google.com/macros/s/TEST_DEPLOYMENT/exec",async()=>{throw new TypeError("Failed to fetch");},ptMessages);
await ptFailure.handlers.submit({preventDefault(){}});
assert.match(ptFailure.status.textContent,/Não foi possível confirmar o recebimento/);
assert.equal(ptFailure.status.dataset.state,"error");
assert.equal(ptFailure.submit.disabled,true);
assert.equal(ptFailure.requests.length,1,"network failure must be produced by the single mocked fetch; no live endpoint is contacted");

console.log("Careers tests: client CV validation PASS; Apps Script email/attachment/acknowledgement simulation PASS; invalid/oversized/honeypot/duplicate cases PASS; configured production page PASS; isolated unconfigured page PASS; offline form guard and email fallback PASS; ambiguous network/CORS acknowledgement guidance and disabled retry PASS; duplicate response handling PASS; JobPosting dates and sitemap lastmod PASS; generated pt-BR Careers and job pages, Portuguese CV validation, offline/error/success messages and localized JobPosting schema PASS; all client requests mocked.");
