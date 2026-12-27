import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import {fileURLToPath} from "node:url";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
let chromium;
try {
  ({chromium}=await import("playwright"));
} catch {
  console.log("Not run: Playwright is not installed. Install with npm install --no-save playwright, then run node scripts/browser-check.mjs.");
  process.exit(0);
}

const basePath="/SAYANJALI_NEXUS/";
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".avif":"image/avif",".ico":"image/x-icon",".json":"application/json"};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,"http://127.0.0.1");
  let relative=url.pathname.startsWith(basePath)?url.pathname.slice(basePath.length):url.pathname.slice(1);
  if(!relative)relative="index.html";
  if(relative.endsWith("/"))relative+="index.html";
  const file=path.resolve(root,relative);
  if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(error,data)=>{
    if(error){res.writeHead(404).end("Not found");return;}
    res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream"}).end(data);
  });
});
let browser;
const errors=[];
try {
  await new Promise(resolve=>server.listen(4173,"127.0.0.1",resolve));
  browser=await chromium.launch({headless:true,timeout:30000});
  const page=await browser.newPage();
  await page.route("https://shalimoosavi.github.io/SAYANJALI_NEXUS/**",async route=>{
    const url=new URL(route.request().url());
    let relative=url.pathname.startsWith(basePath)?url.pathname.slice(basePath.length):url.pathname.slice(1);
    if(!relative)relative="index.html";
    if(relative.endsWith("/"))relative+="index.html";
    const file=path.resolve(root,relative);
    if(file!==root&&!file.startsWith(root+path.sep)){await route.fulfill({status:403,body:"Forbidden"});return;}
    try{await route.fulfill({status:200,contentType:mime[path.extname(file)]||"application/octet-stream",body:fs.readFileSync(file)});}
    catch{await route.fulfill({status:404,body:"Not found"});}
  });
  page.on("pageerror",error=>errors.push("Browser JavaScript error: "+error.message));
  fs.mkdirSync(path.join(root,"artifacts","screenshots"),{recursive:true});
  const site=JSON.parse(fs.readFileSync(path.join(root,"data/site.json"),"utf8"));
  const products=JSON.parse(fs.readFileSync(path.join(root,"data/products.json"),"utf8"));
  const jobs=JSON.parse(fs.readFileSync(path.join(root,"data/jobs.json"),"utf8"));
  const careersConfig=JSON.parse(fs.readFileSync(path.join(root,"data/careers-config.json"),"utf8"));
  const teamManifest=JSON.parse(fs.readFileSync(path.join(root,"assets/img/team-image-manifest.json"),"utf8"));
  const hyderSocial=teamManifest.images.find(image=>image.personId==="hyder-ali-khan"&&image.size===960&&image.format==="jpeg");
  if(!hyderSocial)throw Error("Hyder social image missing from team manifest");
  const routes=[...Object.keys(site.pageMeta),...products.map(product=>"/products/"+product.slug+"/"),...jobs.map(job=>"/careers/"+job.slug+"/")];
  for(const width of [320,375,768,1024,1440]){
    await page.setViewportSize({width,height:900});
    for(const route of routes){
      const target="http://127.0.0.1:4173"+basePath+route.slice(1);
      let loaded=false,lastError="";
      for(let attempt=1;attempt<=3;attempt++){
        try{await page.goto(target,{waitUntil:"load",timeout:20000});loaded=true;break;}
        catch(error){lastError=error.message;}
      }
      if(!loaded){errors.push("Navigation failed after 3 attempts at "+width+"px on "+route+": "+lastError);continue;}
      const brandImages=await page.locator(".site-header .brand img.brand-mark, .site-footer .brand img.brand-mark").evaluateAll(items=>items.map(img=>({complete:img.complete,naturalWidth:img.naturalWidth,alt:img.alt,width:img.getAttribute("width"),height:img.getAttribute("height"),loading:img.getAttribute("loading")})));
      if(brandImages.length!==2||brandImages.some(img=>!img.complete||img.naturalWidth===0||!img.alt||!img.width||!img.height||img.loading==="lazy"))errors.push("Header/footer emblem failed to render or has invalid intrinsic attributes on "+route+" at "+width+"px");
      const expectedSocial=route==="/founder-team/hyder-ali-khan/"?hyderSocial.filename:route==="/founder-team/"?"syed-ali-hasan-moosavi-founder-sayanjali-nexus-og-1200x630.jpg":(route.startsWith("/global-operations/")?(route==="/global-operations/"?"og-pillar.jpg":"og-"+route.split("/")[2]+".jpg"):"sayanjali-nexus-og-1200x630.png");
      const social=await page.locator('meta[property="og:image"]').getAttribute("content");
      const twitter=await page.locator('meta[name="twitter:image"]').getAttribute("content");
      if(!social?.includes(expectedSocial)||!twitter?.includes(expectedSocial))errors.push("Wrong social preview image on "+route);
      if(route.startsWith("/global-operations/")){
        const visuals=page.locator("main .ops-art img");
        const count=await visuals.count(),expected=route==="/global-operations/"?3:1;
        if(count!==expected)errors.push("Wrong illustration count on "+route+": "+count);
        for(let n=0;n<count;n++){
          const img=visuals.nth(n);
          await img.scrollIntoViewIfNeeded();await page.waitForFunction(el=>el.complete,await img.elementHandle(),{timeout:10000});const loadedState=await img.evaluate(el=>({complete:el.complete,naturalWidth:el.naturalWidth,naturalHeight:el.naturalHeight,currentSrc:el.currentSrc}));if(!loadedState.complete||loadedState.naturalWidth===0)errors.push("Illustration did not load on "+route+": "+JSON.stringify(loadedState));
          const attrs=await img.evaluate(el=>({alt:el.alt,width:el.getAttribute("width"),height:el.getAttribute("height"),loading:el.loading,fetchpriority:el.getAttribute("fetchpriority"),currentSrc:el.currentSrc,srcset:el.closest("picture")?.querySelector('source[type="image/avif"]')?.getAttribute("srcset"),sizes:el.closest("picture")?.querySelector('source[type="image/avif"]')?.getAttribute("sizes")}));
          if(!attrs.alt||attrs.width!=="960"||attrs.height!=="720")errors.push("Illustration missing accessible text or intrinsic dimensions on "+route);
          if(n===0&&(attrs.loading!=="eager"||attrs.fetchpriority!=="high"))errors.push("Hero illustration must be eager and high-priority on "+route);
          if(n>0&&attrs.loading!=="lazy")errors.push("Below-fold illustration must lazy-load on "+route);
          if(!attrs.srcset?.includes("480w")||!attrs.srcset?.includes("960w")||!attrs.sizes)errors.push("Responsive illustration source missing srcset/sizes on "+route);
          if(!attrs.currentSrc.endsWith(".avif")&&!attrs.currentSrc.endsWith(".webp")&&!attrs.currentSrc.endsWith(".svg"))errors.push("Unexpected illustration format on "+route);
        }
      }
      if(route==="/about/"){
        const full=page.locator(".brand-card img");
        if(await full.count()!==1||!(await full.evaluate(img=>img.complete&&img.naturalWidth>0&&img.alt.length>0)))errors.push("About full logo card did not render");
      }
      const dimensions=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth}));
      if(dimensions.scrollWidth>dimensions.width)errors.push("Horizontal overflow at "+width+"px on "+route+": "+dimensions.scrollWidth);
      if(route==="/contact/"&&width===375){
        const text=await page.locator("main").innerText();
        if(/careers\\.sayanjali@gmail\\.com/i.test(text))errors.push("Contact page exposes the Careers email");
        if(!/Careers and open roles/.test(text))errors.push("Contact page Careers link missing");
        const cards=await page.locator(".contact-card h3").allTextContents();
        if(cards.join("|")!=="SAYANJALI NEXUS PRIVATE LIMITED|Syed Ali Hasan Moosavi|Hyder Ali Khan")errors.push("Contact card order/content mismatch: "+cards.join("|"));
        const links=await page.locator(".contact-card a").evaluateAll(as=>as.map(a=>({href:a.getAttribute("href"),height:a.getBoundingClientRect().height})));
        if(links.some(a=>a.height<44))errors.push("Contact tap target below 44px");
      }
      if(route==="/careers/"&&careersConfig.appsScriptUrl&&width===375){
        const status=await page.locator("main").innerText();
        if(!/Complete the form below and attach your CV \(PDF, DOC or DOCX, up to 5 MB\)\./i.test(status))errors.push("Configured Careers form introduction missing");
         if(/Online applications are not yet available/i.test(status))errors.push("Configured Careers page incorrectly shows the unconfigured notice");
         if(/Application status/i.test(status))errors.push("Removed Application status section is still visible");
        if(!/careers\.sayanjali@gmail\.com/i.test(status))errors.push("Configured Careers email fallback missing");
        if(!await page.locator("#career-application").isVisible())errors.push("Configured Careers application form is not visible after client initialization");
        if(!await page.locator("#career-application [type=submit]").isVisible())errors.push("Configured Careers submit control is not visible");
      }
      if(route==="/"&&width===375){
        const toggle=page.locator("[data-menu-toggle]");
        await toggle.click();
        if(await toggle.getAttribute("aria-expanded")!=="true")errors.push("Mobile menu did not open");
        await toggle.click();
        await page.screenshot({path:path.join(root,"artifacts","screenshots","home-375.png"),fullPage:true});
      }
      if(route==="/"&&width===1440)await page.screenshot({path:path.join(root,"artifacts","screenshots","home-1440.png"),fullPage:true});
    }
  }
  await browser.close();
  browser=null;
  console.log(JSON.stringify({widths:[320,375,768,1024,1440],routes:routes.length,navigations:routes.length*5,careersConfigured:Boolean(careersConfig.appsScriptUrl),errors},null,2));
  if(errors.length)process.exitCode=1;
} finally {
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
