"use client";

import { useRef, useState } from "react";
import { csrfHeadersAsync } from "@/lib/csrf";
import { SITE_CONTACT } from "@/lib/siteContact";
import { useTranslation } from "@/hooks/useTranslation";
import ContactMap from "./ContactMap";
import {
  Mail,
  Phone,
  MapPin,
  Send,
  Clock,
  MessageSquare,
  CheckCircle2,
} from "lucide-react";

const fieldClass =
  "min-h-12 w-full rounded-[var(--yh-radius-md)] border bg-white px-4 text-base text-[var(--yh-ink)] outline-none transition-colors focus:border-[var(--yh-copper)] focus:ring-2 focus:ring-[var(--yh-copper-soft)]";

export default function ContactPageClient() {
  const { t, language } = useTranslation();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const startedAt = useRef(Date.now());

  const hero = t("contactPage.hero") || {};
  const form = t("contactPage.form") || {};
  const info = t("contactPage.info") || {};
  const map = t("contactPage.map") || {};
  const actions = t("contactPage.actions") || {};

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    const formErrors = form?.errors || {};

    if (!formData.name.trim()) newErrors.name = formErrors.nameRequired;
    if (!formData.email.trim()) {
      newErrors.email = formErrors.emailRequired;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = formErrors.emailInvalid;
    }
    if (!formData.subject.trim()) newErrors.subject = formErrors.subjectRequired;
    if (!formData.message.trim()) {
      newErrors.message = formErrors.messageRequired;
    } else if (formData.message.trim().length < 10) {
      newErrors.message = formErrors.messageMinLength;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || !validateForm()) return;

    setIsSubmitting(true);
    setSubmitError("");
    const formErrors = form?.errors || {};

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        credentials: "include",
        headers: await csrfHeadersAsync({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          ...formData,
          locale: language,
          landingPath: typeof window !== "undefined" ? window.location.pathname : undefined,
          website: honeypot,
          startedAt: startedAt.current,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setSent(true);
        setFormData({ name: "", email: "", subject: "", message: "" });
        return;
      }
      if (res.status === 429) {
        setSubmitError(formErrors.rateLimited || "Too many messages. Please try again later.");
      } else if (res.status === 400 && data?.details?.fieldErrors) {
        const fe = {};
        for (const [field, msgs] of Object.entries(data.details.fieldErrors)) fe[field] = msgs?.[0];
        setErrors(fe);
      } else {
        setSubmitError(formErrors.generic || "Something went wrong. Please try again.");
      }
    } catch {
      setSubmitError(formErrors.network || formErrors.generic || "Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setSent(false);
    setSubmitError("");
    startedAt.current = Date.now();
  };

  const address = `${info?.addressLine1 || ""}, ${info?.addressLine2 || ""}`;

  return (
    <div className="bg-[var(--yh-snow)]">
      <section className="border-b border-[var(--yh-line)] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper)]">
            {hero?.badge}
          </p>
          <h1 className="yh-brand mt-3 text-4xl font-bold leading-tight text-[var(--yh-ink)] sm:text-5xl">
            {hero?.heading}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--yh-ink-muted)] sm:text-lg">
            {hero?.description}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a href={SITE_CONTACT.phoneHref} className="yh-cta-primary min-h-11 w-full sm:w-auto">
              <Phone className="h-4 w-4" aria-hidden />
              {actions?.call} {SITE_CONTACT.phone}
            </a>
            <a
              href={SITE_CONTACT.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-white px-5 text-sm font-semibold text-[var(--yh-ink)] hover:bg-[var(--yh-snow)] sm:w-auto"
            >
              <MessageSquare className="h-4 w-4" aria-hidden />
              {actions?.whatsapp}
            </a>
            <a
              href={`mailto:${SITE_CONTACT.email}`}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-white px-5 text-sm font-semibold text-[var(--yh-ink)] hover:bg-[var(--yh-snow)] sm:w-auto"
            >
              <Mail className="h-4 w-4" aria-hidden />
              {actions?.email}
            </a>
          </div>
        </div>
      </section>

      <section className="py-8 sm:py-12">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start lg:px-8">
          <div className="rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-5 sm:p-7">
            <h2 className="yh-brand text-2xl font-bold text-[var(--yh-ink)]">{form?.title}</h2>

            {sent ? (
              <div className="py-10 text-center" role="status" aria-live="polite">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--yh-copper-soft)] text-[var(--yh-copper-deep)]">
                  <CheckCircle2 className="h-7 w-7" aria-hidden />
                </div>
                <p className="text-lg font-semibold text-[var(--yh-ink)]">{form?.success}</p>
                <button
                  type="button"
                  onClick={resetForm}
                  className="mt-5 text-sm font-semibold text-[var(--yh-copper-deep)] underline underline-offset-4"
                >
                  {form?.sendAnother || "Send another message"}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="relative mt-6 space-y-5" noValidate>
                <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                  <label htmlFor="website">Website</label>
                  <input
                    type="text"
                    id="website"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <Field
                  id="name"
                  label={form?.fields?.name}
                  error={errors.name}
                >
                  <input
                    type="text"
                    id="name"
                    name="name"
                    autoComplete="name"
                    maxLength={120}
                    value={formData.name}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "name-error" : undefined}
                    className={`${fieldClass} ${errors.name ? "border-red-400" : "border-[var(--yh-line)]"}`}
                    placeholder={form?.placeholders?.name}
                  />
                </Field>

                <Field id="email" label={form?.fields?.email} error={errors.email}>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    autoComplete="email"
                    inputMode="email"
                    maxLength={200}
                    value={formData.email}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "email-error" : undefined}
                    className={`${fieldClass} ${errors.email ? "border-red-400" : "border-[var(--yh-line)]"}`}
                    placeholder={form?.placeholders?.email}
                  />
                </Field>

                <Field id="subject" label={form?.fields?.subject} error={errors.subject}>
                  <input
                    type="text"
                    id="subject"
                    name="subject"
                    maxLength={200}
                    value={formData.subject}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.subject)}
                    aria-describedby={errors.subject ? "subject-error" : undefined}
                    className={`${fieldClass} ${errors.subject ? "border-red-400" : "border-[var(--yh-line)]"}`}
                    placeholder={form?.placeholders?.subject}
                  />
                </Field>

                <Field id="message" label={form?.fields?.message} error={errors.message}>
                  <textarea
                    id="message"
                    name="message"
                    maxLength={5000}
                    value={formData.message}
                    onChange={handleChange}
                    rows={5}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? "message-error" : undefined}
                    className={`${fieldClass} min-h-32 resize-y py-3 ${errors.message ? "border-red-400" : "border-[var(--yh-line)]"}`}
                    placeholder={form?.placeholders?.message}
                  />
                </Field>

                {submitError && (
                  <p role="alert" className="rounded-[var(--yh-radius-md)] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="yh-cta-primary min-h-12 w-full disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>{form?.submitting}</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden />
                      <span>{form?.submit}</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          <aside className="rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-5 sm:p-7">
            <h2 className="yh-brand text-2xl font-bold text-[var(--yh-ink)]">{info?.title}</h2>
            <p className="mt-4 text-base font-semibold text-[var(--yh-ink)]">Yatra Himalaya Adventure P. Ltd</p>
            <p className="mt-1 text-sm text-[var(--yh-muted)]">
              {info?.associate}: {info?.associateName}
            </p>

            <dl className="mt-6 space-y-5">
              <InfoRow icon={MapPin} label={info?.address}>
                <p>{info?.addressLine1}</p>
                <p>{info?.addressLine2}</p>
              </InfoRow>
              <InfoRow icon={Phone} label={info?.phone}>
                <a href={SITE_CONTACT.officePhoneHref} className="block min-h-11 py-2 hover:underline">
                  {info?.phoneTel}: {SITE_CONTACT.officePhone}
                </a>
                <a href={SITE_CONTACT.phoneHref} className="block min-h-11 py-2 hover:underline">
                  {info?.phoneMobile}: {SITE_CONTACT.phone}
                </a>
              </InfoRow>
              <InfoRow icon={Mail} label={info?.email}>
                <a href={`mailto:${SITE_CONTACT.email}`} className="block min-h-11 break-all py-2 hover:underline">
                  {SITE_CONTACT.email}
                </a>
                <a href={`mailto:${SITE_CONTACT.secondaryEmail}`} className="block min-h-11 break-all py-2 hover:underline">
                  {SITE_CONTACT.secondaryEmail}
                </a>
              </InfoRow>
              <InfoRow icon={Clock} label={info?.hours}>
                <p>{info?.hoursText}</p>
              </InfoRow>
            </dl>
          </aside>
        </div>

        <div className="mx-auto mt-6 max-w-6xl px-4 sm:px-6 lg:px-8">
          <ContactMap
            language={language}
            title={map?.title}
            address={address}
            openLabel={map?.open}
          />
        </div>
      </section>
    </div>
  );
}

function Field({ id, label, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-[var(--yh-ink)]">
        {label} *
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

function InfoRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--yh-radius-md)] bg-[var(--yh-copper-soft)] text-[var(--yh-copper-deep)]">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 text-sm leading-relaxed text-[var(--yh-ink-muted)]">
        <dt className="font-semibold text-[var(--yh-ink)]">{label}</dt>
        <dd className="mt-1">{children}</dd>
      </div>
    </div>
  );
}
