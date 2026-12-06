# SAYANJALI NEXUS company website

A multi-page static company and software catalogue for SAYANJALI NEXUS PRIVATE LIMITED, published with GitHub Pages.

## Build requirements

- Node.js 18 or newer.
- No npm packages are required for the build or static validation scripts.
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

GitHub Pages serves static files only. Contact and demo enquiries compose an email in the visitor's email application. The Careers form posts to the owner-deployed Google Apps Script endpoint and emails applications/CVs to the recruitment inbox; it does not write applications to a site database or spreadsheet. The site has no analytics, tracking scripts or cookies.

GitHub Pages does not provide a server-side application backend or configurable HTTP security headers. Open-source software remains governed by the licence in each repository. Repository test figures are labelled as README-reported unless independently rerun.


## Careers and application intake

The public recruitment pages are generated from `data/jobs.json`:
- Careers index: `/careers/`
- Individual role pages: `/careers/<job-slug>/`
- Add or update roles in `data/jobs.json`. Each posting must have an ISO `datePosted` and a future ISO `validThrough`; the build fails for missing required JobPosting fields or expired dates.
- The Apps Script URL is configured once in `data/careers-config.json` under `appsScriptUrl`. It is intentionally empty until the owner deploys the script.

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
10. Open `data/careers-config.json` in the GitHub repository editor (or a local text editor) and replace the empty `appsScriptUrl` value with the exact deployed `/exec` URL. Keep it as a JSON string; do not add a second endpoint setting elsewhere.
11. Commit the configuration change, then run `node scripts/build.mjs` and `node scripts/validate.mjs`. After GitHub Pages publishes the change, submit a real test application with a small test CV and verify both the recruitment email with its attachment and the candidate acknowledgement.

The browser sends JSON using the simple-request `text/plain;charset=UTF-8` content type to avoid an OPTIONS preflight and sets `redirect: "follow"` for the Content Service redirect to `script.googleusercontent.com`. Apps Script Content Service does not expose a supported way to set arbitrary CORS response headers. Google does not guarantee that every browser/deployment combination will permit JavaScript to read the redirected response. Therefore, **the live form must be tested from the published GitHub Pages origin after deployment**. If the browser reports a CORS/network error, the endpoint may have processed the email even though the page could not read the response; check the recruitment inbox before retrying. The short-lived duplicate guard helps prevent immediate duplicate sends. If CORS blocks response reading consistently, a same-origin server/edge relay or a different form transport is required; do not treat the form as operational until the live test passes.

### Application handling and limitations

- CV formats: PDF, DOC and DOCX; maximum 5 MB. The browser checks the file name/type/size; Apps Script independently checks the declared MIME type, extension, decoded size and file signature.
- The endpoint is public because applicants must not need a Google login. The URL is visible in the public website source and is not a secret or authentication mechanism. Server-side validation, a hidden honeypot, a short-lived hashed-email rate/duplicate guard and Gmail quotas provide basic abuse controls, not strong bot protection.
- Apps Script uses GmailApp. Daily sending quotas and account limits apply and can change. If a quota is exhausted, applications may fail to send; monitor the recruitment mailbox and Apps Script execution status without recording candidate content in logs.
- Apps Script ContentService returns an application-level JSON `ok` value; HTTP status codes cannot reliably represent application errors. The browser must inspect the JSON body.
- The script sends the application and CV to careers.sayanjali@gmail.com and attempts a brief acknowledgement to the applicant. Candidate details are not written to Sheets, Drive, a database, GitHub or application logs. CacheService temporarily stores only a hashed email key for duplicate protection; cache entries expire after ten minutes. Gmail retains the received messages and attachments under the mailbox's normal retention and access controls.
- The application form's direct-email fallback is available when the endpoint is not configured or cannot be reached. A browser-side failure does not prove that the endpoint failed before sending; check the inbox before resubmitting.
- The initial opening is a remote, work-from-home freelance contractor role. Compensation is 35% project-based commission on successfully secured projects; there is no fixed monthly salary. The JobPosting schema intentionally has no baseSalary.
- The initial posting date is 7 December 2026 and its review/expiry date is 7 March 2027. Update `datePosted` and `validThrough` in `data/jobs.json` when the opening is renewed or closed. Do not leave expired JobPosting data published.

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

The local test simulates Apps Script services and verifies accepted payload handling, email/attachment composition, acknowledgement attempt, duplicate protection, missing fields, invalid email, wrong file type/signature, honeypot and oversized CV rejection. It does not deploy the Apps Script project or prove real Gmail delivery or browser CORS behaviour.
