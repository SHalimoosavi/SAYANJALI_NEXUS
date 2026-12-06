import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const client=fs.readFileSync(new URL("../assets/careers.js",import.meta.url),"utf8");
const browser={window:{},document:{querySelector:()=>null},URLSearchParams};
vm.runInNewContext(client,browser);
const validate=browser.window.SAYANJALI_CAREERS.validateResume;
assert.equal(validate({name:"resume.pdf",type:"application/pdf",size:1024}).ok,true);
assert.equal(validate({name:"resume.pdf",type:"",size:1024}).ok,true,"extension fallback should support browsers without a MIME type");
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
console.log("Careers tests: client file validation PASS; Apps Script payload simulation PASS; primary email + acknowledgement mock PASS; invalid/oversized/honeypot/duplicate cases PASS.");

function makeFormContext(appsScriptUrl){
 const handlers={};let selectedIndex=0;const options=[{value:"GENERAL",textContent:"General application"},{value:"SYJ-BD-001",textContent:"Remote Freelance Business Development / Lead Generation Associate"}];
 const position={options};Object.defineProperty(position,"value",{get:()=>options[selectedIndex].value,set:v=>{selectedIndex=options.findIndex(o=>o.value===v);}});Object.defineProperty(position,"selectedIndex",{get:()=>selectedIndex});
 const status={textContent:"",dataset:{},hidden:true},submit={disabled:false,textContent:"Submit application"},file={name:"resume.pdf",type:"application/pdf",size:1024};
 const fileInput={files:[file],value:"",addEventListener:()=>{}},fileHelp={textContent:""};
 const fields={fullName:{value:"Test Candidate"},email:{value:"candidate@example.org"},phone:{value:"+91 9876543210"},location:{value:"Hyderabad, India"},experience:{value:"Two years in lead generation"},portfolio:{value:""},availability:{value:"Immediate"},message:{value:"Please consider my application."},consent:{checked:true},website:{value:""}};
 const form={elements:fields,reportValidity:()=>true,reset:()=>{},addEventListener:(name,fn)=>{handlers[name]=fn;},querySelector:q=>({"[data-application-status]":status,"[type=submit]":submit,"#cv-file":fileInput,"#cv-help":fileHelp,"#position":position}[q]||null)};
 const window={SAYANJALI_CAREERS_CONFIG:{appsScriptUrl},location:{search:"?position=SYJ-BD-001"}};
 const document={querySelector:()=>form};
 const requests=[];
 const context={window,document,URLSearchParams,FileReader:function(){this.readAsDataURL=()=>{this.result="data:application/pdf;base64,JVBERi0xLjQ=";this.onload();};},fetch:async(url,options)=>{requests.push({url,options});return {json:async()=>({ok:true,acknowledgementSent:true})};}};
 vm.createContext(context);vm.runInContext(client,context);
 return {handlers,position,status,submit,requests};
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
