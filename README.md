# SAYANJALI NEXUS company website

A multi-page static company and software catalogue for SAYANJALI NEXUS PRIVATE LIMITED, published with GitHub Pages.

## Build requirements

- Node.js 22 or newer (matches the `engines` requirement in `package.json` and the GitHub Actions workflows).
- Run `npm ci` before image processing; the locked Sharp, png-to-ico and SVGO dependencies generate and validate the published brand assets. The static HTML build and metadata validator are Node scripts.
- Generated HTML is committed so GitHub Pages can serve it directly.

## Build and validate

```sh
node scripts/build.mjs
node scripts/validate.mjs
node scripts/validate.mjs --external
```

Optional browser layout check (requires Playwright installed locally):

```sh
npm install --no-save playwright
node scripts/browser-check.mjs
```

## Add a product

1. Review the product repository README, releases, licence file, latest default-branch workflow run and test documentation.
2. Add an entry to `data/products.json` with a clear purpose, stack, features, architecture, limitations, repository, evidence source and verification date.
3. Use a maturity label supported by repository evidence. Production-used requires owner confirmation.
4. Set last push, release, licence and CI fields only when verified. Include a licence only when a licence file exists and GitHub detects it.
5. Add a product-specific meta description between 140 and 160 characters and a title no longer than 60 characters.
6. Add related products only where repository documentation establishes the relationship.
7. Run the build and validator, then inspect the generated page.

## Change the site URL

Change the single `siteUrl` value in `data/site.json`. The builder uses it for canonicals, sitemap URLs, JSON-LD IDs, Open Graph URLs, breadcrumbs and LLM reference files. Rebuild and validate after changing it.

## Structure

- `data/`: company facts, verticals, products, FAQs and repository catalogue.
- `templates/`: shared page template source.
- `scripts/build.mjs`: zero-dependency Node.js static-site generator.
- `scripts/validate.mjs`: offline metadata, links, schema and size checks.
- `assets/`: one stylesheet, one deferred script and brand assets.
- Generated directory-style pages: one `index.html` per route.
- `robots.txt`, `sitemap.xml`, `llms.txt` and `llms-full.txt`: generated from the same data.

## Hosting and limitations

GitHub Pages serves static files only. Contact and demo enquiries compose an email in the visitor's email application. The Careers form is designed to post to the owner-deployed Google Apps Script endpoint and email applications/CVs to the recruitment inbox once the endpoint is configured in data/careers-config.json. With an empty endpoint setting, the page clearly states that online applications are unavailable and directs candidates to the recruitment email; it does not write applications to a site database or spreadsheet. The site has no analytics, tracking scripts or cookies.

The post-merge Actions workflow stages generated HTML, sitemap, robots and LLM text outputs only; it never stages `data/` or other source configuration. Its generated commit uses the GitHub Actions bot identity, which the workflow excludes from its own job to prevent a run loop. If a concurrent manual commit changes source configuration while generation is running, the normal non-fast-forward push is rejected rather than overwriting that commit.

GitHub Pages does not provide a server-side application backend or configurable HTTP security headers. Open-source software remains governed by the licence in each repository. Repository test figures are labelled as README-reported unless independently rerun.


## Careers and application intake

The public recruitment pages are generated from `data/jobs.json`:
- Careers index: `/careers/`
- Individual role pages: `/careers/<job-slug>/`
- Add or update roles in `data/jobs.json`. Each posting must have an ISO `datePosted` and a future ISO `validThrough`; the build fails for missing required JobPosting fields or expired dates.
- The Apps Script URL is configured once in `data/careers-config.json` under `appsScriptUrl`. The production configuration contains the owner-deployed `/exec` URL; keep this as the single source of truth and do not duplicate the endpoint in page or script source.

### Deploy the Google Apps Script email endpoint

Use a browser on Linux, macOS, Windows or Android; these steps do not depend on a particular operating system.

