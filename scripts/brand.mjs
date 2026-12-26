export function brandImage(manifest,key){
  const item=manifest.images.find(image=>image.key===key);
  if(!item)throw new Error("Missing brand image in manifest: "+key);
  return item;
}
export function organizationSchema(site,manifest,contact){
  const logo=brandImage(manifest,"full-512-png");
  const imageUrl=site.siteUrl+logo.filename.replace(/^\//,"");
  const image={"@type":"ImageObject","@id":site.siteUrl+"#brand-logo","url":imageUrl,"contentUrl":imageUrl,"width":logo.width,"height":logo.height,"encodingFormat":"image/png"};
  return {"@type":"Organization","@id":site.siteUrl+"#organization","name":site.company,"legalName":site.company,"url":site.siteUrl,"logo":image,"image":image,"founder":[{"@id":site.siteUrl+"#person-syed-ali-hasan-moosavi"},{"@id":site.siteUrl+"#person-hyder-ali-khan"}],"sameAs":[site.external.github],"address":{"@type":"PostalAddress","addressLocality":"Hyderabad","addressRegion":"Telangana","addressCountry":"IN"},"email":contact.company.emails[0],"telephone":contact.company.phones[1],"contactPoint":{"@type":"ContactPoint","contactType":"general enquiries","email":contact.company.emails[0],"telephone":contact.company.phones[1],"areaServed":"IN"}};
}
export function brandLockup(siteUrl,manifest){
  const mark=brandImage(manifest,"mark-112-webp");
  const src=siteUrl+mark.filename.replace(/^\//,"");
  return '<img class="brand-mark" src="'+src+'" width="'+mark.width+'" height="'+mark.height+'" alt="SAYANJALI NEXUS deer and leaves emblem" decoding="async">';
}
export function brandIconLinks(siteUrl,manifest){
  const mark=brandImage(manifest,"mark-icon-192");
  const parts=[];
  if(manifest.svg?.included)parts.push('<link rel="icon" href="'+siteUrl+manifest.svg.filename.replace("/","") + '" type="image/svg+xml">');
  parts.push('<link rel="icon" href="'+siteUrl+'favicon.ico" sizes="16x16 32x32 48x48" type="image/x-icon">');
  parts.push('<link rel="icon" href="'+siteUrl+mark.filename.replace(/^\//,"")+'" type="image/png" sizes="192x192">');
  parts.push('<link rel="apple-touch-icon" href="'+siteUrl+'apple-touch-icon.png" sizes="180x180">');
  parts.push('<link rel="manifest" href="'+siteUrl+'site.webmanifest">');
  return parts.join("");
}
export function brandOpenGraph(manifest){
  return brandImage(manifest,"open-graph");
}
