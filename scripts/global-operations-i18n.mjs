const copy=value=>JSON.parse(JSON.stringify(value));
export function localizeGlobalOperationsPillar({globalOps,seo,translate}){
 const ops=copy(globalOps),content=copy(seo);
 const tr=key=>translate("localized.globalOperations.pillar."+key);
 content.pillar.intro=tr("intro");content.pillar.definition=tr("definition");content.pillar.whoFor=tr("whoFor");
 content.pillar.sections=content.pillar.sections.map((_,i)=>[tr("section."+i+".title"),tr("section."+i+".body")]);
 content.pillar.faq=content.pillar.faq.map((_,i)=>[tr("faq."+i+".q"),tr("faq."+i+".a")]);
 content.services=content.services.map(service=>({...service,name:tr("service."+service.slug+".name"),summary:tr("service."+service.slug+".summary")}));
 ops.clientSegments=ops.clientSegments.map((_,i)=>({name:tr("segment."+i+".name"),description:tr("segment."+i+".description")}));
 ops.engagementModels=ops.engagementModels.map((_,i)=>({name:tr("model."+i+".name"),description:tr("model."+i+".description")}));
 ops.deliverySteps=ops.deliverySteps.map((_,i)=>({name:tr("step."+i+".name"),description:tr("step."+i+".description")}));
 ops.safeguards=ops.safeguards.map((_,i)=>tr("safeguard."+i));
 return {globalOps:ops,seo:content};
}
