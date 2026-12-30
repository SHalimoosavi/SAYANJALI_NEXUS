export function createCareersI18n(translate) {
 const fill=(value,values={})=>Object.entries(values).reduce((text,[key,replacement])=>text.split("{"+key+"}").join(String(replacement??"")),String(value??""));
 const text=(key,fallback,values={})=>fill(translate?translate("localized.careers."+key,values):fallback,values);
 const global=(key,fallback,values={})=>fill(translate?translate(key,values):fallback,values);
 const messages=email=>translate?({
  fileRequired:text("message.fileRequired","Please attach your CV."),
  fileType:text("message.fileType","The CV must be a PDF, DOC or DOCX file."),
  fileLarge:text("message.fileLarge","The CV must be no larger than 5 MB."),
  fileEmpty:text("message.fileEmpty","The selected CV file is empty."),
  readError:text("message.readError","The CV could not be read. Please select the file again."),
  offline:text("message.offline","Online applications are not configured yet. Email your CV and application details to {email}.",{email}),
  sendingButton:text("message.sendingButton","Sending application…"),
  sendingStatus:text("message.sendingStatus","Sending your application securely…"),
  success:text("message.success","Thank you. Your application has been received by SAYANJALI NEXUS."),
  successNoAck:text("message.successNoAck","The automatic acknowledgement could not be sent; your application email was received."),
  uncertain:text("message.uncertain","We could not confirm receipt of your application. Check your inbox and spam folder before trying again. If you do not receive an acknowledgement, email your CV and application details to {email}. Do not submit again immediately; the server blocks recent duplicate applications for ten minutes.",{email}),
  uncertainButton:text("message.uncertainButton","Check your email before trying again"),
  submitButton:text("submit","Submit application"),
  fileHelp:text("cvHelp","PDF, DOC or DOCX · maximum 5 MB")
 }):null;
 return {text,global,messages};
}
