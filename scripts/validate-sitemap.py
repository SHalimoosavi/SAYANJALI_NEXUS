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
about = next((u for u in urls if (u.findtext("sm:loc", namespaces=ns) or "").endswith("/founder-team/")), None)
if about is None:
    raise SystemExit("Team page URL missing from sitemap")
if about.findtext("sm:lastmod", namespaces=ns) != site["verifiedDate"]:
    raise SystemExit("Team sitemap lastmod does not match site verifiedDate")
home = next((u for u in urls if (u.findtext("sm:loc", namespaces=ns) or "").rstrip("/").endswith("SAYANJALI_NEXUS")), None)
if home is None:
    raise SystemExit("Homepage URL missing from sitemap")
if home.findtext("sm:lastmod", namespaces=ns) != site["verifiedDate"]:
    raise SystemExit("Homepage sitemap lastmod does not match site verifiedDate")
brand_images = home.findall("image:image", ns)
if len(brand_images) != 2:
    raise SystemExit("Expected full logo and deer-and-leaves emblem image entries on homepage")
for image in brand_images:
    loc = image.findtext("image:loc", namespaces=ns)
    if not loc or not loc.startswith("https://shalimoosavi.github.io/SAYANJALI_NEXUS/assets/brand/"):
        raise SystemExit("Invalid or non-absolute brand image URL: " + str(loc))
    if not image.findtext("image:caption", namespaces=ns):
        raise SystemExit("Brand image sitemap caption missing")
images = about.findall("image:image", ns)
if len(images) < 3:
    raise SystemExit("Expected 507px square, 400px square and Open Graph founder image entries")
for image in images:
    loc = image.findtext("image:loc", namespaces=ns)
    if not loc or not loc.startswith("https://shalimoosavi.github.io/SAYANJALI_NEXUS/assets/img/"):
        raise SystemExit("Invalid or non-absolute founder image URL: " + str(loc))
    if not image.findtext("image:caption", namespaces=ns):
        raise SystemExit("Founder image sitemap caption missing")
print("Image sitemap XML valid; homepage lastmod and", len(brand_images), "brand images verified; Team lastmod and", len(images), "founder image entries verified.")

hyder = next((u for u in urls if (u.findtext("sm:loc", namespaces=ns) or "").endswith("/founder-team/hyder-ali-khan/")), None)
if hyder is None or hyder.findtext("sm:lastmod", namespaces=ns) != site["verifiedDate"]:
    raise SystemExit("Hyder profile sitemap or lastmod missing")
if not any((i.findtext("image:loc", namespaces=ns) or "").endswith(".jpg") for i in hyder.findall("image:image", ns)):
    raise SystemExit("Hyder profile image missing")