1. Sign in to Google using **careers.sayanjali@gmail.com**.
2. Open [Google Apps Script](https://script.google.com/) and create a **New project**. Keep this project owned by the recruitment mailbox.
3. Open the default `Code.gs`, replace its contents with the complete contents of `careers/Code.gs` from this repository, and save the project.
4. In the Apps Script editor, choose **Deploy → New deployment**.
5. Select the gear icon / deployment type and choose **Web app**.
6. Set **Execute as** to **Me** (the careers mailbox owner).
7. Set **Who has access** to **Anyone**. This is necessary for applicants who are not signed in to Google.
8. Select **Deploy**. Review the requested Gmail permissions and authorize the script while signed in as careers.sayanjali@gmail.com.
9. Copy the deployed Web app URL ending in `/exec`. Do not use the editor's test URL ending in `/dev`.
10. Open `data/careers-config.json` in the GitHub repository editor (or a local text editor) and set or update the `appsScriptUrl` value with the exact deployed `/exec` URL. Keep it as a JSON string; do not add a second endpoint setting elsewhere.
11. Commit the configuration change, then run `node scripts/build.mjs` and `node scripts/validate.mjs`. After GitHub Pages publishes the change, submit a real test application with a small test CV and verify both the recruitment email with its attachment and the candidate acknowledgement.

The browser sends JSON using the simple-request `text/plain;charset=UTF-8` content type to avoid an OPTIONS preflight and sets `redirect: "follow"` for the Content Service redirect to `script.googleusercontent.com`. Apps Script Content Service does not expose a supported way to set arbitrary CORS response headers. Google does not guarantee that every browser/deployment combination will permit JavaScript to read the redirected response. Therefore, **the live form must be tested from the published GitHub Pages origin after deployment**. If the browser reports a CORS/network error, the endpoint may have processed the email even though the page could not read the response; check the recruitment inbox before retrying. The short-lived duplicate guard helps prevent immediate duplicate sends. If CORS blocks response reading consistently, a same-origin server/edge relay or a different form transport is required; do not treat the form as operational until the live test passes.

### Application handling and limitations

- CV formats: PDF, DOC and DOCX; maximum 5 MB. The browser checks the file name/type/size; Apps Script independently checks the declared MIME type, extension, decoded size and file signature.
- The endpoint is public because applicants must not need a Google login. The URL is visible in the public website source and is not a secret or authentication mechanism. Server-side validation, a hidden honeypot, a short-lived hashed-email rate/duplicate guard and Gmail quotas provide basic abuse controls, not strong bot protection.
- Apps Script uses GmailApp. Daily sending quotas and account limits apply and can change. If a quota is exhausted, applications may fail to send; monitor the recruitment mailbox and Apps Script execution status without recording candidate content in logs.
- Apps Script ContentService returns an application-level JSON `ok` value; HTTP status codes cannot reliably represent application errors. The browser must inspect the JSON body.
- The script sends the application and CV to careers.sayanjali@gmail.com and attempts a brief acknowledgement to the applicant. Candidate details are not written to Sheets, Drive, a database, GitHub or application logs. CacheService temporarily stores only a hashed email key for duplicate protection; cache entries expire after ten minutes. Gmail retains the received messages and attachments under the mailbox's normal retention and access controls.
- The application form's direct-email fallback is visible when the endpoint is not configured or cannot be reached. A browser-side network/CORS failure does not prove that the endpoint failed before sending; the form tells candidates to check their inbox and spam folder for an acknowledgement before taking further action, disables immediate retry after ambiguous delivery, and offers the recruitment email. The server-side CacheService duplicate guard blocks repeat submissions from the same email for up to ten minutes after the primary application email is sent.
- The initial opening is a remote, work-from-home freelance contractor role. Compensation is 35% project-based commission on successfully secured projects; there is no fixed monthly salary. The JobPosting schema intentionally has no baseSalary.
- The initial posting date is 7 December 2026 and its review/expiry date is 7 March 2027. Update `datePosted` and `validThrough` in `data/jobs.json` when the opening is renewed or closed. Do not leave expired JobPosting data published. The job URL's sitemap `lastmod` is the page publication/update date (currently 7 December 2026, matching `datePosted`). The sitemap protocol has no `validThrough` field; the 7 March 2027 expiry is represented in the visible job page and JobPosting JSON-LD, not misrepresented as a sitemap modification date.

### Go-live test checklist

Follow these steps in a browser on Linux, macOS, Windows or Android. The operating system does not change the deployment or browser test.

1. Sign in to [Google Apps Script](https://script.google.com/) as **careers.sayanjali@gmail.com**. Create or open the recruitment-owned project, paste the complete contents of `careers/Code.gs` into `Code.gs`, save, choose **Deploy → New deployment → Web app**, set **Execute as: Me** and **Who has access: Anyone**, deploy, and authorize the requested Gmail permissions.
2. Copy the deployed Web app URL ending in `/exec`. In the GitHub repository, edit `data/careers-config.json` and set `appsScriptUrl` to that exact URL. Commit the change and wait for GitHub Pages to publish it.
3. Open the **published GitHub Pages URL** on a phone or computer: `https://shalimoosavi.github.io/SAYANJALI_NEXUS/careers/`. Do not use localhost or a local preview for the delivery test.
4. Submit a test application using a real, non-sensitive PDF CV of less than 5 MB and an email address you can access. Use a clearly identifiable test name/message.
5. Verify in `careers.sayanjali@gmail.com` that the application email arrived, the PDF is attached and opens, and the message's **Reply-To** is the candidate email address.
6. Verify that the candidate receives the automatic acknowledgement. Check the inbox and spam/junk folder.
7. Submit again using the same candidate email within ten minutes. Confirm the server reports a recent duplicate and does not send a second application email. If the browser reports a network/CORS error, check the recruitment inbox and acknowledgement before attempting another submission; do not immediately retry.
8. Try an oversized file (more than 5 MB) and a disallowed file type (for example, `.txt`). Confirm the browser rejects both before sending. The Apps Script endpoint independently validates size, extension, MIME type and file signature.
9. After testing, remove or clearly identify the test application in the recruitment mailbox according to your normal mailbox retention practice. Do not use a real candidate's CV for testing.

The endpoint URL is public in the static website source. The duplicate guard is a short-lived abuse/duplicate control, not authentication or a guarantee against all automated submissions. Gmail and Apps Script quotas apply. Do not announce online applications as operational until this published-site test passes end to end.

### SEO post-deployment checklist

1. Open [Google Search Console](https://search.google.com/search-console/) and verify the GitHub Pages property using the available HTML-tag or DNS method. The site already emits its configured Google verification meta tag; confirm the property is verified in your account.
2. In Search Console, open **Sitemaps**, submit `https://shalimoosavi.github.io/SAYANJALI_NEXUS/sitemap.xml`, and check that Google can fetch it.
3. Use **URL Inspection** for `https://shalimoosavi.github.io/SAYANJALI_NEXUS/careers/` and the individual job URL. Confirm indexing is allowed, then select **Request indexing** for each.
4. Test the Careers page and job page with Google's [Rich Results Test](https://search.google.com/test/rich-results). Review JobPosting fields and any warnings; correct the source data and rebuild rather than editing generated HTML by hand.
5. Create or update the company's Google Business Profile only if the company meets Google's eligibility rules and all business details can be represented accurately. Use the real Hyderabad business location or a permitted service-area setup; do not invent a public address. Add the Careers URL as a website or relevant link where the profile supports it.
6. Add the public Careers URL to the company's LinkedIn page and the GitHub organisation/profile description where those profiles are controlled by the company.
7. Keep the company name, Hyderabad location, recruitment email, role location and commission-only terms consistent across the website and public profiles. The remote role must not be presented as an office-based Hyderabad vacancy.
8. Recheck the sitemap, page canonicals, JobPosting validity dates and live application flow whenever a role changes.

New pages commonly take days to weeks to be crawled and indexed. Search appearance, Google for Jobs eligibility and ranking positions depend on Google's systems and policy checks; **rankings and rich-result display cannot be guaranteed**. Google Search Console indexing, the Rich Results Test, live ranking positions and Google for Jobs eligibility must be checked by the site owner after deployment.

### Careers tests

Run the static generator and validator, then the focused form/backend simulation:

```sh
node scripts/build.mjs
node scripts/validate.mjs
node scripts/test-careers.mjs
# Optional CI-equivalent Lighthouse audit after installing Playwright and Chromium
node scripts/lighthouse-careers.mjs
```

The local test simulates Apps Script services and verifies accepted payload handling, email/attachment composition, acknowledgement attempt, duplicate protection, missing fields, invalid email, wrong file type/signature, honeypot and oversized CV rejection. It tests both the configured production Careers page and an isolated unconfigured page without modifying the production config, including each state's form availability and recruitment email fallback. It also checks ambiguous network/CORS acknowledgement guidance and disabled retry. It does not deploy the Apps Script project or prove real Gmail delivery or browser CORS behaviour.


## Founder image and entity SEO checklist

The founder image is generated in GitHub Actions from the source file in `source-assets/`. The workflow detects its format from the bytes, auto-orients it, removes metadata, creates WebP and JPEG variants, and writes dimensions and byte sizes to `assets/img/founder-image-manifest.json`. The wide and Open Graph variants use a blurred charcoal background canvas when the requested export dimensions exceed the source; the foreground photograph is never enlarged beyond its source dimensions.

After merge and successful GitHub Pages deployment:

1. On Linux, macOS, Windows or Android, open Google Search Console, select the verified site property and submit `https://shalimoosavi.github.io/SAYANJALI_NEXUS/sitemap.xml`.
2. Use URL Inspection to request indexing for `https://shalimoosavi.github.io/SAYANJALI_NEXUS/about/`.
3. Run the About page URL through Google's Rich Results Test and review any reported structured-data issues. Valid markup does not guarantee a rich result.
4. On public profiles you control, use the same real name and the same current photo on GitHub, LinkedIn, the Google Business Profile (if applicable) and other genuine profiles. Link those profiles back to the About page. Do not create profiles or credentials solely for markup.
5. Keep the name, title, company, city and profile links consistent whenever a profile or the website changes; rerun the build and validation workflow.

Image indexing and Knowledge Panels take time and cannot be guaranteed. The site can make the image and founder facts crawlable through visible content, structured data and sitemap references, but Google decides what to index and display.


## Brand and logo SEO checklist

The supplied SAYANJALI NEXUS logo and emblem are published as crawlable image assets. Publication makes them eligible for discovery; it does **not** guarantee display in Google Search, Google Images, a Knowledge Panel or any other search feature. Search engines control indexing and presentation, and changes can take weeks or may never appear.

### After the website deployment

1. Open the live homepage and About page. Confirm the deer-and-leaves emblem appears in the dark header and footer, and the full logo appears on the white About brand card.
2. Open `https://shalimoosavi.github.io/SAYANJALI_NEXUS/sitemap.xml` and confirm the full logo and emblem image URLs are listed with the current page modification date.
3. Open `https://shalimoosavi.github.io/SAYANJALI_NEXUS/robots.txt` and confirm `Allow: /assets/` is present.
4. Open [Google Search Console](https://search.google.com/search-console/), select the verified GitHub Pages property, submit `https://shalimoosavi.github.io/SAYANJALI_NEXUS/sitemap.xml`, and use URL Inspection to request indexing of the homepage.
5. Open Google's [Rich Results Test](https://search.google.com/test/rich-results) and test the homepage and About page. Inspect the Organization entity and confirm `logo` is an ImageObject with the published absolute logo URL, width and height. Resolve structured-data errors in source and regenerate the site; do not hand-edit generated HTML.
6. Use the same official company name, `SAYANJALI NEXUS PRIVATE LIMITED`, and the same approved logo on public profiles controlled by the company. Keep profile URLs factual and do not add unverified social accounts to structured data.

### Linux

Open a terminal and run:

```sh
curl -I https://shalimoosavi.github.io/SAYANJALI_NEXUS/assets/brand/sayanjali-nexus-logo-full-512.png
curl -I https://shalimoosavi.github.io/SAYANJALI_NEXUS/assets/brand/sayanjali-nexus-mark-512.png
curl -I https://shalimoosavi.github.io/SAYANJALI_NEXUS/assets/brand/sayanjali-nexus-og-1200x630.png
```

Each request should return HTTP 200. Then follow the Search Console and Rich Results Test steps above in a browser.

### macOS

Open Terminal and run the same three `curl -I` commands shown in the Linux section. Open the sitemap, Search Console and Rich Results Test in Safari or another current browser.

### Windows

Open PowerShell and run:

```powershell
$urls = @(
  "https://shalimoosavi.github.io/SAYANJALI_NEXUS/assets/brand/sayanjali-nexus-logo-full-512.png",
  "https://shalimoosavi.github.io/SAYANJALI_NEXUS/assets/brand/sayanjali-nexus-mark-512.png",
  "https://shalimoosavi.github.io/SAYANJALI_NEXUS/assets/brand/sayanjali-nexus-og-1200x630.png"
)
foreach ($url in $urls) {
  (Invoke-WebRequest -Method Head -Uri $url).StatusCode
}
```

Each result should be `200`. Complete the Search Console and Rich Results Test steps in a browser.

### Android

Open the live site in Chrome and check the homepage, About page, sitemap and robots file. If Termux is installed, run the Linux `curl -I` commands there; otherwise use the browser to open each asset URL and confirm it loads. Complete Search Console and Rich Results Test in Chrome using the desktop site option if a control is not visible on the mobile layout.

### Profile consistency

- **GitHub:** update the company-controlled profile or organization presentation with the exact company name and approved full logo or emblem.
- **LinkedIn:** use the same name and approved logo on the company page controlled by SAYANJALI NEXUS.
- **Google Business Profile:** only create or update a profile if the company meets Google's current eligibility rules. Use accurate business details and the same approved logo; do not invent a street address or create a profile solely to influence search appearance.

Recheck Search Console's sitemap and URL Inspection reports periodically. The logo URLs and Organization markup are crawlable and eligible for consideration, but no search appearance, image indexing, rich result, or Knowledge Panel can be promised.


### Asset build decisions recorded by CI

- The CI manifest records 15 generated transparent raster variants, the three-frame 16/32/48 favicon, and the supplied 1200×630 Open Graph PNG.
- All generated logo, emblem, app-icon and Apple-touch-icon outputs meet the 150 KB budget.
- The supplied Open Graph PNG is **248,425 bytes** and is copied byte-for-byte as requested. It is intentionally exempt from the 150 KB optimization budget because recompressing it would violate the requirement to publish the supplied file unchanged.
- SVGO reduced the supplied mark SVG to **165,262 bytes**, still above the 40 KB publishing threshold. The optimized mark SVG is therefore not shipped. The traced full-logo SVG is also not used on the website.
- The original supplied files remain under `source-assets/` for provenance; the Pages artifact excludes that directory.

## Localization

The locale registry and translation runtime live in `scripts/i18n.mjs`; locale source bundles live in `data/i18n/`. English (`en-IN`, default) retains the existing public URLs. Brazilian Portuguese (`pt-BR`) is published under `/pt-br/`. Spanish (`es`), French (`fr`), German (`de`), Urdu (`ur`), Hindi (`hi`) and Telugu (`te`) are not published. Their presence in the registry does not imply complete translation or release readiness.

Translations are machine-drafted and have not received documented native-language review. Missing translation keys are errors; the runtime does not fall back to English. Run `npm run test:i18n` for locale lookup, route parsing, source parity and strict key handling. Localized HTML is generated by the build, not maintained as source. The i18n workflow builds main separately and compares English pages and SEO outputs against the branch, excluding the language selector, hreflang, the 404 localization script and templates; the sitemap comparison excludes Portuguese entries and their alternate annotations. Review the workflow results before release.
