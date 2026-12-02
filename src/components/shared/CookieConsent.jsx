"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useLocale } from "./LocaleProvider";

const KEY = "sail-cookie-consent";
const VERSION = 1;
const LIFETIME = 180 * 24 * 60 * 60 * 1000;
const denied = { analytics: false, marketing: false };
const value = (allowed) => allowed ? "granted" : "denied";

function readChoice() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.version === VERSION && saved.expires > Date.now() &&
        typeof saved.analytics === "boolean" && typeof saved.marketing === "boolean") {
      return { analytics: saved.analytics, marketing: saved.marketing };
    }
  } catch {
    // Storage may be unavailable in private browsing.
  }
  return null;
}

function clearDeniedCookies(choice) {
  const analyticsCookies = /^(_ga(?:_[A-Z0-9]+)?|_gid|_gat(?:_[A-Za-z0-9_-]+)?)$/;
  const marketingCookies = /^(_fbp|_fbc|_gcl_[A-Za-z0-9_-]+)$/;
  const hostname = window.location.hostname;
  const domains = ["", hostname];
  if (hostname.endsWith(".sail-ksa.com")) domains.push("sail-ksa.com");

  for (const cookie of document.cookie.split(";")) {
    const name = cookie.trim().split("=")[0];
    const deniedAnalytics = !choice.analytics && analyticsCookies.test(name);
    const deniedMarketing = !choice.marketing && marketingCookies.test(name);
    if (!deniedAnalytics && !deniedMarketing) continue;

    for (const domain of domains) {
      const scope = domain ? `; Domain=${domain}` : "";
      document.cookie = `${name}=; Max-Age=0; Path=/${scope}`;
    }
  }
}
function applyChoice(choice) {
  const previous = window.sailTrackingConsent;
  window.sailTrackingConsent = choice;
  const layer = window.dataLayer ||= [];

  window.gtag("consent", "update", {
    analytics_storage: value(choice.analytics),
    ad_storage: value(choice.marketing),
    ad_user_data: value(choice.marketing),
    ad_personalization: value(choice.marketing),
  });

  const container = document.getElementById("sail-gtm");
  if (previous?.marketing && !choice.marketing) {
    window.fbq?.("consent", "revoke");
  }
  if (container && ((previous?.analytics && !choice.analytics) ||
                    (previous?.marketing && !choice.marketing))) {
    clearDeniedCookies(choice);
    // Discard vendor scripts already running under the previous permission.
    window.location.reload();
    return false;
  }

  clearDeniedCookies(choice);

  if (!container && (choice.analytics || choice.marketing)) {
    layer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    const script = document.createElement("script");
    script.id = "sail-gtm";
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtm.js?id=GTM-N4BCQL7B";
    document.head.append(script);
  }

  layer.push({
    event: "sail_consent_update",
    analytics_consent: value(choice.analytics),
    marketing_consent: value(choice.marketing),
  });
  return true;
}

const button = "min-h-11 rounded-full border border-white/30 px-4 py-2 text-sm font-semibold hover:border-orange focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange";

export function CookieSettingsButton({ isArabic }) {
  return (
    <button type="button" className="link-line min-h-11 text-sm text-white/80 hover:text-orange"
      onClick={() => window.dispatchEvent(new Event("sail-cookie-settings"))}>
      {isArabic ? "إعدادات الكوكيز" : "Cookie Settings"}
    </button>
  );
}

