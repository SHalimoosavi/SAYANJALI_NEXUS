const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function localizeCareersHtml({html,route,site,jobs,careersConfig,translate}){
 const job=jobs[0],email=careersConfig.applicationEmail,base=site.siteUrl;
 const tr=(key,values={})=>translate(key,values);
 html=html.replaceAll("Careers at SAYANJALI NEXUS",tr("localized.careers.pageTitle"));
 const replace=(source,key,values={})=>{html=html.replaceAll(source,tr(key,values));};
 const pairs=[
 ["Products","localized.careers.navProducts"],["Ecosystem","localized.careers.navEcosystem"],["Blockchain","localized.careers.navBlockchain"],["Docs","localized.careers.navDocs"],["Open Source","localized.careers.navOpenSource"],["Careers","localized.careers.navCareers"],["About","localized.careers.navAbout"],["Contact","localized.careers.navContact"],
 ["Skip to content","localized.careers.skip"],["Toggle navigation","localized.careers.toggle"],["Primary navigation","localized.careers.primaryNav"],["Home","localized.careers.home"],
 ["Facts at a glance","localized.careers.facts"],["Company location","localized.careers.companyLocation"],["Open roles","localized.careers.openRoles"],["Recruitment email","localized.careers.recruitmentEmail"],["Work location clarification","localized.careers.workLocation"],["Company profiles","localized.careers.companyProfiles"],["SAYANJALI NEXUS on GitHub","localized.careers.github"],["Company website","localized.careers.website"],["Company portfolio","localized.careers.portfolio"],["Current opportunities","localized.careers.opportunities"],["View role details","localized.careers.viewRole"],["Apply for this role","localized.careers.applyRole"],["No roles are currently listed. General applications remain available.","localized.careers.noRoles"],
 ["Application form","localized.careers.applicationForm"],["Complete the form below and attach your CV (PDF, DOC or DOCX, up to 5 MB).","localized.careers.formIntro"],["Full name","localized.careers.fullName"],["Email address","localized.careers.email"],["Phone / WhatsApp","localized.careers.phone"],["City / Country","localized.careers.cityCountry"],["Position","localized.careers.position"],["General application","localized.careers.generalApplication"],["Relevant experience","localized.careers.experience"],["Portfolio / LinkedIn / GitHub link (optional)","localized.careers.portfolioOptional"],["Availability","localized.careers.availability"],["Short message","localized.careers.message"],["CV / Resume","localized.careers.cv"],["PDF, DOC or DOCX · maximum 5 MB","localized.careers.cvHelp"],["Leave this field empty","localized.careers.leaveEmpty"],["I consent to SAYANJALI NEXUS using my application details and CV for recruitment review and follow-up.","localized.careers.consent"],["Submit application","localized.careers.submit"],["Careers frequently asked questions","localized.careers.faqHeading"],
 ["Position ID","localized.careers.positionId"],["Work arrangement","localized.careers.workArrangement"],["Applicant location","localized.careers.applicantLocation"],["Engagement","localized.careers.engagement"],["Posted","localized.careers.posted"],["Apply by","localized.careers.applyBy"],["Responsibilities","localized.careers.responsibilities"],["Who can apply","localized.careers.whoCanApply"],["Compensation and engagement","localized.careers.compAndEngagement"],["All career opportunities","localized.careers.allOpportunities"]
 ];
 // Longest strings first: the short pairs below would otherwise break the job title apart.
 replace("The current opening is "+job.title+".","localized.careers.openingOne",{title:tr("localized.careers.jobTitle")});
 replace("Yes. "+job.title+" is remote and work from home.","localized.careers.faqA1Yes",{title:tr("localized.careers.jobTitle")});
 replace(job.metaTitle,"localized.careers.jobMetaTitle");
 replace(job.title,"localized.careers.jobTitle");
 for(const [source,key] of pairs)replace(source,key);
 replace("Online applications are not yet available.","localized.careers.onlineUnavailable");
 replace("Online applications are not yet available. Please email your CV and application details to "+email+".","localized.careers.offlineNotice",{email});
 replace("Privacy: application details and the attached CV are emailed to "+email+". They are used for recruitment review and follow-up. The website does not write applications to a spreadsheet, database or GitHub repository. A short-lived hashed email key is used only to limit repeat submissions.","localized.careers.privacy",{email});
 const emailLink='<a href="mailto:'+email+'">'+email+'</a>.';
 html=html.replace('JavaScript is required for online submission. Please email your CV and application details to '+emailLink,'É necessário JavaScript para enviar a candidatura online. Envie seu currículo e os dados da candidatura para '+emailLink);
 html=html.replace('If online submission is unavailable, email your CV and application details to '+emailLink,'Se o envio online não estiver disponível, envie seu currículo e os dados da candidatura para '+emailLink);
 const opening="SAYANJALI NEXUS PRIVATE LIMITED is a technology company based in Hyderabad, Telangana, India, building AI products, blockchain infrastructure and enterprise software. ";
 html=html.replaceAll("Building ecosystems that empower humanity through technology, sustainability, healthcare, agriculture, and innovation.",tr("localized.careers.footerStatement")).replaceAll("The future belongs to those who build ecosystems, not just companies.",tr("localized.careers.footerQuote")).replaceAll("All Rights Reserved.",tr("localized.careers.rights")).replaceAll("Engineering Roadmap",tr("localized.careers.engineeringRoadmap"));
 html=html.replaceAll(">Engineering<",">"+tr("footer.engineering")+"<").replaceAll(">Roadmap<",">"+tr("footer.roadmap")+"<");
 html=html.replaceAll("<dt>Company</dt>","<dt>Empresa</dt>").replaceAll(">Company</h3>"," >Empresa</h3>").replaceAll(">Company</a>",">Empresa</a>").replaceAll(">Resources<",">Recursos<").replaceAll(">Recruitment<",">Recrutamento<");
 replace(opening,"localized.careers.heroLead",{opening:""});
 replace("The current opening is "+job.title+".","localized.careers.openingOne",{title:tr("localized.careers.jobTitle")});
 replace("Apply using the online application form below and attach your CV.","localized.careers.summaryApply");
 replace("Yes. "+job.title+" is remote and work from home.","localized.careers.faqA1Yes",{title:tr("localized.careers.jobTitle")});
 replace(job.compensation,"localized.careers.jobCompensation");
 replace("Qualified candidates in "+job.applicantCountry+" may apply. "+job.qualifications,"localized.careers.faqA3Yes",{country:job.applicantCountry,qualifications:tr("localized.careers.jobQualifications")});
 replace("The system attempts to email an acknowledgement after the application is received. The team reviews applications and contacts candidates when there is a suitable next step.","localized.careers.faqA4Configured");
 replace("SAYANJALI NEXUS is based in Hyderabad, Telangana, India. Each vacancy states its work arrangement; the current opening is remote and work from home.","localized.careers.currentWorkLocation");
 replace("SAYANJALI NEXUS is based in Hyderabad, Telangana, India. This position is remote and work from home, not an office-based Hyderabad vacancy.","localized.careers.jobWorkLocation");
 replace("This is a freelance, commission-only engagement. It does not include a fixed monthly salary.","localized.careers.jobCommissionNote");
 html=html.replaceAll(">Compensation<",">Remuneração<");
 html=html.replaceAll("Careers / OPEN","Carreiras / ABERTA").replaceAll(" / OPEN"," / ABERTA");
 html=html.replaceAll(" / OPEN"," / ABERTA");
 html=html.replaceAll(">Open<",">Aberta<");
 replace(job.category,"localized.careers.jobCategory");
 replace(job.title,"localized.careers.jobTitle");
 replace(job.description,"localized.careers.jobDescription");
 for(let i=0;i<job.responsibilities.length;i++)replace(job.responsibilities[i],"localized.careers.jobResp"+i);
 replace(job.compensation,"localized.careers.jobCompensation");
 replace(job.qualifications,"localized.careers.jobQualifications");
 replace(job.workplace,"localized.careers.jobWorkplace");
 replace(job.metaTitle,"localized.careers.jobMetaTitle");
 replace(job.metaDescription,"localized.careers.jobMetaDescription");
 for(const [source,key] of [
 ["How do I apply?","localized.careers.faqQ0"],["Is this role remote?","localized.careers.faqQ1"],["How is pay structured?","localized.careers.faqQ2"],["Who can apply?","localized.careers.faqQ3"],["What happens after I apply?","localized.careers.faqQ4"],
 ["Choose an open position, complete the online application form, attach a PDF, DOC or DOCX CV of no more than 5 MB, and submit the form.","localized.careers.faqA0Configured"],
 ["Work arrangements are stated in each job listing.","localized.careers.faqA1No"],
 ["Compensation terms, where applicable, are stated in each job listing.","localized.careers.faqA2No"],
 ["Applicant requirements are stated in each job listing.","localized.careers.faqA3No"],
 ["The system attempts to email an acknowledgement after the application is received. The team reviews applications and contacts candidates when there is a suitable next step.","localized.careers.faqA4Configured"]
 ])replace(source,key);
 const enDate=new Date(site.verifiedDate+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
 const ptDate=new Date(site.verifiedDate+"T00:00:00Z").toLocaleDateString("pt-BR",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
 html=html.replaceAll("Last updated: "+enDate,"Última atualização: "+ptDate);
 const posted=new Date(job.datePosted+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
 const deadline=new Date(job.validThrough+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
 html=html.replaceAll(posted,new Date(job.datePosted+"T00:00:00Z").toLocaleDateString("pt-BR",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}));
 html=html.replaceAll(deadline,new Date(job.validThrough+"T00:00:00Z").toLocaleDateString("pt-BR",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}));
 html=html.replaceAll("logo on a white background","logotipo sobre fundo branco");
 html=html.replaceAll('<html lang="{{lang}}">','<html lang="pt-BR">').replaceAll('content="en_IN"','content="pt_BR"');
 const title=route==="/careers/"?tr("meta.generic.careers.title"):tr("meta.generic.careerJob.title");
 const description=route==="/careers/"?tr("meta.generic.careers.description"):tr("meta.generic.careerJob.description");
 html=html.replace(/<title>[\s\S]*?<\/title>/,'<title>'+esc(title)+'</title>');
 html=html.replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+esc(description)+'">');
 const canonical=base+"pt-br"+route;
 html=html.replace(/<link rel="canonical" href="[^"]*">/,'<link rel="canonical" href="'+esc(canonical)+'">');
 html=html.replace(/<link rel="alternate" hreflang="en-IN" href="[^"]*">/,'<link rel="alternate" hreflang="en-IN" href="'+esc(base+route)+'"><link rel="alternate" hreflang="pt-BR" href="'+esc(canonical)+'"><link rel="alternate" hreflang="x-default" href="'+esc(base+route)+'">');
 const prefixInternal=value=>{
  if(value===base)return base+"pt-br/";
  if(!value.startsWith(base))return value;
  const rest=value.slice(base.length);
  if(rest.startsWith("assets/")||["favicon.ico","apple-touch-icon.png","site.webmanifest"].some(x=>rest===x))return value;
  return base+"pt-br/"+rest;
 };
 html=html.replace(/href="([^"]+)"/g,(match,value)=>'href="'+esc(prefixInternal(value))+'"');
 const globalNav='<a href="'+esc(base+'pt-br/global-operations/')+'">'+esc(translate("nav.globalOperations"))+'</a>';
 const founderNav='<a href="'+esc(base+'pt-br/founder-team/')+'">'+esc(translate("nav.founderTeam"))+'</a>';
 html=html.replace(/(<a href="[^"]*pt-br\/about\/">)/,globalNav+founderNav+"$1");
 const marker='<script type="application/ld+json">',start=html.indexOf(marker),end=html.indexOf("</script>",start);
 if(start>=0&&end>start){
  const graph=JSON.parse(html.slice(start+marker.length,end));
  const rewrite=value=>Array.isArray(value)?value.map(rewrite):value&&typeof value==="object"?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,rewrite(v)])):typeof value==="string"?prefixInternal(value):value;
  const localizedGraph=rewrite(graph);
  for(const node of localizedGraph["@graph"]||[]){
   if(node["@type"]==="JobPosting"){
    node.title=tr("localized.careers.jobTitle");
    node.description=tr("localized.careers.jobDescription");
    node.datePosted=job.datePosted;
    node.validThrough=job.validThrough;
    node.employmentType=job.employmentType;
    node.qualifications=tr("localized.careers.jobQualifications");
    node.responsibilities=job.responsibilities.map((_,index)=>tr("localized.careers.jobResp"+index));
   }
   if(node["@type"]==="WebPage"&&route!=="/careers/"){
    node.name=tr("meta.generic.careerJob.title");
    node.description=tr("meta.generic.careerJob.description");
   }
   if(node["@type"]==="BreadcrumbList")for(const item of node.itemListElement||[])if(item.position===3)item.name=tr("localized.careers.jobTitle");
  }
  html=html.slice(0,start+marker.length)+JSON.stringify(localizedGraph)+html.slice(end);
 }
 html=html.replace(/<link rel="canonical" href="[^"]*">/,'<link rel="canonical" href="'+esc(canonical)+'">');
 html=html.replace(/<link rel="alternate" hreflang="en-IN" href="[^"]*">/,'<link rel="alternate" hreflang="en-IN" href="'+esc(base+route)+'"><link rel="alternate" hreflang="pt-BR" href="'+esc(canonical)+'"><link rel="alternate" hreflang="x-default" href="'+esc(base+route)+'">');
 const messages={
  fileRequired:"Anexe seu currículo.",
  fileType:"O currículo deve estar em formato PDF, DOC ou DOCX.",
  fileLarge:"O currículo deve ter no máximo 5 MB.",
  fileEmpty:"O arquivo de currículo selecionado está vazio.",
  readError:"Não foi possível ler o currículo. Selecione o arquivo novamente.",
  offline:"As candidaturas online ainda não estão configuradas. Envie seu currículo e os dados da candidatura para {email}.",
  sendingButton:"Enviando candidatura…",
  sendingStatus:"Enviando sua candidatura com segurança…",
  success:"Obrigado. Sua candidatura foi recebida pela SAYANJALI NEXUS.",
  successNoAck:"A confirmação automática não pôde ser enviada; recebemos seu e-mail de candidatura.",
  uncertain:"Não foi possível confirmar o recebimento da candidatura. Verifique sua caixa de entrada e a pasta de spam antes de tentar novamente. Se não receber uma confirmação, envie seu currículo e os dados da candidatura para {email}. Não envie novamente imediatamente; o servidor bloqueia candidaturas duplicadas recentes por dez minutos.",
  uncertainButton:"Verifique o e-mail antes de tentar novamente",
  submitButton:"Enviar candidatura",
  fileHelp:"PDF, DOC ou DOCX · máximo de 5 MB"
 };
 const messageScript='<script>window.SAYANJALI_CAREERS_MESSAGES='+JSON.stringify(messages)+';</script>';
 html=html.replace(/(<script>window\.SAYANJALI_CAREERS_CONFIG=[\s\S]*?<\/script>)/, "$1"+messageScript);
 return html;
}
