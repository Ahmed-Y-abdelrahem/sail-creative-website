
"use client";

import { useState } from "react";
import { useLocale } from "@/components/shared/LocaleProvider";
import { careersContent } from "@/lib/careers-content";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  area: "",
  portfolio: "",
  about: "",
};

function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-white/85">
        {label}
      </span>

      {children}

      {hint && (
        <span className="mt-2 block text-xs leading-6 text-white/55">
          {hint}
        </span>
      )}
    </label>
  );
}

const inputClass =
  "min-h-12 w-full rounded-xl border border-white/15 bg-white/[0.045] px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#FF6A1F] focus:ring-2 focus:ring-[#FF6A1F]/20";

export default function CareersPage() {
  const { isRTL } = useLocale();
  const locale = isRTL ? "ar" : "en";
  return <CareersForm key={locale} locale={locale} />;
}

function CareersForm({ locale }) {
  const isRTL = locale === "ar";
  const c = careersContent[locale];
  const [type, setType] = useState("career");
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setMessage("");
    setError("");
  };

  const changeType = (value) => {
    setType(value);
    setMessage("");
    setError("");
  };

  const submitApplication = async (event) => {
    event.preventDefault();
    if (sending) return;
    if (!form.name.trim() || !form.phone.trim() || !form.email.trim() || !form.area) {
      setError(c.required);
      return;
    }
    setSending(true);
    setMessage("");
    setError("");

    try {
      const payload = new FormData();
      payload.set("access_key", "1125f56c-6518-4059-9370-5a836ec57b13");
      payload.set("subject", `${c.messageHeading} — ${c[type]}`);
      payload.set("from_name", "SAIL Creative Solutions");
      payload.set("name", form.name.trim());
      payload.set("email", form.email.trim());
      payload.set("message", [
        `${c.typeLabel}: ${c[type]}`,
        `${c.phone}: ${form.phone.trim()}`,
        `${c.area}: ${c.areas[Number(form.area)]}`,
        form.portfolio.trim() && `${c.portfolio}: ${form.portfolio.trim()}`,
        form.about.trim() && `${c.about}: ${form.about.trim()}`,
      ].filter(Boolean).join("\n"));

      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { Accept: "application/json" },
        body: payload,
        signal: AbortSignal.timeout(15000),
      });
      if (response.status === 429) {
        setError(c.rateLimited);
        return;
      }

      const result = await response.json();
      if (!response.ok || result.success !== true) {
        setError(c.submitError);
        return;
      }

      setForm(initialForm);
      setMessage(c.submitted);
    } catch {
      setError(c.submitError);
    } finally {
      setSending(false);
    }
  };

  return (
    <main
      dir={isRTL ? "rtl" : "ltr"}
      className="min-h-screen bg-[#101C2A] text-white"
    >
      {/* HERO */}
      <section className="relative overflow-hidden px-[var(--pad)] pb-20 pt-36 sm:pt-44">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 80% 20%, rgba(255,106,31,.11), transparent 42%), radial-gradient(ellipse at 10% 85%, rgba(0,133,132,.18), transparent 48%)",
          }}
        />

        <div className="relative mx-auto max-w-[1440px]">
          <div className="mb-8 flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-[#FF6A1F]" />

            <span className="text-xs font-semibold uppercase tracking-[0.15em] text-[#FF985F]">
              {c.eyebrow}
            </span>
          </div>

          <h1 className="display max-w-4xl page-heading leading-[1.08] tracking-[-0.04em]">
            {c.title}
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-[2] text-white/65 sm:text-lg">
            {c.description}
          </p>

          <div className="mt-12 grid gap-4 sm:grid-cols-2">
            {[
              {
                id: "career",
                title: c.career,
                description: c.careerDescription,
                number: "01",
              },
              {
                id: "internship",
                title: c.internship,
                description: c.internshipDescription,
                number: "02",
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={sending}
                onClick={() => changeType(item.id)}
                aria-pressed={type === item.id}
                className={`min-h-[150px] rounded-2xl border p-6 text-start transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A1F] ${
                  type === item.id
                    ? "border-[#FF6A1F] bg-[#FF6A1F]/10"
                    : "border-white/15 bg-white/[0.035] hover:border-white/40"
                }`}
              >
                <span className="text-xs text-[#FF985F]">
                  {item.number}
                </span>

                <h2 className="mt-4 text-2xl font-semibold">
                  {item.title}
                </h2>

                <p className="mt-3 text-sm leading-7 text-white/60">
                  {item.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* AREAS */}
      <section className="border-y border-white/10 bg-[#0D1B25] px-[var(--pad)] py-20">
        <div className="mx-auto max-w-[1440px]">
          <h2 className="display section-heading">
            {c.fieldsTitle}
          </h2>

          <p className="mt-4 max-w-2xl text-sm leading-8 text-white/60">
            {c.fieldsDescription}
          </p>

          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {c.areas.map((area, index) => (
              <div
                key={index}
                className="flex min-h-[125px] flex-col justify-between rounded-xl border border-white/10 bg-white/[0.035] p-5"
              >
                <span className="text-xs text-[#FF874A]">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <h3 className="mt-5 text-sm font-medium leading-6">
                  {area}
                </h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* APPLICATION */}
      <section
        id="apply"
        className="scroll-mt-24 px-[var(--pad)] py-20 sm:py-28"
      >
        <div className="mx-auto grid max-w-[1440px] gap-12 lg:grid-cols-[0.75fr_1.25fr]">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.15em] text-[#FF985F]">
              {isRTL ? "سيل / التقديم" : "SAIL / APPLY"}
            </span>

            <h2 className="display mt-5 section-heading leading-[1.15]">
              {c.formTitle}
            </h2>

            <p className="mt-5 max-w-md text-sm leading-8 text-white/65">
              {c.formDescription}
            </p>

            <p className="mt-8 max-w-md border-s-2 border-[#FF6A1F] ps-4 text-xs leading-7 text-white/55">
              {c.note}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#172837] p-5 sm:p-8">
            <form
              onSubmit={submitApplication}
              className="space-y-5"
            >
              <fieldset disabled={sending} className="space-y-5">
                <fieldset>
                  <legend className="mb-3 text-sm font-medium">
                    {c.typeLabel}
                  </legend>

                  <div className="flex flex-wrap gap-3">
                    {[
                      ["career", c.career],
                      ["internship", c.internship],
                    ].map(([value, label]) => (
                      <label
                        key={value}
                        className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm ${
                          type === value
                            ? "border-[#FF6A1F] bg-[#FF6A1F]/10"
                            : "border-white/20"
                        }`}
                      >
                        <input
                          type="radio"
                          name="application-type"
                          value={value}
                          checked={type === value}
                          onChange={() => changeType(value)}
                          className="accent-[#FF6A1F]"
                        />

                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label={c.name}>
                    <input
                      className={inputClass}
                      required
                      maxLength={150}
                      autoComplete="name"
                      value={form.name}
                      onChange={(event) =>
                        update("name", event.target.value)
                      }
                    />
                  </Field>

                  <Field label={c.email}>
                    <input
                      className={inputClass}
                      required
                      type="email"
                      maxLength={200}
                      autoComplete="email"
                      dir="ltr"
                      value={form.email}
                      onChange={(event) =>
                        update("email", event.target.value)
                      }
                    />
                  </Field>

                  <Field label={c.phone}>
                    <input
                      className={inputClass}
                      required
                      type="tel"
                      maxLength={50}
                      autoComplete="tel"
                      dir="ltr"
                      value={form.phone}
                      onChange={(event) =>
                        update("phone", event.target.value)
                      }
                    />
                  </Field>

                  <Field label={c.area}>
                    <select
                      className={inputClass}
                      required
                      value={form.area}
                      onChange={(event) =>
                        update("area", event.target.value)
                      }
                    >
                      <option
                        value=""
                        className="bg-[#172837]"
                      >
                        {c.choose}
                      </option>

                      {c.areas.map((area, index) => (
                        <option
                          key={index}
                          value={String(index)}
                          className="bg-[#172837]"
                        >
                          {area}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                <Field
                  label={c.portfolio}
                  hint={c.portfolioHint}
                >
                  <input
                    className={inputClass}
                    type="url"
                    placeholder="https://"
                    maxLength={1000}
                    dir="ltr"
                    value={form.portfolio}
                    onChange={(event) =>
                      update("portfolio", event.target.value)
                    }
                  />
                </Field>

                <Field label={c.about}>
                  <textarea
                    className={`${inputClass} min-h-[145px] resize-y`}
                    rows={5}
                    maxLength={5000}
                    placeholder={c.aboutPlaceholder}
                    value={form.about}
                    onChange={(event) =>
                      update("about", event.target.value)
                    }
                  />
                </Field>

              </fieldset>

              <p role="status" className="text-sm text-white/85 empty:hidden">{message}</p>

              {error && (
                <p
                  role="alert"
                  className="text-sm text-[#FFB28C]"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={sending}
                className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[#FF6A1F] px-6 py-3 text-sm font-semibold text-[#101C2A] transition-colors hover:bg-[#FF874A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {sending ? c.sending : c.submit}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <div className="border-t border-white/10 px-[var(--pad)] py-10 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-white/45">
          {c.footer}
        </p>
      </div>
    </main>
  );
}
