import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const read=n=>JSON.parse(fs.readFileSync(path.join(root,n),"utf8"));
const site=read("data/site.json"),contactData=read("data/contact.json"),products=read("data/products.json"),verticals=read("data/verticals.json"),repoData=read("data/repos.json"),jobs=read("data/jobs.json"),brandManifest=read("assets/brand/brand-image-manifest.json"),founderManifest=read("assets/img/founder-image-manifest.json");
const routes=[...Object.keys(site.pageMeta),"/founder-team/",...products.map(p=>"/products/"+p.slug+"/"),...jobs.map(j=>"/careers/"+j.slug+"/")];
const abs=p=>site.siteUrl+p.replace(/^\//,"");
const brandItem=key=>brandManifest.images.find(x=>x.key===key);
const brandOgUrl=abs(brandItem("open-graph").filename);
const aboutOgUrl=abs(founderManifest.images.find(x=>x.key==="og-1200x630-jpeg").filename);
let canonicalOrganization=null;
const esc=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const fileFor=p=>path.join(root,p==="/"?"index.html":p.slice(1)+"index.html");
const errors=[],external=new Set(),inbound=new Map(routes.map(p=>[p,0])),titles=new Set(),descriptions=new Set();
const banned=["TODO","lorem","REPO-NAME","example.com","Termux","mobile-first","L1 Blockchain Live","Platform Ready","production reliability","99.9%"];
const contrast=(a,b)=>{const lum=h=>{const v=h.replace("#","");const c=[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2];};const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const pairs=[["#b9c4d3","#03172f"],["#526175","#f5f7fb"],["#e8b84b","#041e3f"],["#F7F8FA","#041e3f"],["#b9c4d3","#041e3f"],["#e8b84b","#041e3f"],["#ffe3a0","#08264a"],["#dce5f1","#03172f"],["#162235","#f5f7fb"],["#526175","#f5f7fb"],["#7a5200","#f5f7fb"],["#142033","#D4A12A"],["#203047","#e8eef6"]];
for(const [fg,bg] of pairs)if(contrast(fg,bg)<4.5)errors.push("Contrast below 4.5:1 for "+fg+" on "+bg);
for(const route of routes){
 const file=fileFor(route);if(!fs.existsSync(file)){errors.push("Missing page "+route);continue;}
  const html=fs.readFileSync(file,"utf8");
  const decode=x=>String(x).replaceAll("&amp;","&").replaceAll("&quot;",String.fromCharCode(34)).replaceAll("&#39;",String.fromCharCode(39)).replaceAll("&lt;","<").replaceAll("&gt;",">");
  const title=decode((html.match(/<title>([\s\S]*?)<\/title>/i)||[])[1]||"");
  const desc=decode((html.match(/<meta name="description" content="([^"]*)"/i)||[])[1]||"");
 if(title.length>60)errors.push(route+" title length "+title.length);if(titles.has(title))errors.push(route+" duplicate title: "+title);titles.add(title);
 if(desc.length<140||desc.length>160)errors.push(route+" description length "+desc.length);if(route.startsWith("/careers/")&&desc.length>155)errors.push(route+" Careers description exceeds 155 characters");if(descriptions.has(desc))errors.push(route+" duplicate description");descriptions.add(desc);
 if((html.match(/<h1\b/gi)||[]).length!==1)errors.push(route+" must have exactly one H1");
 if(!html.includes('<link rel="canonical" href="'+abs(route)+'">'))errors.push(route+" canonical mismatch");
 if(!html.includes('name="robots" content="index, follow, max-snippet:-1, max-image-preview:large"'))errors.push(route+" robots meta missing");
 for(const tag of ['property="og:type"','property="og:site_name"','property="og:title"','property="og:description"','property="og:url"','property="og:image"','property="og:image:width"','property="og:image:height"','property="og:image:alt"','property="og:locale"','name="twitter:card"','name="twitter:title"','name="twitter:description"','name="twitter:image"','name="twitter:image:alt"'])if(!html.includes(tag))errors.push(route+" missing "+tag);
 const globalOgName=route.startsWith("/global-operations/")?(route==="/global-operations/"?"og-pillar.jpg":"og-"+route.split("/")[2]+".jpg"):null;
 const hyderRoute="/founder-team/hyder-ali-khan/";
 const hyderOg=abs(read("assets/img/team-image-manifest.json").images.find(x=>x.personId==="hyder-ali-khan"&&x.size===960&&x.format==="jpeg").filename);
 const expectedOg=route===hyderRoute?hyderOg:globalOgName?abs("/assets/global-operations/"+globalOgName):(route==="/founder-team/"?aboutOgUrl:brandOgUrl);
 const ogValue=(html.match(/<meta property="og:image" content="([^"]+)"/)||[])[1];
 const twitterValue=(html.match(/<meta name="twitter:image" content="([^"]+)"/)||[])[1];
 if(ogValue!==expectedOg)errors.push(route+" og:image does not use the approved brand/default image");
 if(twitterValue!==expectedOg)errors.push(route+" twitter:image does not use the approved brand/default image");
 if(!html.includes('<link rel="apple-touch-icon" href="'+abs("/apple-touch-icon.png")+'" sizes="180x180">'))errors.push(route+" Apple touch icon link mismatch");
 if(!html.includes('<link rel="manifest" href="'+abs("/site.webmanifest")+'">'))errors.push(route+" web manifest link mismatch");
 if(!html.includes('<link rel="icon" href="'+abs("/favicon.ico")+'" sizes="16x16 32x32 48x48" type="image/x-icon">'))errors.push(route+" favicon.ico link mismatch");
 if(brandManifest.svg?.included&&!html.includes('<link rel="icon" href="'+abs("/favicon.svg")+'" type="image/svg+xml">'))errors.push(route+" optimized SVG favicon link missing");
 if(!brandManifest.svg?.included&&html.includes("favicon.svg"))errors.push(route+" links an unpublished SVG favicon");
 if(!html.includes('lang="en-IN"'))errors.push(route+" language mismatch");for(const m of html.matchAll(/hreflang="pt-BR" href="([^"]+)"/g))if(!fs.existsSync(path.join(root,m[1].slice(site.siteUrl.length),"index.html")))errors.push(route+" hreflang points to a missing pt-BR page");
 if(route!=="/contact/"&&route!=="/founder-team/"&&route!=="/founder-team/hyder-ali-khan/"&&!html.includes("Facts at a glance"))errors.push(route+" facts block missing");
 if(!html.includes("Last updated: 27 December 2026"))errors.push(route+" visible update date missing");
 if(!html.includes("application/ld+json"))errors.push(route+" JSON-LD missing");
 if(route.startsWith("/global-operations/")){
  const imageTags=[...html.matchAll(/<img\b[^>]*>/g)].map(x=>x[0]);
  for(const tag of imageTags)for(const attr of ["alt=","width=","height="])if(!tag.includes(attr))errors.push(route+" image missing "+attr);
  const mainImages=imageTags.filter(tag=>!tag.includes('class="brand-mark"'));
  if(mainImages.length!==(route==="/global-operations/"?3:1))errors.push(route+" expected "+(route==="/global-operations/"?3:1)+" Global Operations illustration(s), found "+mainImages.length);
  if(!html.includes('type="image/avif"')||!html.includes('type="image/webp"')||!html.includes('480w')||!html.includes('960w')||!html.includes('sizes="(max-width: 760px) 100vw, 48vw"'))errors.push(route+" responsive AVIF/WebP picture sources missing");
  if(!html.includes('loading="eager"')||!html.includes('fetchpriority="high"'))errors.push(route+" hero image is not eager/high-priority");
  if(route==="/global-operations/"){
   if(!html.includes('rel="preload" as="image"')||!html.includes('pillar-hero-960.avif'))errors.push("Global Operations pillar hero preload missing");
   if((html.match(/loading="lazy"/g)||[]).length<2)errors.push("Pillar process and Hyderabad images must lazy-load");
   if(!html.includes("Five-stage delivery process")||!html.includes("ops-process-steps")||!html.includes("Hyderabad delivery centre"))errors.push("Pillar visual text alternatives or delivery-centre section missing");
  }
  const jsonText=(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)||[])[1];
  const graph=jsonText?JSON.parse(jsonText)["@graph"]||[]:[];
  const serviceNode=graph.find(x=>x["@type"]==="Service"&&x.url===abs(route));
  if(!serviceNode?.image||!html.includes(serviceNode.image))errors.push(route+" Service schema image must reference an illustration included on the page");
 }

 for(const word of banned)if(html.toLowerCase().includes(word.toLowerCase()))errors.push(route+" contains forbidden phrase: "+word);
 const runtimeUrls=[...html.matchAll(/<script[^>]+src="([^"]+)"/g),...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)].map(m=>m[1]).filter(u=>u.startsWith("http"));if(runtimeUrls.some(u=>!u.startsWith(site.siteUrl))||/fonts\.googleapis\.com/i.test(html))errors.push(route+" has remote runtime resource");
 if(/<img\b(?![^>]*\balt=)[^>]*>/i.test(html))errors.push(route+" image without alt");
 const imgTags=[...html.matchAll(/<img\b[^>]*>/gi)];
 for(const img of imgTags){
  if(!img[0].includes('width=')||!img[0].includes('height='))errors.push(route+" image missing intrinsic width/height");
  if(!/\balt="[^"]+"/i.test(img[0]))errors.push(route+" image missing non-empty alt text");
  const src=(img[0].match(/\bsrc="([^"]+)"/i)||[])[1];
  if(src){try{const u=new URL(src,site.siteUrl);if(u.origin===new URL(site.siteUrl).origin){const basePath=new URL(site.siteUrl).pathname;const rel=u.pathname.slice(basePath.length);if(!fs.existsSync(path.join(root,rel)))errors.push(route+" image URL missing from built output: "+src);}}catch{errors.push(route+" invalid image URL: "+src);}}
 }
 const lockups=imgTags.filter(m=>m[0].includes('class="brand-mark"'));
 const mark=brandItem("mark-112-webp");
 if(lockups.length!==2)errors.push(route+" must have header and footer emblem images");
 for(const item of lockups){if(!item[0].includes('src="'+abs(mark.filename)+'"')||!item[0].includes('width="'+mark.width+'"')||!item[0].includes('height="'+mark.height+'"')||!item[0].includes('alt="SAYANJALI NEXUS deer and leaves emblem"')||item[0].includes('loading="lazy"'))errors.push(route+" brand lockup image attributes mismatch");}
 if(route==="/about/"&&!html.includes('alt="SAYANJALI NEXUS PRIVATE LIMITED full logo"'))errors.push("About page full logo card missing");
 if(route!=="/about/"&&html.includes('alt="SAYANJALI NEXUS PRIVATE LIMITED full logo"'))errors.push(route+" full logo must be restricted to light About card");
 for(const m of html.matchAll(/<(input|textarea|select)\b[^>]*>/gi)){const id=(m[0].match(/\bid=["']([^"']+)/i)||[])[1];if(!id||(!html.includes('for="'+id+'"')&&!html.includes("for='"+id+"'")))errors.push(route+" unlabelled control "+(id||m[1]));}
 const script=html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);let graph=[];
 try{const parsed=JSON.parse(script?.[1]||"null");graph=parsed["@graph"]||[];}catch(e){errors.push(route+" invalid JSON-LD: "+e.message);}
if(route.startsWith("/global-operations/")){const visible=html.split("<main id=\"main\">")[1]?.split("</main>")[0]||"";const words=visible.replace(/<[^>]*>/g," ").replace(/&[^;]+;/g," ").trim().split(/\s+/).filter(Boolean).length;if(words<800)errors.push(route+" visible main content below 800 words: "+words);if(!visible.includes("<strong>Definition:</strong>")||!visible.includes("<strong>Who it is for:</strong>"))errors.push(route+" definition or audience summary missing");if(!visible.includes("Pricing status: indicative only, not binding."))errors.push(route+" indicative/non-binding pricing notice missing");const faqItems=[...visible.matchAll(/<details><summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p><\/details>/g)];if(faqItems.length<8||faqItems.length>12)errors.push(route+" FAQ count outside 8–12: "+faqItems.length);for(const item of faqItems){const answer=item[2].replace(/<[^>]*>/g," ").replace(/&[^;]+;/g," ").trim().split(/\s+/).filter(Boolean).length;if(answer<40||answer>60)errors.push(route+" FAQ answer length outside 40–60 words: "+answer);}const graphNode=graph.find(x=>x["@type"]==="Service");if(!graphNode)errors.push(route+" Service schema missing");if(!graph.some(x=>x["@type"]==="ProfessionalService"))errors.push(route+" ProfessionalService schema missing");const faqNode=graph.find(x=>x["@type"]==="FAQPage");if(!faqNode||faqNode.mainEntity?.length!==faqItems.length)errors.push(route+" FAQPage schema count mismatch");const crumb=graph.find(x=>x["@type"]==="BreadcrumbList");if(!crumb||crumb.itemListElement?.length<(route==="/global-operations/"?2:3))errors.push(route+" BreadcrumbList hierarchy missing");}
  const organization=graph.find(x=>x["@type"]==="Organization");
  if(!organization)errors.push(route+" Organization schema missing");
  else{
   const logo=organization.logo,expectedLogo=brandItem("full-512-png"),logoUrl=abs(expectedLogo.filename);
   if(logo?.["@type"]!=="ImageObject")errors.push(route+" Organization.logo must be an ImageObject");
   if(logo?.contentUrl!==logoUrl||logo?.url!==logoUrl||logo?.width!==expectedLogo.width||logo?.height!==expectedLogo.height)errors.push(route+" Organization.logo URL or dimensions mismatch");
   if(JSON.stringify(organization.image)!==JSON.stringify(logo))errors.push(route+" Organization.image must match Organization.logo");
   if(JSON.stringify(organization.sameAs)!==JSON.stringify([site.external.github]))errors.push(route+" Organization.sameAs must contain only the verified GitHub profile");
   if(canonicalOrganization===null)canonicalOrganization=JSON.stringify(organization);
   else if(JSON.stringify(organization)!==canonicalOrganization)errors.push(route+" Organization entity facts differ from other pages");
  }
 if(route.startsWith("/careers/")){if(graph.some(x=>x["@type"]==="Person"||x["@type"]==="ImageObject"))errors.push(route+" must not include Person or ImageObject schema");if(/founder-card|Application status/i.test(html))errors.push(route+" contains removed founder card or Application status section");if(!html.includes("Complete the form below and attach your CV (PDF, DOC or DOCX, up to 5 MB).")&&route==="/careers/")errors.push("Careers form introduction mismatch");if(route==="/careers/"&&!html.includes("If online submission is unavailable"))errors.push("Careers email fallback line missing");}
 if(route.startsWith("/careers/")&&route!=="/careers/"){const jobNode=graph.find(x=>x["@type"]==="JobPosting");if(!jobNode)errors.push(route+" JobPosting schema missing");else{for(const key of ["title","description","datePosted","validThrough","employmentType","hiringOrganization","jobLocationType","applicantLocationRequirements","identifier","directApply"])if(!jobNode[key])errors.push(route+" JobPosting missing "+key);if(jobNode.validThrough&&Date.parse(jobNode.validThrough+"T23:59:59Z")<Date.now())errors.push(route+" JobPosting is expired");if(jobNode.baseSalary)errors.push(route+" must not publish an unverified baseSalary");if(jobNode.hiringOrganization?.logo!==abs(brandItem("full-512-png").filename))errors.push(route+" JobPosting hiringOrganization logo mismatch");}}
const defined=new Set([...graph.filter(x=>x["@id"]&&Object.keys(x).length>1).map(x=>x["@id"]),...graph.filter(x=>x["@type"]==="Organization"&&x.logo?.["@id"]).map(x=>x.logo["@id"])]);
 for(const node of graph){for(const m of JSON.stringify(node).matchAll(/"@id":"([^"]+)"/g)){if(!defined.has(m[1])&&!(route.startsWith("/careers/")&&[site.siteUrl+"#person-syed-ali-hasan-moosavi",site.siteUrl+"#person-hyder-ali-khan"].includes(m[1])))errors.push(route+" unresolved schema @id "+m[1]);}}
 for(const m of html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)){const href=m[1];if(href.startsWith("mailto:")||href.startsWith("tel:"))continue;if(href.startsWith("#")){if(!html.includes('id="'+href.slice(1)+'"'))errors.push(route+" broken anchor "+href);continue;}if(href.startsWith(site.siteUrl)){const u=new URL(href);let target="/"+u.pathname.slice(new URL(site.siteUrl).pathname.length);if(!target.endsWith("/")&&!path.extname(target))target+="/";if(target.startsWith("/pt-br/")&&fs.existsSync(path.join(root,target.slice(1),"index.html")))continue;if(routes.includes(target))inbound.set(target,(inbound.get(target)||0)+1);else if(!["/favicon.svg","/favicon.ico","/apple-touch-icon.png","/site.webmanifest","/assets/site.css","/assets/site.js","/og/default.png"].includes(target))errors.push(route+" internal link not registered "+target);}else if(href.startsWith("http://")||href.startsWith("https://"))external.add(href);}
 if(fs.statSync(file).size>60*1024)errors.push(route+" HTML exceeds 60 KB");
}
for(const [route,count] of inbound)if(count===0)errors.push("Orphan page "+route);
const home=fs.readFileSync(path.join(root,"index.html"),"utf8"),about=fs.readFileSync(path.join(root,"about/index.html"),"utf8"),contact=fs.readFileSync(path.join(root,"contact/index.html"),"utf8"),eco=fs.readFileSync(path.join(root,"ecosystem/index.html"),"utf8");
for(const x of [site.company,site.tagline,site.heroLocation,site.heroLine,site.footer,site.copyright])if(!home.includes(x))errors.push("Locked home fact missing: "+x);
if(!about.includes(esc(site.about)))errors.push("Locked About description missing");
const teamHtml=fs.readFileSync(path.join(root,"founder-team/index.html"),"utf8");const team=read("data/team.json");const teamEsc=s=>esc(s).replaceAll("'","&#39;");for(const p of team.people)for(const x of [p.displayName,p.title,p.text].filter(Boolean))if(!teamHtml.includes(teamEsc(x)))errors.push("Locked team fact missing: "+x);
const directorData=read("data/director.json");const shabber=team.people.find(p=>p.id==="shabber-ali-khan");if(!shabber||directorData.name!==shabber.displayName||directorData.title!==shabber.title||directorData.alt!=="Portrait of "+shabber.displayName+", "+shabber.title)errors.push("Director data is out of sync with canonical team data.");
const hyderRoute="/founder-team/hyder-ali-khan/";
const hyder=team.people.find(p=>p.id==="hyder-ali-khan");
const hyderHtml=fs.readFileSync(fileFor(hyderRoute),"utf8");
const hyderGraph=JSON.parse((hyderHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)||[])[1]||"{}")["@graph"]||[];
const hyderNode=hyderGraph.find(x=>x["@id"]===site.siteUrl+"#person-hyder-ali-khan");
if(!hyderNode||hyderNode.jobTitle!==hyder.title||hyderNode.url!==abs(hyderRoute)||hyderNode.address?.addressLocality!=="Hyderabad")errors.push("Hyder profile schema mismatch");
for(const [label,html] of [["home",home],["about",about],["profile",hyderHtml]])for(const value of [hyder.displayName,hyder.title,hyder.text])if(!html.includes(teamEsc(value)))errors.push(label+" missing Hyder fact: "+value);
const teamGraph=JSON.parse((teamHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)||[])[1]||"{}")["@graph"]||[];
const teamOg=(teamHtml.match(/<meta property="og:description" content="([^"]*)"/)||[])[1]||"";
for(const p of team.people){
 const person=teamGraph.find(n=>n["@type"]==="Person"&&n.name===p.displayName);
 if(!person||person.jobTitle!==p.title)errors.push("Team Person jobTitle mismatch: "+p.displayName);
 if(!teamOg.includes(p.displayName+" — "+p.title))errors.push("Team Open Graph description missing current title: "+p.displayName);
 if(p.source&&!teamHtml.includes('alt="Portrait of '+teamEsc(p.displayName)+", "+teamEsc(p.title)+'"'))errors.push("Team portrait alt/title mismatch: "+p.displayName);
 if(p.text&&!teamHtml.includes(teamEsc(p.text)))errors.push("Team description missing: "+p.displayName);
 if(p.textStatus==="draft, pending founder approval"&&!p.text)errors.push("Draft team description status has no description: "+p.displayName);
}
for(const file of ["llms.txt","llms-full.txt"]){const content=fs.readFileSync(path.join(root,file),"utf8");for(const p of team.people)if(!content.includes(p.displayName+" — "+p.title))errors.push(file+" missing current team title: "+p.displayName);}
const contactValues=[...contactData.company.phones,...contactData.company.emails,contactData.company.location,contactData.founder.phone,contactData.founder.email,contactData.founder.whatsapp,contactData.coFounder.phone,contactData.coFounder.email,contactData.coFounder.whatsapp];
for(const value of contactValues)if(!contact.includes(value))errors.push("Contact source value missing from Contact page: "+value);
const contactAnchors=[...contact.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>/gi)].map(m=>m[1]);
const expectedTel=new Set([...contactData.company.phones,contactData.founder.phone,contactData.coFounder.phone].map(x=>"tel:"+x.replace(/\D/g,"")));
const expectedMail=new Set([...contactData.company.emails,contactData.founder.email,contactData.coFounder.email].map(x=>"mailto:"+x));
const expectedWhatsApp=new Set([contactData.founder.whatsapp,contactData.coFounder.whatsapp]);
for(const href of contactAnchors.filter(x=>/^(tel:|mailto:|https:\/\/wa\.me\/)/.test(x)))if(!expectedTel.has(href)&&!expectedMail.has(href)&&!expectedWhatsApp.has(href))errors.push("Contact link not present in data/contact.json: "+href);
for(const href of [...expectedTel,...expectedMail,...expectedWhatsApp])if(!contactAnchors.includes(href))errors.push("Missing contact link from data/contact.json: "+href);
for(const v of verticals)if(!eco.includes(esc(v.name))||!eco.includes(esc(v.description)))errors.push("Vertical fact missing: "+v.name);
if(!home.includes(site.googleVerification))errors.push("Google verification tag missing");if(!home.includes("careers.sayanjali@gmail.com"))errors.push("Homepage recruitment email missing");if(!about.includes("/founder-team/"))errors.push("About team link missing");if(contact.includes("careers.sayanjali@gmail.com"))errors.push("Contact page must not expose the Careers recruitment email");
if(!contact.includes("Careers and open roles"))errors.push("Contact page Careers and open roles link missing");
const contactGraph=JSON.parse((contact.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)||[])[1]||"{}")["@graph"]||[];
const contactNode=contactGraph.find(x=>x["@type"]==="ContactPage");
if(!contactNode||contactNode.url!==abs("/contact/")||contactNode.mainEntity?.["@id"]!==site.siteUrl+"#organization")errors.push("ContactPage JSON-LD does not match the visible Contact page");
const orgNode=contactGraph.find(x=>x["@type"]==="Organization");
if(orgNode?.email!==contactData.company.emails[0]||orgNode?.telephone!==contactData.company.phones[1])errors.push("Organization JSON-LD contact details mismatch");
for(const personal of [contactData.founder.phone,contactData.founder.email,contactData.coFounder.phone,contactData.coFounder.email])if(JSON.stringify(orgNode||{}).includes(personal))errors.push("Personal contact data must not appear in Organization JSON-LD");
const cardOrder=["SAYANJALI NEXUS PRIVATE LIMITED","Syed Ali Hasan Moosavi","Hyder Ali Khan"].map(name=>contact.indexOf(name));
if(cardOrder.some((position,i)=>position<0||(i>0&&position<=cardOrder[i-1])))errors.push("Contact cards must appear Company, Founder, Co-founder");
const generatedContactFiles=[...routes.map(fileFor),path.join(root,"llms.txt"),path.join(root,"llms-full.txt")].filter(fs.existsSync);
const generatedContactText=generatedContactFiles.map(file=>fs.readFileSync(file,"utf8")).join("\n");
for(const retired of ["info@sayanjalinexus.com","ceo@sayanjalinexus.com","cto@sayanjalinexus.com","cfo@sayanjalinexus.com","founders@syj-token.com","info@syj-token.com","contact@sayanjalinexus.com","contact@syj-token.com","+91 6304 225 807","+91 8179 418 949","918179418949"])if(generatedContactText.includes(retired))errors.push("Retired contact detail remains in generated output: "+retired);
const ogFile=path.join(root,"assets/brand/sayanjali-nexus-og-1200x630.png");if(!fs.existsSync(ogFile))errors.push("Supplied brand OG PNG missing");let og=null;if(fs.existsSync(ogFile)){const b=fs.readFileSync(ogFile);og={width:b.readUInt32BE(16),height:b.readUInt32BE(20),bytes:b.length};if(og.width!==1200||og.height!==630)errors.push("Supplied brand OG PNG dimensions incorrect");}
for(const f of ["favicon.ico","apple-touch-icon.png","site.webmanifest","assets/brand/sayanjali-nexus-mark-icon-192.png","assets/brand/sayanjali-nexus-mark-icon-512.png","assets/brand/sayanjali-nexus-logo-full-512.png","assets/brand/sayanjali-nexus-mark-512.png"])if(!fs.existsSync(path.join(root,f)))errors.push("Missing asset "+f);
if(brandManifest.svg?.included&&!fs.existsSync("favicon.svg"))errors.push("Manifest says SVG favicon included but favicon.svg is absent");
const webmanifest=JSON.parse(fs.readFileSync("site.webmanifest","utf8"));for(const icon of webmanifest.icons||[])if(!fs.existsSync(icon.src))errors.push("Web manifest icon missing: "+icon.src);
const robots=fs.readFileSync("robots.txt","utf8");if(!robots.includes("Allow: /assets/"))errors.push("robots.txt must allow /assets/");
const sitemapText=fs.readFileSync("sitemap.xml","utf8");for(const key of ["full-512-png","mark-512-png"]){const item=brandItem(key);if(!sitemapText.includes("<image:loc>"+abs(item.filename)+"</image:loc>"))errors.push("Image sitemap missing "+key);}
for(const p of ["llms.txt","llms-full.txt"]){const text=fs.readFileSync(p,"utf8");if(!text.includes(abs(brandItem("full-512-png").filename))||!text.includes(abs(brandItem("mark-512-png").filename)))errors.push(p+" missing published brand logo URLs");}
if(!fs.readFileSync("assets/site.css","utf8").includes(".brand-mark{display:block;width:42px;height:42px"))errors.push("Dark-header brand mark styling missing");


const corporateBrandKitFiles=["brand-kit/README.md","brand-kit/CHANGELOG.md","brand-kit/asset-manifest.json","brand-kit/brand-guidelines.md","brand-kit/brand-strategy.md","brand-kit/logo-usage.md","brand-kit/visual-system.md","brand-kit/voice-and-messaging.md","brand-kit/tokens/brand-tokens.json","brand-kit/tokens/brand-tokens.css","brand-kit/templates/letterhead.svg","brand-kit/templates/business-card-front.svg","brand-kit/templates/business-card-back.svg","brand-kit/templates/social-post.svg","brand-kit/templates/presentation-cover.svg","brand-kit/templates/email-signature.html"];
const retiredBrandPalette=/#008000|#8B4513|#0A0A0A|#F2F2F2|#FFD700|#006400|#71380F|#E8F2E8|#FFF7CC|#F3E8E1|#E9E9E9/i;
for(const relative of corporateBrandKitFiles){const file=path.join(root,relative);if(!fs.existsSync(file))errors.push("Missing corporate brand-kit file: "+relative);else if(retiredBrandPalette.test(fs.readFileSync(file,"utf8")))errors.push("Retired palette value in brand-kit file: "+relative);}
try{
 const t=JSON.parse(fs.readFileSync(path.join(root,"brand-kit/tokens/brand-tokens.json"),"utf8"));
 const expected={navy:"#062B5B",navyDeep:"#041e3f",navyMid:"#0a3d7a",gold:"#D4A12A",goldLight:"#e8b84b",paper:"#F7F8FA",ink:"#111827",muted:"#b9c4d3",panel:"#08264a",line:"rgba(212,161,42,.22)",focus:"#f5c85e"};
 for(const [k,value] of Object.entries(expected))if(t.colors?.siteTokens?.[k]!==value)errors.push("Brand JSON site token mismatch: "+k);
 const css=fs.readFileSync(path.join(root,"brand-kit/tokens/brand-tokens.css"),"utf8");
 const checks={"--sn-navy":"#062B5B","--sn-navy-deep":"#041e3f","--sn-blue":"#0a3d7a","--sn-gold":"#D4A12A","--sn-gold-light":"#e8b84b","--sn-silver":"#C0C0C0","--sn-paper":"#F7F8FA","--sn-ink":"#111827","--sn-muted":"#b9c4d3","--sn-panel":"#08264a","--sn-line":"rgba(212,161,42,.22)","--sn-focus":"#f5c85e"};
 for(const [k,value] of Object.entries(checks))if(!css.includes(k+":"+value)&&!css.includes(k+": "+value))errors.push("Brand CSS token mismatch: "+k);
 const websiteCss=fs.readFileSync(path.join(root,"assets/site.css"),"utf8");
 const websiteTokens={"--navy":"#062B5B","--navy-deep":"#041e3f","--navy-mid":"#0a3d7a","--gold":"#D4A12A","--gold-light":"#e8b84b","--paper":"#F7F8FA","--ink":"#111827","--muted":"#b9c4d3","--panel":"#08264a","--line":"rgba(212,161,42,.22)","--focus":"#f5c85e"};
 for(const [k,value] of Object.entries(websiteTokens))if(!websiteCss.includes(k+":"+value))errors.push("Brand token does not match live website CSS: "+k);
 const ratio=(a,b)=>{const l=h=>{const c=h.slice(1);const v=[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));return .2126*v[0]+.7152*v[1]+.0722*v[2];};const x=l(a),y=l(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 for(const p of t.contrastPairs||[])if(ratio(p.foreground,p.background)<4.5||Math.abs(ratio(p.foreground,p.background)-p.ratio)>.02)errors.push("Brand contrast pair invalid or stale: "+p.foreground+" on "+p.background);
}catch(e){errors.push("Brand token validation error: "+e.message);}

const imageManifestPath=path.join(root,"assets/global-operations/image-manifest.json");
if(!fs.existsSync(imageManifestPath))errors.push("Global Operations image manifest missing");
else{
 const manifest=JSON.parse(fs.readFileSync(imageManifestPath,"utf8")),assetByPath=new Map(manifest.assets.map(x=>[x.path,x]));
 if(manifest.palette?.green||manifest.palette?.brown||manifest.palette?.black)errors.push("Global Operations image manifest retains retired green/brown/black palette entries");
 for(const item of manifest.assets){
  const file=path.join(root,item.path);
  if(!fs.existsSync(file)){errors.push("Missing Global Operations image: "+item.path);continue;}
  const actual=fs.statSync(file).size;if(actual!==item.bytes)errors.push("Image manifest size mismatch: "+item.path);
  const limit=item.format==="svg"?manifest.budgets.svgBytes:item.format==="avif"?manifest.budgets.avifBytes:item.format==="webp"?manifest.budgets.webpBytes:manifest.budgets.ogBytes;
  if(actual>limit)errors.push("Image exceeds "+item.format+" budget: "+item.path+" ("+actual+" > "+limit+")");
  if(item.format==="jpeg"&&(item.width!==1200||item.height!==630))errors.push("Social image must be 1200x630: "+item.path);
 }
 const totalFor=keys=>keys.reduce((sum,key)=>sum+(assetByPath.get("assets/global-operations/"+key+"-960.webp")?.bytes||0),0);
 const pillarBytes=totalFor(manifest.pages.pillar.images);if(pillarBytes>manifest.budgets.pillarPageBytes)errors.push("Pillar image total exceeds budget: "+pillarBytes);
 for(const page of manifest.pages.services){const bytes=totalFor(page.images);if(bytes>manifest.budgets.servicePageBytes)errors.push(page.slug+" image total exceeds budget: "+bytes);}
 if(manifest.pages.services.length!==8||manifest.assets.filter(x=>x.format==="jpeg").length!==9)errors.push("Expected eight service illustrations and nine unique social images");
}
const opsCssText=fs.readFileSync(path.join(root,"assets/site.css"),"utf8");
const opsCssStart=opsCssText.indexOf("/* Global Operations landing page */");
if(opsCssStart<0)errors.push("Global Operations CSS section marker missing");
else if(/#008000|#3FA535|rgba\(0,\s*128,\s*0|#142018|#8B4513|#0A0A0A|#FFD700|var\(--green\)/i.test(opsCssText.slice(opsCssStart)))errors.push("Global Operations CSS contains a retired green/legacy palette value");
const artworkSource=fs.readFileSync(path.join(root,"scripts/build-global-operations-artwork.mjs"),"utf8");
if(/#008000|#3FA535|rgba\(0,\s*128,\s*0|#142018|#8B4513|#0A0A0A|#FFD700|C\.green|C\.brown|C\.black/i.test(artworkSource))errors.push("Global Operations artwork generator contains a retired green/legacy palette value");
const artworkDir=path.join(root,"assets/global-operations");
if(fs.existsSync(artworkDir)){
 for(const file of fs.readdirSync(artworkDir).filter(name=>name.endsWith(".svg"))){
  const svg=fs.readFileSync(path.join(artworkDir,file),"utf8");
  if(/#008000|#3FA535|rgba\(0,\s*128,\s*0|#142018|#8B4513|#0A0A0A|#FFD700/i.test(svg))errors.push("Global Operations SVG contains a retired green/legacy palette value: "+file);
 }
}
const urls=[...fs.readFileSync(path.join(root,"sitemap.xml"),"utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);for(const r of routes)if(!urls.includes(abs(r)))errors.push("Sitemap missing "+r);for(const u of urls){if(routes.some(r=>abs(r)===u))continue;const prefix=site.siteUrl+"pt-br/";if(u.startsWith(prefix)){const route="/"+u.slice(prefix.length);const previewFile=path.join(root,"pt-br",route.slice(1),"index.html");if(routes.includes(route)&&fs.existsSync(previewFile)&&fs.readFileSync(previewFile,"utf8").includes('<html lang="pt-BR">'))continue;}errors.push("Sitemap contains unexpected URL "+u);}
if(!fs.readFileSync(path.join(root,"robots.txt"),"utf8").includes("Sitemap: "+site.siteUrl+"sitemap.xml"))errors.push("robots.txt sitemap mismatch");
if(!fs.readFileSync(path.join(root,"404.html"),"utf8").includes('name="robots" content="noindex, follow"'))errors.push("404 noindex missing");
const css=fs.statSync(path.join(root,"assets/site.css")).size,js=fs.statSync(path.join(root,"assets/site.js")).size,homeSize=fs.statSync(path.join(root,"index.html")).size;if(css>60*1024)errors.push("CSS exceeds 60 KB");if(js>30*1024)errors.push("JS exceeds 30 KB");if(homeSize+css+js>250*1024)errors.push("Home first-load exceeds 250 KB");
if(process.argv.includes("--external")){
 const queue=[...external];
 const workers=Array.from({length:Math.min(8,queue.length)},async()=>{
  while(queue.length){
   const url=queue.shift();
   let ok=false,last="";
   for(let attempt=1;attempt<=3;attempt++){
    try{
     let response=await fetch(url,{method:"HEAD",redirect:"follow",signal:AbortSignal.timeout(12000)});
     if(response.status===403||response.status===405)response=await fetch(url,{method:"GET",redirect:"follow",signal:AbortSignal.timeout(12000)});
     last=response.status+" "+response.url;
     if(response.status===200){ok=true;break;}
    }catch(error){last=error.message;}
   }
   if(!ok)errors.push("External URL failed after 3 attempts: "+url+" ("+last+")");
  }
 });
 await Promise.all(workers);
}
const queryCsv=fs.readFileSync(path.join(root,"docs/seo/global-operations-query-map.csv"),"utf8").trim().split(/\r?\n/);if(queryCsv.length!==1001)errors.push("Global Operations query map must contain exactly 1000 rows: "+(queryCsv.length-1));const queryRows=queryCsv.slice(1).map(x=>x.slice(1,-1).split('","')[2]);const serviceNames=["Data Entry & Processing","Virtual Assistance","Lead Generation","Email & Chat Support","Voice / Call Centre","CRM Management","Accounting & Documentation","IT / Technical Support"];for(const name of serviceNames){const count=queryRows.filter(x=>x===name).length;if(count!==125)errors.push("Query map cluster count for "+name+" is "+count+", expected 125");}const robotsText=fs.readFileSync(path.join(root,"robots.txt"),"utf8");if(!/User-agent:\s*\*\s*\nAllow:\s*\//.test(robotsText))errors.push("robots.txt must allow all legitimate crawlers");for(const file of ["llms.txt","llms-full.txt"]){const llm=fs.readFileSync(path.join(root,file),"utf8");if(!llm.includes("SAYANJALI NEXUS GLOBAL OPERATIONS")||!llm.includes("Hyderabad, Telangana, India")||!llm.includes("shalimoosavi@gmail.com")||!llm.includes("indicative only"))errors.push(file+" missing accurate Global Operations facts or pricing qualification");}
console.log(JSON.stringify({verifiedDate:site.verifiedDate,pages:routes.length,products:products.length,openSourceRows:repoData.items.length,og,bytes:{home:homeSize,css,js,homeFirstLoad:homeSize+css+js},externalUrls:external.size,contrast:pairs.map(([fg,bg])=>({fg,bg,ratio:Number(contrast(fg,bg).toFixed(2))})),errors},null,2));if(errors.length)process.exitCode=1;
