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
export function localizeGlobalOperationsPillarHtml(html,translate){
 const labels={
 "International BPO & Managed Back-Office":"BPO internacional e operações administrativas gerenciadas",
 "Eight service lines":"Oito linhas de serviço","Who we support":"Quem atendemos","Engagement models":"Modelos de contratação",
 "Five-stage delivery process":"Processo de entrega em cinco etapas","Hyderabad delivery centre":"Centro de operações em Hyderabad",
 "Operational safeguards":"Salvaguardas operacionais","Frequently asked questions":"Perguntas frequentes",
 "Start a conversation":"Inicie uma conversa","Operating base":"Base operacional","Initial team capacity":"Capacidade inicial da equipe",
 "Engagement models":"Modelos de contratação","Markets":"Mercados","Definition:":"Definição:","Who it is for:":"Para quem é:",
 "Bring us one clearly defined workflow.":"Traga um fluxo de trabalho claramente definido.",
 "Share your company, country, service requirement, approximate volume, systems, time zone and target start date. We will review the scope and confirm whether a practical proposal is appropriate.":"Informe sua empresa, país, serviço desejado, volume aproximado, sistemas, fuso horário e data pretendida para início. Analisaremos o escopo e confirmaremos se uma proposta viável é adequada.",
 "Email the Global Operations team":"Enviar e-mail à equipe de Operações Globais",
 "Commercial terms are scoped after reviewing workload, capacity and delivery requirements.":"Os termos comerciais são definidos após a análise da carga de trabalho, capacidade e requisitos de entrega.",
 "Working hours, access arrangements, team allocation and system requirements are confirmed against each contracted scope before work begins.":"Horários de trabalho, condições de acesso, alocação da equipe e requisitos de sistema são confirmados para cada escopo contratado antes do início.",
 "Illustrative city and workspace artwork only; it does not depict the actual office premises or staff.":"Ilustração conceitual da cidade e do ambiente de trabalho; não representa as instalações reais do escritório nem os profissionais."
 };
 for(const [source,target] of Object.entries(labels))html=html.replaceAll(source,target);
 html=html.replaceAll("Outsourcing Partnership Enquiry","Consulta sobre parceria de terceirização").replaceAll("Request for Outsourcing Proposal","Solicitar proposta de terceirização");
 const marker='<script type="application/ld+json">',start=html.indexOf(marker),end=html.indexOf("</script>",start);
 if(start>=0&&end>start){const graph=JSON.parse(html.slice(start+marker.length,end));for(const node of graph["@graph"]||[]){if(node["@type"]==="ProfessionalService")node.description="Serviços administrativos e de processos de negócios com escopo definido, prestados a partir de Hyderabad, Telangana, Índia.";if(node["@type"]==="Service"){node.name="SAYANJALI NEXUS GLOBAL OPERATIONS";node.serviceType="Terceirização de processos de negócios e suporte administrativo gerenciado";node.description=translate("localized.globalOperations.pillar.intro");}if(node["@type"]==="WebPage"){node.name=translate("meta.generic.globalOperations.title");node.description=translate("meta.generic.globalOperations.description");}}html=html.slice(0,start)+marker+JSON.stringify(graph)+"</script>"+html.slice(end+9);}
 return html;
}
