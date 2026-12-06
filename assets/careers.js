(()=>{"use strict";
const MAX_BYTES=5*1024*1024;
const ALLOWED={
  "application/pdf":[".pdf"],
  "application/msword":[".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":[".docx"]
};
function validateResume(file){
  if(!file)return {ok:false,message:"Please attach your CV."};
  const name=String(file.name||"").toLowerCase();
  const ext=name.slice(name.lastIndexOf("."));
  const inferred={".pdf":"application/pdf",".doc":"application/msword",".docx":"application/vnd.openxmlformats-officedocument.wordprocessingml.document"}[ext]||"";
  const supplied=String(file.type||"").toLowerCase();
  const mime=(!supplied||supplied==="application/octet-stream")?inferred:supplied;
  if(!ALLOWED[mime]||!ALLOWED[mime].includes(ext))return {ok:false,message:"CV must be a PDF, DOC or DOCX file."};
  if(file.size>MAX_BYTES)return {ok:false,message:"CV must be no larger than 5 MB."};
  if(file.size===0)return {ok:false,message:"The selected CV file is empty."};
  return {ok:true,message:""};
}
window.SAYANJALI_CAREERS={validateResume:validateResume,maxBytes:MAX_BYTES};
const form=document.querySelector("#career-application");
if(!form)return;
form.hidden=false;
const status=form.querySelector("[data-application-status]");
const submit=form.querySelector("[type=submit]");
const fileInput=form.querySelector("#cv-file");
const fileHelp=form.querySelector("#cv-help");
const config=window.SAYANJALI_CAREERS_CONFIG||{};
const email="careers.sayanjali@gmail.com";
const params=new URLSearchParams(window.location.search);
const selected=params.get("position");
const position=form.querySelector("#position");
if(selected&&position&&Array.from(position.options).some(o=>o.value===selected))position.value=selected;
function show(message,type){status.textContent=message;status.dataset.state=type;status.hidden=false;}
function base64(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>{const result=String(reader.result||"");resolve(result.slice(result.indexOf(",")+1));};reader.onerror=()=>reject(new Error("The CV could not be read. Please choose it again."));reader.readAsDataURL(file);});}
fileInput.addEventListener("change",()=>{const result=validateResume(fileInput.files[0]);fileHelp.textContent=result.ok?fileInput.files[0].name:result.message;if(!result.ok)fileInput.value="";});
form.addEventListener("submit",async event=>{
 event.preventDefault();
 if(!form.reportValidity())return;
 const file=fileInput.files[0],fileCheck=validateResume(file);
 if(!fileCheck.ok){show(fileCheck.message,"error");return;}
 if(!config.appsScriptUrl||!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(config.appsScriptUrl)){
  show("Online applications are not configured yet. Please email your CV and application details to "+email+".","error");return;
 }
 let receiptUncertain=false;
 submit.disabled=true;submit.textContent="Sending application…";show("Sending your application securely…","loading");
 try{
  const payload={fullName:form.elements.fullName.value.trim(),email:form.elements.email.value.trim(),phone:form.elements.phone.value.trim(),location:form.elements.location.value.trim(),position:position.options[position.selectedIndex].textContent.trim(),experience:form.elements.experience.value.trim(),portfolio:form.elements.portfolio.value.trim(),availability:form.elements.availability.value.trim(),message:form.elements.message.value.trim(),consent:form.elements.consent.checked,honeypot:form.elements.website.value,cvName:file.name,cvMime:(!file.type||file.type==="application/octet-stream")?({"pdf":"application/pdf","doc":"application/msword","docx":"application/vnd.openxmlformats-officedocument.wordprocessingml.document"}[file.name.toLowerCase().split(".").pop()]||""):file.type,cvBase64:await base64(file)};
  const response=await fetch(config.appsScriptUrl,{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify(payload),redirect:"follow"});
  const result=await response.json().catch(()=>null);
  if(result&&result.ok===false){if(/recent application.*already received/i.test(String(result.error||""))){receiptUncertain=true;show("A recent application from this email address may already have been received. Please check your inbox and spam folder for the acknowledgement before taking further action. If you cannot find it, contact "+email+" and explain that you may have submitted already.","error");return;}show(String(result.error||"The server could not accept this application. Please check the details and contact "+email+" if the problem continues."),"error");return;}
  if(!result||result.ok!==true)throw new Error("The endpoint did not return a readable receipt confirmation.");
  form.reset();fileHelp.textContent="PDF, DOC or DOCX · maximum 5 MB";
  show("Thank you. Your application has been received by SAYANJALI NEXUS."+(result.acknowledgementSent===false?" The automatic acknowledgement could not be sent; your application email was received.":""),"success");
 }catch(error){
  receiptUncertain=true;
  show("We could not confirm whether the application was received. A browser network or CORS error can occur even after the server has sent the email. Please check your inbox and spam folder for an acknowledgement before attempting another submission. If no acknowledgement arrives, email your CV and application details to "+email+". Please do not immediately resubmit; the server also blocks recent duplicate submissions for ten minutes.","error");
 }finally{if(!receiptUncertain){submit.disabled=false;submit.textContent="Submit application";}else{submit.disabled=true;submit.textContent="Check email before retrying";}}
});
})();