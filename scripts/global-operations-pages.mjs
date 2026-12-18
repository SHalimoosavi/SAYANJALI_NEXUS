export function buildGlobalOperationsPages(ctx){
 const {site,SITE_URL,abs,globalOps,seo,hero,section,factsSection,card,a,shell,faqSchema}=ctx;
 const out={};
 const provider={"@type":"ProfessionalService","@id":SITE_URL+"#global-operations-service-provider","name":"SAYANJALI NEXUS GLOBAL OPERATIONS","description":"Scoped business-process and back-office support from Hyderabad, Telangana, India.","url":abs("/global-operations/"),"email":"shalimoosavi@gmail.com","address":{"@type":"PostalAddress","addressLocality":"Hyderabad","addressRegion":"Telangana","addressCountry":"IN"},"parentOrganization":{"@id":SITE_URL+"#organization"}};
 const paragraphs=list=>list.map(x=>"<p>"+escapeHtml(x)+"</p>").join("");
 const escapeHtml=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const faqMarkup=list=>list.map(x=>"<details><summary>"+escapeHtml(x[0])+"</summary><p>"+escapeHtml(x[1])+"</p></details>").join("");
 const faqObjects=list=>list.map(x=>({question:x[0],answer:x[1]}));
 const serviceSchema=(service,path)=>({"@type":"Service","@id":abs(path)+"#service","name":service.name,"serviceType":service.name,"description":service.summary+" "+service.lead,"url":abs(path),"provider":{"@id":SITE_URL+"#global-operations-service-provider"}});
 const words=html=>html.replace(/<[^>]*>/g," ").replace(/&[^;]+;/g," ").trim().split(/\s+/).filter(Boolean).length;
 const pillarPath="/global-operations/";
 let pillar=hero("International BPO & Managed Back-Office","SAYANJALI NEXUS GLOBAL OPERATIONS",seo.pillar.intro);
 pillar+=factsSection([["Operating base",escapeHtml(site.location)],["Initial team capacity","5–10 team members, allocated to contracted work"],["Engagement models","Dedicated monthly teams · Hourly support · Fixed-scope projects"],["Markets","International enquiries welcome; country requirements and coverage confirmed per engagement"]]);
 for(const pair of seo.pillar.sections)pillar+=section(pair[0],"<p>"+escapeHtml(pair[1])+"</p>");
 pillar+=section("Eight service lines",'<div class="grid">'+seo.services.map(x=>card(x.name,x.summary,"/global-operations/"+x.slug+"/")).join("")+"</div>",true);
 pillar+=section("Who we support",'<div class="grid">'+globalOps.clientSegments.map(x=>card(x.name,x.description,"mailto:shalimoosavi@gmail.com?subject=Outsourcing%20Partnership%20Enquiry")).join("")+"</div>");
 pillar+=section("Engagement models",'<div class="grid">'+globalOps.engagementModels.map(x=>card(x.name,x.description,"mailto:shalimoosavi@gmail.com?subject=Request%20for%20Outsourcing%20Proposal")).join("")+"</div>",true);
 pillar+=section("Delivery stages",'<ol class="list">'+globalOps.deliverySteps.map(x=>"<li><strong>"+escapeHtml(x.name)+"</strong> — "+escapeHtml(x.description)+"</li>").join("")+"</ol>");
 pillar+=section("Operational safeguards",'<ul class="list">'+globalOps.safeguards.map(x=>"<li>"+escapeHtml(x)+"</li>").join("")+"</ul>",true);
 pillar+=section("Frequently asked questions",faqMarkup(seo.pillar.faq),true);
 pillar+=section("Start a conversation",'<div class="ops-cta"><h3>Bring us one clearly defined workflow.</h3><p>Share your company, country, service requirement, approximate volume, systems, time zone and target start date. We will review the scope and confirm whether a practical proposal is appropriate.</p><p>'+a("Email the Global Operations team","mailto:shalimoosavi@gmail.com?subject=Global%20Operations%20Enquiry&body=Company%3A%0ACountry%3A%0AService%20needed%3A%0AApproximate%20monthly%20volume%3A%0ASystems%3A%0ATime%20zone%3A%0ATarget%20start%20date%3A","button")+"</p></div>");
 const pillarFaq=faqObjects(seo.pillar.faq);
 out[pillarPath]=shell(pillarPath,"","",pillar,[provider,{"@type":"Service","@id":abs(pillarPath)+"#service","name":"SAYANJALI NEXUS GLOBAL OPERATIONS","serviceType":"Business process outsourcing and managed back-office support","description":seo.pillar.intro,"url":abs(pillarPath),"provider":{"@id":SITE_URL+"#global-operations-service-provider"}},{"@type":"WebPage","@id":abs(pillarPath)+"#webpage","url":abs(pillarPath),"name":site.pageMeta[pillarPath].title,"description":site.pageMeta[pillarPath].description,"about":{"@id":SITE_URL+"#global-operations-service-provider"}},faqSchema(pillarFaq,pillarPath)]);
 if(words(out[pillarPath])<800)throw new Error("Global Operations pillar below 800 words: "+words(out[pillarPath]));
 for(const service of seo.services){
  const path="/global-operations/"+service.slug+"/";
  const related=seo.services.filter(x=>x.slug!==service.slug).slice(0,3);
  let body=hero("Outsourced service from Hyderabad, India",escapeHtml(service.name),service.summary);
  body+=factsSection([["Operating base",escapeHtml(site.location)],["Service model","Scoped to agreed tasks, hours and quality checks"],["Contract options","Dedicated monthly · Hourly · Fixed-scope project"],["Related division",a("SAYANJALI NEXUS GLOBAL OPERATIONS","/global-operations/")]]);
  body+=section("Service overview","<p>"+escapeHtml(service.lead)+"</p><p>"+escapeHtml(service.who)+"</p>");
  body+=section("What the service can include",'<ul class="list">'+service.scope.map(x=>"<li>"+escapeHtml(x)+"</li>").join("")+"</ul>",true);
  body+=section("How delivery is managed",paragraphs(service.workflow));
  body+=section("Quality checks and reporting",paragraphs(service.quality),true);
  body+=section("Security, privacy and client controls",paragraphs(service.security));
  body+=section("Engagement models and cost considerations",paragraphs(service.commercial),true);
  body+=section("Industries and workflow examples",paragraphs(service.industries));
  body+=section("Service boundaries",paragraphs(service.boundaries),true);
  body+=section("Frequently asked questions",faqMarkup(service.faq));
  body+=section("Related Global Operations services",'<div class="grid">'+related.map(x=>card(x.name,x.summary,"/global-operations/"+x.slug+"/")).join("")+"</div><p>"+a("View all Global Operations services","/global-operations/")+"</p>",true);
  body+=section("Discuss this service",'<div class="ops-cta"><h3>Define the work before assigning the work.</h3><p>Send a representative workflow, expected volume, required systems, target country, time-zone overlap and intended start date. We will review the requirements and identify the questions that must be resolved before a proposal.</p><p>'+a("Request a service discussion","mailto:shalimoosavi@gmail.com?subject="+encodeURIComponent(service.name+" outsourcing enquiry"),"button")+"</p></div>");
  const faq=faqObjects(service.faq);
  const extra=[provider,serviceSchema(service,path),{"@type":"WebPage","@id":abs(path)+"#webpage","url":abs(path),"name":site.pageMeta[path].title,"description":site.pageMeta[path].description,"about":{"@id":abs(path)+"#service"}},faqSchema(faq,path)];
  const page=shell(path,"","",body,extra);
  if(words(page)<800)throw new Error("Global Operations page below 800 words: "+path+" ("+words(page)+")");
  out[path]=page;
 }
 return out;
}