export default function CookieConsent() {
  const { isRTL, x } = useLocale();
  const pathname = usePathname();
  const [choice, setChoice] = useState(null);
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState(denied);
  const dialog = useRef(null);
  const init = useRef(false);
  const page = useRef({ path: null, sent: new Set() });

  useEffect(() => {
    if (!init.current) {
      init.current = true;
      const saved = readChoice();
      applyChoice(saved || denied);
      setChoice(saved);
      setReady(true);
    }

    function sync() {
      const saved = readChoice();
      if (applyChoice(saved || denied)) setChoice(saved);
    }

    function onStorage(event) {
      if (event.key === KEY) sync();
    }

    function open() {
      setDraft(window.sailTrackingConsent || denied);
      if (!dialog.current.open) dialog.current.showModal();
    }

    window.addEventListener("sail-cookie-settings", open);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("sail-cookie-settings", open);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (!pathname || !ready) return;
    // English is served at the root through a locale rewrite.
    const path = window.location.pathname;
    if (page.current.path !== path) page.current = { path, sent: new Set() };
    for (const category of ["analytics", "marketing"]) {
      if (!choice?.[category] || page.current.sent.has(category)) continue;
      page.current.sent.add(category);
      window.dataLayer.push({
        event: `sail_${category}_page_view`,
        page_path: path,
        page_location: window.location.origin + path,
        page_title: document.title,
      });
    }
  }, [choice, pathname, ready]);

  function save(next) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...next, version: VERSION, expires: Date.now() + LIFETIME }));
    } catch {
      // The current document still honors the choice.
    }
    if (applyChoice(next)) setChoice(next);
    dialog.current.close();
  }

  const customize = () => window.dispatchEvent(new Event("sail-cookie-settings"));
  const title = x({ en: "Your cookie choices", ar: "تفضيلات الكوكيز" });

  return (
    <>
      {ready && (
        <section hidden={Boolean(choice)} aria-labelledby="cookie-banner-title" className="sail-consent-banner fixed inset-x-3 bottom-3 z-[180] mx-auto max-h-[85dvh] max-w-4xl overflow-auto rounded-2xl border border-white/20 bg-night p-4 text-white shadow-2xl sm:p-6">
          <h2 id="cookie-banner-title" className="text-lg font-semibold">{title}</h2>
          <p className="my-2 text-sm leading-relaxed text-white/80">
            {x({ en: "We use essential storage to run the site. Choose whether to allow analytics and advertising cookies.", ar: "نستخدم التخزين الضروري لتشغيل الموقع. يمكنك اختيار السماح بكوكيز التحليلات والإعلانات." })}
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <button type="button" className={button} onClick={() => save({ analytics: true, marketing: true })}>{isRTL ? "قبول الكل" : "Accept All"}</button>
            <button type="button" className={button} onClick={() => save(denied)}>{isRTL ? "رفض الكوكيز الاختيارية" : "Reject Optional"}</button>
            <button type="button" className={button} onClick={customize}>{isRTL ? "تخصيص التفضيلات" : "Customize Preferences"}</button>
          </div>
        </section>
      )}
      <dialog ref={dialog} aria-labelledby="cookie-dialog-title" className="sail-consent-dialog fixed inset-0 m-auto max-h-[90dvh] w-[min(34rem,calc(100%-2rem))] max-w-[calc(100%-2rem)] overflow-auto rounded-2xl border border-white/20 bg-night p-5 text-white shadow-2xl backdrop:bg-black/65 sm:p-7">
        <h2 id="cookie-dialog-title" className="text-xl font-semibold">{title}</h2>
        <div className="my-4 divide-y divide-white/15">
          <p className="py-3 text-sm">{isRTL ? "الكوكيز الضرورية · مفعّلة دائمًا" : "Necessary Cookies · Always on"}</p>
          {["analytics", "marketing"].map((category) => (
            <label key={category} className="flex min-h-11 cursor-pointer items-center gap-3 py-3 text-sm">
              <input type="checkbox" className="size-5 accent-orange" checked={draft[category]}
                onChange={(event) => setDraft({ ...draft, [category]: event.target.checked })} />
              {category === "analytics"
                ? x({ en: "Analytics Cookies", ar: "كوكيز التحليلات" })
                : x({ en: "Marketing Cookies", ar: "كوكيز التسويق" })}
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={button} onClick={() => save(draft)}>{isRTL ? "حفظ التفضيلات" : "Save Preferences"}</button>
          <button type="button" className={button} onClick={() => dialog.current.close()}>{isRTL ? "إغلاق" : "Close"}</button>
        </div>
      </dialog>
    </>
  );
}

