import fs from "node:fs";
import path from "node:path";

export const LOCALE_REGISTRY = Object.freeze({
  "en-IN": { prefix: "", direction: "ltr", published: true, label: "English" },
  "pt-BR": { prefix: "pt-br", direction: "ltr", published: true, label: "Português (Brasil)" },
  "es": { prefix: "es", direction: "ltr", published: false, label: "Español" },
  "fr": { prefix: "fr", direction: "ltr", published: false, label: "Français" },
  "de": { prefix: "de", direction: "ltr", published: false, label: "Deutsch" },
  "ar": { prefix: "ar", direction: "rtl", published: false, label: "العربية" },
  "ur": { prefix: "ur", direction: "rtl", published: false, label: "اردو" },
  "hi": { prefix: "hi", direction: "ltr", published: false, label: "हिन्दी" },
  "te": { prefix: "te", direction: "ltr", published: false, label: "తెలుగు" }
});

export function loadLocale(root, locale = "en-IN") {
  if (!Object.hasOwn(LOCALE_REGISTRY, locale)) throw new Error("Unsupported locale: " + locale);
  const file = path.join(root, "data/i18n", locale + ".json");
  let bundle;
  try { bundle = JSON.parse(fs.readFileSync(file, "utf8")); }
  catch (error) { throw new Error("Cannot load locale " + locale + " from " + file + ": " + error.message); }
  if (bundle.locale !== locale || bundle.direction !== LOCALE_REGISTRY[locale].direction || typeof bundle.languageName !== "string" || !bundle.languageName.trim() || !bundle.strings || typeof bundle.strings !== "object" || Array.isArray(bundle.strings)) {
    throw new Error("Invalid locale bundle metadata or strings object: " + locale);
  }
  if (locale !== "en-IN" && (LOCALE_REGISTRY[locale].published || LOCALE_REGISTRY[locale].complete === true)) assertLocaleParity(loadLocale(root, "en-IN"), bundle);
  // Unpublished previews may be partial; retain English only as a visible scaffold.
  if (!LOCALE_REGISTRY[locale].published && LOCALE_REGISTRY[locale].complete !== true) bundle.previewFallback = loadLocale(root, "en-IN").strings;
  return bundle;
}

export function translate(bundle, key, values = {}) {
  if (!Object.hasOwn(bundle.strings, key) && !Object.hasOwn(bundle.previewFallback || {}, key)) throw new Error("Missing translation key [" + bundle.locale + "]: " + key);
  let value = Object.hasOwn(bundle.strings, key) ? bundle.strings[key] : bundle.previewFallback[key];
  if (typeof value !== "string" || !value.trim()) throw new Error("Empty or non-string translation [" + bundle.locale + "]: " + key);
  value = value.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, name) => {
    if (!Object.hasOwn(values, name)) throw new Error("Missing interpolation value {" + name + "} for " + key);
    return String(values[name]);
  });
  return value;
}

export function localeForPath(pathname) {
  const first = String(pathname || "/").split("/").filter(Boolean)[0] || "";
  for (const [locale, config] of Object.entries(LOCALE_REGISTRY)) {
    if (config.prefix && config.prefix === first) return locale;
  }
  return "en-IN";
}

export function localizedPath(locale, pathname) {
  const config = LOCALE_REGISTRY[locale];
  if (!config) throw new Error("Unsupported locale: " + locale);
  if (!config.published && locale !== "en-IN") throw new Error("Locale is not complete and cannot be published: " + locale);
  const clean = "/" + String(pathname || "/").replace(/^\/+/, "");
  if (locale === "en-IN") return clean;
  return "/" + config.prefix + (clean === "/" ? "/" : clean);
}

export function assertLocaleParity(source, target) {
  const sourceKeys = Object.keys(source.strings).sort();
  const targetKeys = Object.keys(target.strings).sort();
  const isLocaleSpecificContentKey = key => key.startsWith("product.") || key.startsWith("productVertical.") || key.startsWith("localized.") || key.startsWith("meta.generic.");
  const missing = sourceKeys.filter(key => !isLocaleSpecificContentKey(key) && !Object.hasOwn(target.strings, key));
  const extra = targetKeys.filter(key => !isLocaleSpecificContentKey(key) && !Object.hasOwn(source.strings, key));
  const empty = targetKeys.filter(key => typeof target.strings[key] !== "string" || !target.strings[key].trim());
  const placeholders = key => [...String(source.strings[key] || "").matchAll(/{([a-zA-Z0-9_]+)}/g)].map(match => match[1]).sort().join(",");
  const placeholderMismatch = sourceKeys.filter(key => !isLocaleSpecificContentKey(key) && Object.hasOwn(target.strings, key) && placeholders(key) !== [...String(target.strings[key] || "").matchAll(/{([a-zA-Z0-9_]+)}/g)].map(match => match[1]).sort().join(","));
  if (missing.length || extra.length || empty.length || placeholderMismatch.length) {
    throw new Error("Locale " + target.locale + " is incomplete. Missing: " + missing.join(", ") + "; extra: " + extra.join(", ") + "; empty: " + empty.join(", ") + "; placeholder mismatch: " + placeholderMismatch.join(", "));
  }
}
