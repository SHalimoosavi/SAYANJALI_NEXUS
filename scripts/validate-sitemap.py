import json
import xml.etree.ElementTree as ET

with open("data/site.json", encoding="utf-8") as handle:
    site = json.load(handle)
root = ET.parse("sitemap.xml").getroot()
ns = {
    "sm": "http://www.sitemaps.org/schemas/sitemap/0.9",
    "image": "http://www.google.com/schemas/sitemap-image/1.1",
}
if root.tag != "{http://www.sitemaps.org/schemas/sitemap/0.9}urlset":
    raise SystemExit("Unexpected sitemap root element or namespace")
urls = root.findall("sm:url", ns)
about = next((u for u in urls if (u.findtext("sm:loc", namespaces=ns) or "").endswith("/about/")), None)
if about is None:
    raise SystemExit("About page URL missing from sitemap")
if about.findtext("sm:lastmod", namespaces=ns) != site["verifiedDate"]:
    raise SystemExit("About sitemap lastmod does not match site verifiedDate")
images = about.findall("image:image", ns)
if len(images) < 3:
    raise SystemExit("Expected 507px square, 400px square and Open Graph founder image entries")
for image in images:
    loc = image.findtext("image:loc", namespaces=ns)
    if not loc or not loc.startswith("https://shalimoosavi.github.io/SAYANJALI_NEXUS/assets/img/"):
        raise SystemExit("Invalid or non-absolute founder image URL: " + str(loc))
    if not image.findtext("image:caption", namespaces=ns):
        raise SystemExit("Founder image sitemap caption missing")
print("Image sitemap XML valid; About lastmod and", len(images), "founder image entries verified.")
