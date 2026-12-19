# Team photos

Put approved originals in `source-assets/team/` using lowercase hyphenated names, e.g. `hyder-ali-khan.png`. Use at least 1000 px width, a plain background, head and shoulders, and a consistent camera distance and framing. Do not retouch faces or clothing. Source files are excluded from Pages.

For a person without a photo, set only their `source` field in `data/team.json` to the relative path (for example `source-assets/team/hyder-ali-khan.png`). A null source renders the initials panel. The default crop is the centered square; existing crop and objectPosition fields can be adjusted if necessary.

Run `npm ci`, `npm run images:process`, then `node scripts/build.mjs`. The team processor generates 480 and 960 px square AVIF, WebP and JPEG files and updates the team manifest. The founder retains source transparency; other genuinely transparent sources are composited onto #F2F4F7. Review the output and CI fidelity and browser artifacts before merging.
