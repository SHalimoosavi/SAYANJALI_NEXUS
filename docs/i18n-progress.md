# Multilingual website implementation progress

Last verified source branch: `main`
Last verified source commit: `c132a35dfca52e695a270b402e91cf1f3374ad92`
Working branch: `feat/multilingual-website`

## Scope and release order

- Stage 1: Brazilian Portuguese (`pt-BR`), Spanish (`es`), French (`fr`), German (`de`).
- Stage 2 (approved, but sequenced after Stage 1): Urdu (`ur`), Hindi (`hi`), Telugu (`te`) on separate branch `feat/multilingual-stage-2`.
- English (`en-IN`) remains the default and all existing English URLs must remain unchanged.
- Stage 1 branch must be completed and reviewed before Stage 2 begins. Do not merge or deploy from this work.

## Verified baseline

- Main commit: `c132a35dfca52e695a270b402e91cf1f3374ad92`.
- Node.js engine requirement: >=22.
- Primary generator: `scripts/build.mjs`.
- Additional generators invoked by the primary build: `scripts/careers-build.mjs` and `scripts/global-operations-pages.mjs`.
- Artwork generation invoked by the build: `scripts/build-global-operations-artwork.mjs`.
- Shared template: `templates/page.html`.
- Shared stylesheet/script: `assets/site.css`, `assets/site.js`.
- Careers client script: `assets/careers.js`; backend endpoint source: `careers/Code.gs`.
- Content sources: `data/*.json`.
- Hosting base: `/SAYANJALI_NEXUS/`.
- Public route inventory: 55 primary generated routes (28 `data/site.json` routes + 26 product routes + 1 individual job route), plus the standalone `404.html` and `docs/index.html`.
- Careers payload currently uses stable field names and option values; endpoint and payload must not change.

## Route inventory

### Configured routes (28)

`/`, `/about/`, `/products/`, `/ecosystem/`, `/blockchain/`, `/syj-token/`, `/open-source/`, `/docs/`, `/engineering/`, `/roadmap/`, `/changelog/`, `/faq/`, `/contact/`, `/press/`, `/privacy/`, `/terms/`, `/security/`, `/careers/`, `/global-operations/`, `/global-operations/data-entry-processing/`, `/global-operations/virtual-assistance/`, `/global-operations/lead-generation/`, `/global-operations/email-chat-support/`, `/global-operations/voice-call-centre/`, `/global-operations/crm-management/`, `/global-operations/accounting-documentation/`, `/global-operations/it-technical-support/`, `/founder-team/hyder-ali-khan/`.

### Product routes (26)

`/products/nexusintel-ai/`, `/products/sayanjali-blockchain/`, `/products/syj-opentrade-logic/`, `/products/syj-aegis/`, `/products/syj-edgemind/`, `/products/syj-llm/`, `/products/syj-deploy/`, `/products/syj-launchpad/`, `/products/syj-hcm/`, `/products/devxchange/`, `/products/syj-video-forge/`, `/products/syj-gridsync-os/`, `/products/syj-talentflow-cli/`, `/products/syj-leadforge/`, `/products/syj-quickstock-sync/`, `/products/syj-mail-intelligence-ai/`, `/products/syj-gst-reconciliation/`, `/products/syj-re-workstation/`, `/products/ai-zara-web-widget/`, `/products/syj-github-optimiser/`, `/products/syj-personality-for-github/`, `/products/syj-calling-crm/`, `/products/syj-os/`, `/products/syj-canvasforge/`, `/products/syj-property-sync/`, `/products/syj-logistics-fabric/`.

### Careers job route (1)

`/careers/remote-freelance-business-development-lead-generation-associate/`.

## Generator and English-copy audit

- `scripts/build.mjs`: main public page rendering, navigation, footer, breadcrumbs, generic section labels, product labels, page content, metadata, JSON-LD, sitemap and LLM text.
- `scripts/careers-build.mjs`: Careers and job pages, navigation/footer, application form labels, notices, validation-facing text, job facts and metadata.
- `scripts/global-operations-pages.mjs`: pillar/service pages, headings, cards, service summaries, CTAs, pricing qualifications and FAQs.
- `templates/page.html`: shared document shell; currently hardcodes `lang="en-IN"`.
- `assets/site.js`: mobile navigation behaviour and other UI strings/labels if present.
- `assets/careers.js`: client-side Careers validation/status messages; visible copy must be localized while keeping the payload contract unchanged.
- `404.html` and `docs/index.html`: standalone pages outside the main generator and require explicit localization strategy.

Hardcoded English outside `data/` is extensive, not limited to shared navigation. Examples verified in generator source include Home, Skip to content, Company, Resources, Policies, Recruitment, Careers, Application form, Full name, Email address, Phone / WhatsApp, City / Country, Relevant experience, Availability, Submit application, Privacy, Facts at a glance, Work location clarification, Current opportunities, Who we support, Engagement models, Five-stage delivery process, Operational safeguards, Start a conversation, Service overview, Related Global Operations services and Discuss this service. Additional English prose exists in page-builder literals and scripts.

## Progress

### Done
- [x] Inspected latest main tree and verified source commit.
- [x] Verified package engine and static build architecture.
- [x] Identified 55 primary generated routes and standalone 404/docs pages.
- [x] Identified all three page generators and supporting artwork generator.
- [x] Confirmed Careers endpoint/payload contract is in `careers/Code.gs` and browser form source; preserve it.
- [x] Created Stage 1 working branch from the verified main commit.

### Remaining
- [ ] Complete source audit of every page generator, JSON source, shared asset and workflow.
- [ ] Design locale registry, translation schema and complete-page publication gate.
- [ ] Extract all translatable UI/content strings without duplicating builders.
- [ ] Draft and review all Stage 1 translations for every route and metadata field.
- [ ] Localize Careers visible copy while preserving all field names, option values, endpoint and payload.
- [ ] Localize standalone 404 and docs pages.
- [ ] Implement language selector, locale-aware links, lang, canonical, hreflang and sitemap.
- [ ] Add strict missing-key, leftover-English, link, SEO and JSON-LD validators.
- [ ] Add mocked Careers form tests.
- [ ] Browser-test every route family in every published locale at 320, 375, 768, 1024 and 1440 px.
- [ ] Run `npm ci`, image processing, build and all existing/new checks.
- [ ] Update README and translation documentation.
- [ ] Produce screenshots, open a draft PR and report CI evidence.
- [ ] Only after Stage 1 is complete, create Stage 2 branch from the reviewed Stage 1 branch and implement Urdu, Hindi and Telugu.

## Blockers and risks

- The build currently mixes content, English interface strings, metadata, JSON-LD and URL generation in one large renderer. Localization must be refactored carefully to avoid changing existing English output.
- Careers has a separate generator and client-side validation messages. A translation must not alter the POST endpoint, payload keys, select option values or backend field names.
- Global Operations content comes from multiple JSON sources and generator literals; all service/legal qualifications must retain their meaning.
- Privacy and Terms translations require a clear statement that the English version prevails.
- The existing standalone 404 and docs landing page are not automatically generated by the main route builder.
- Translation drafts are machine-assisted and require explicit disclosure; no native-language review is claimed.
- Browser tests require Playwright/Chromium availability. Any unavailable test must be reported as not run, never passed.
- Do not publish a locale in selector, sitemap or hreflang until its complete route set passes the completeness gate.

## Test evidence

No implementation tests have been run on this branch yet. Baseline CI has not been represented as a multilingual test result.
