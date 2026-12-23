"use client";

import { useRef, useState } from "react";
import { csrfHeadersAsync } from "@/lib/csrf";
import { useTranslation } from "@/hooks/useTranslation";
import {
  Mail,
  Phone,
  MapPin,
  Send,
  Building2,
  Clock,
  MessageSquare,
  User,
  FileText,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

// Kathmandu coordinates: 27.7172° N, 85.3240° E
const KATHMANDU_COORDS = {
  lat: 27.7172,
  lng: 85.3240,
};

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
  // When the form was rendered — lets the API spot instant bot submits
  const startedAt = useRef(Date.now());

  // Get translations similar to team page pattern
  const hero = t("contactPage.hero") || {};
  const form = t("contactPage.form") || {};
  const info = t("contactPage.info") || {};
  const map = t("contactPage.map") || {};

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    const formErrors = form?.errors || {};

    if (!formData.name.trim()) {
      newErrors.name = formErrors.nameRequired;
    }

    if (!formData.email.trim()) {
      newErrors.email = formErrors.emailRequired;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = formErrors.emailInvalid;
    }

    if (!formData.subject.trim()) {
      newErrors.subject = formErrors.subjectRequired;
    }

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
        // Show the server's per-field errors next to the inputs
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/95 via-orange-50/90 to-amber-50/85">
      {/* Hero Section */}
      <section className="relative py-16 sm:py-20 md:py-28 lg:py-32 overflow-hidden border-b-2 border-[rgba(227,186,143,0.3)]">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            className="absolute -top-24 -left-24 w-[500px] h-[500px] md:w-[600px] md:h-[600px] rounded-full blur-3xl animate-blob"
            style={{
              background:
                "radial-gradient(circle, rgb(var(--brand-tan-rgb, 227 186 143) / 0.35) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.25) 50%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.15) 100%)",
            }}
          />
          <div
            className="absolute top-1/4 -right-20 w-[450px] h-[450px] md:w-[550px] md:h-[550px] rounded-full blur-3xl animate-blob animation-delay-2000"
            style={{
              background:
                "radial-gradient(circle, rgb(var(--brand-tan-rgb, 227 186 143) / 0.3) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.2) 50%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.1) 100%)",
            }}
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div
            className="inline-flex items-center gap-2.5 px-5 sm:px-6 py-2.5 sm:py-3 mb-6 sm:mb-8 backdrop-blur-xl border-2 rounded-full text-xs sm:text-sm md:text-base font-bold shadow-lg hover:shadow-xl transition-all duration-500 hover:scale-105"
            style={{
              background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.25)",
              borderColor: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.5)",
              color: "rgba(80, 60, 45, 1)",
            }}
          >
            <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: "rgb(var(--brand-tan-rgb, 227 186 143) / 1)" }} />
            <span>{hero?.badge}</span>
          </div>

          <h1
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-bold mb-4 sm:mb-6 leading-tight"
            style={{
              background: "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            {hero?.heading}
          </h1>

          <div
            className="w-16 sm:w-20 h-0.5 sm:h-1 mx-auto rounded-full mb-6 sm:mb-8"
            style={{
              background: "linear-gradient(90deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)",
            }}
          />

          <p
            className="text-base sm:text-lg md:text-xl mb-8 sm:mb-10 leading-relaxed max-w-3xl mx-auto"
            style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)" }}
          >
            {hero?.description}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12 sm:py-16 md:py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Contact Form & Company Info Grid */}
          <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-8 lg:gap-12 mb-12 lg:mb-16">
            {/* Contact Form */}
            <div className="order-2 lg:order-1">
              <div className="bg-white/80 backdrop-blur-sm border-2 border-[rgba(227,186,143,0.3)] rounded-3xl p-6 sm:p-8 md:p-10 shadow-xl">
                <div className="flex items-center gap-4 mb-8">
                  <div
                    className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{
                      background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)",
                      color: "rgba(80, 60, 45, 1)",
                    }}
                  >
                    <Send className="w-6 h-6" strokeWidth={1.5} />
                  </div>
                  <h2
                    className="text-2xl sm:text-3xl md:text-4xl font-display font-bold"
                    style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)" }}
                  >
                    {form?.title}
                  </h2>
                </div>

                {sent ? (
                  <div className="py-10 text-center" role="status" aria-live="polite">
                    <div
                      className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full"
                      style={{ background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.25)", color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)" }}
                    >
                      <CheckCircle2 className="h-8 w-8" strokeWidth={1.5} />
                    </div>
                    <p className="text-lg sm:text-xl font-semibold" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)" }}>
                      {form?.success}
                    </p>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="mt-6 text-sm font-semibold underline underline-offset-4"
                      style={{ color: "rgba(139, 69, 19, 0.9)" }}
                    >
                      {form?.sendAnother || "Send another message"}
                    </button>
                  </div>
                ) : (
                <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                  {/* Honeypot: hidden from people and assistive tech; bots fill it */}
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

                  {/* Name Field */}
                  <div>
                    <label
                      htmlFor="name"
                      className="block text-sm font-semibold mb-2"
                      style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)" }}
                    >
                      {form?.fields?.name} *
                    </label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5" style={{ color: "rgba(139, 69, 19, 0.6)" }} />
                      <input
                        type="text"
                        id="name"
                        name="name"
                        autoComplete="name"
                        maxLength={120}
                        value={formData.name}
                        onChange={handleChange}
                        className={`w-full pl-12 pr-4 py-3 rounded-xl border-2 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                          errors.name
                            ? "border-red-400 focus:border-red-500 focus:ring-red-200"
                            : "border-[rgba(227,186,143,0.4)] focus:border-[rgba(227,186,143,0.7)] focus:ring-[rgba(227,186,143,0.2)]"
                        }`}
                        style={{
                          background: "rgba(255, 255, 255, 0.9)",
                          color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)",
                        }}
                        placeholder={form?.placeholders?.name}
                      />
                    </div>
                    {errors.name && (
                      <p className="mt-1 text-sm" style={{ color: "rgba(220, 38, 38, 0.9)" }}>
                        {errors.name}
                      </p>
                    )}
                  </div>

                  {/* Email Field */}
                  <div>
                    <label
                      htmlFor="email"
                      className="block text-sm font-semibold mb-2"
                      style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)" }}
                    >
                      {form?.fields?.email} *
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5" style={{ color: "rgba(139, 69, 19, 0.6)" }} />
                      <input
                        type="email"
                        id="email"
                        name="email"
                        autoComplete="email"
                        maxLength={200}
                        value={formData.email}
                        onChange={handleChange}
                        className={`w-full pl-12 pr-4 py-3 rounded-xl border-2 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                          errors.email
                            ? "border-red-400 focus:border-red-500 focus:ring-red-200"
                            : "border-[rgba(227,186,143,0.4)] focus:border-[rgba(227,186,143,0.7)] focus:ring-[rgba(227,186,143,0.2)]"
                        }`}
                        style={{
                          background: "rgba(255, 255, 255, 0.9)",
                          color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)",
                        }}
                        placeholder={form?.placeholders?.email}
                      />
                    </div>
                    {errors.email && (
                      <p className="mt-1 text-sm" style={{ color: "rgba(220, 38, 38, 0.9)" }}>
                        {errors.email}
                      </p>
                    )}
                  </div>

                  {/* Subject Field */}
                  <div>
                    <label
                      htmlFor="subject"
                      className="block text-sm font-semibold mb-2"
                      style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)" }}
                    >
                      {form?.fields?.subject} *
                    </label>
                    <div className="relative">
                      <FileText className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5" style={{ color: "rgba(139, 69, 19, 0.6)" }} />
                      <input
                        type="text"
                        id="subject"
                        name="subject"
                        maxLength={200}
                        value={formData.subject}
                        onChange={handleChange}
                        className={`w-full pl-12 pr-4 py-3 rounded-xl border-2 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                          errors.subject
                            ? "border-red-400 focus:border-red-500 focus:ring-red-200"
                            : "border-[rgba(227,186,143,0.4)] focus:border-[rgba(227,186,143,0.7)] focus:ring-[rgba(227,186,143,0.2)]"
                        }`}
                        style={{
                          background: "rgba(255, 255, 255, 0.9)",
                          color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)",
                        }}
                        placeholder={form?.placeholders?.subject}
                      />
                    </div>
                    {errors.subject && (
                      <p className="mt-1 text-sm" style={{ color: "rgba(220, 38, 38, 0.9)" }}>
                        {errors.subject}
                      </p>
                    )}
                  </div>

                  {/* Message Field */}
                  <div>
                    <label
                      htmlFor="message"
                      className="block text-sm font-semibold mb-2"
                      style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)" }}
                    >
                      {form?.fields?.message} *
                    </label>
                    <div className="relative">
                      <MessageSquare className="absolute left-4 top-4 w-5 h-5" style={{ color: "rgba(139, 69, 19, 0.6)" }} />
                      <textarea
                        id="message"
                        name="message"
                        maxLength={5000}
                        value={formData.message}
                        onChange={handleChange}
                        rows={6}
                        className={`w-full pl-12 pr-4 py-3 rounded-xl border-2 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 resize-none ${
                          errors.message
                            ? "border-red-400 focus:border-red-500 focus:ring-red-200"
                            : "border-[rgba(227,186,143,0.4)] focus:border-[rgba(227,186,143,0.7)] focus:ring-[rgba(227,186,143,0.2)]"
                        }`}
                        style={{
                          background: "rgba(255, 255, 255, 0.9)",
                          color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)",
                        }}
                        placeholder={form?.placeholders?.message}
                      />
                    </div>
                    {errors.message && (
                      <p className="mt-1 text-sm" style={{ color: "rgba(220, 38, 38, 0.9)" }}>
                        {errors.message}
                      </p>
                    )}
                  </div>

                  {submitError && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm"
                      style={{ color: "rgba(185, 28, 28, 0.95)" }}
                    >
                      {submitError}
                    </p>
                  )}

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full px-6 sm:px-8 py-3 sm:py-4 rounded-2xl font-semibold text-white shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    style={{
                      background: "linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.95), rgba(108,63,35,0.95))",
                    }}
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>{form?.submitting}</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        <span>{form?.submit}</span>
                      </>
                    )}
                  </button>
                </form>
                )}
              </div>
            </div>

            {/* Company Information */}
            <div className="order-1 lg:order-2">
              <div className="bg-white/80 backdrop-blur-sm border-2 border-[rgba(227,186,143,0.3)] rounded-3xl p-6 sm:p-8 md:p-10 shadow-xl h-full">
                <div className="flex items-center gap-4 mb-8">
                  <div
                    className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{
                      background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)",
                      color: "rgba(80, 60, 45, 1)",
                    }}
                  >
                    <Building2 className="w-6 h-6" strokeWidth={1.5} />
                  </div>
                  <h2
                    className="text-2xl sm:text-3xl md:text-4xl font-display font-bold"
                    style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)" }}
                  >
                    {info?.title}
                  </h2>
                </div>

                <div className="space-y-6">
                  {/* Company Name */}
                  <div className="pb-6 border-b-2 border-[rgba(227,186,143,0.2)]">
                    <h3
                      className="text-lg font-bold mb-2"
                      style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)" }}
                    >
                      Yatra Himalaya Adventure P. Ltd
                    </h3>
                    <p className="text-sm font-semibold uppercase tracking-wide" style={{ color: "rgba(139, 69, 19, 0.8)" }}>
                      {info?.associate}: {info?.associateName}
                    </p>
                  </div>

                  {/* Address */}
                  <div className="flex items-start gap-4">
                    <div
                      className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
                      style={{
                        background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)",
                        color: "rgba(80, 60, 45, 1)",
                      }}
                    >
                      <MapPin className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold mb-2" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)" }}>
                        {info?.address}
                      </p>
                      <p className="text-sm leading-relaxed" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)" }}>
                        {info?.addressLine1}
                        <br />
                        {info?.addressLine2}
                      </p>
                    </div>
                  </div>

                  {/* Phone */}
                  <div className="flex items-start gap-4">
                    <div
                      className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
                      style={{
                        background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)",
                        color: "rgba(80, 60, 45, 1)",
                      }}
                    >
                      <Phone className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold mb-2" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)" }}>
                        {info?.phone}
                      </p>
                      <div className="space-y-1">
                        <a
                          href="tel:+97714021890"
                          className="text-sm hover:underline transition-colors block"
                          style={{ color: "rgba(80, 60, 45, 0.9)" }}
                        >
                          {info?.phoneTel}: 977-1-4021890
                        </a>
                        <a
                          href="tel:+9779851134724"
                          className="text-sm hover:underline transition-colors block"
                          style={{ color: "rgba(80, 60, 45, 0.9)" }}
                        >
                          {info?.phoneMobile}: 9851134724
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="flex items-start gap-4">
                    <div
                      className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
                      style={{
                        background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)",
                        color: "rgba(80, 60, 45, 1)",
                      }}
                    >
                      <Mail className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold mb-2" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)" }}>
                        {info?.email}
                      </p>
                      <div className="space-y-1">
                        <a
                          href="mailto:yatrahimalaya2008@gmail.com"
                          className="text-sm hover:underline transition-colors block"
                          style={{ color: "rgba(80, 60, 45, 0.9)" }}
                        >
                          yatrahimalaya2008@gmail.com
                        </a>
                        <a
                          href="mailto:gurungram2002@yahoo.com"
                          className="text-sm hover:underline transition-colors block"
                          style={{ color: "rgba(80, 60, 45, 0.9)" }}
                        >
                          gurungram2002@yahoo.com
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Business Hours */}
                  <div className="flex items-start gap-4">
                    <div
                      className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
                      style={{
                        background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)",
                        color: "rgba(80, 60, 45, 1)",
                      }}
                    >
                      <Clock className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold mb-2" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)" }}>
                        {info?.hours}
                      </p>
                      <p className="text-sm" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)" }}>
                        {info?.hoursText}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Google Maps - Full Width Large Section */}
          <div className="bg-white/80 backdrop-blur-sm border-2 border-[rgba(227,186,143,0.3)] rounded-3xl overflow-hidden shadow-xl">
            <div className="p-6 sm:p-8 border-b-2 border-[rgba(227,186,143,0.3)]">
              <div className="flex items-center gap-4">
                <div
                  className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{
                    background: "rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)",
                    color: "rgba(80, 60, 45, 1)",
                  }}
                >
                  <MapPin className="w-6 h-6" strokeWidth={1.5} />
                </div>
                <div>
                  <h3
                    className="text-2xl sm:text-3xl font-display font-bold mb-1"
                    style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)" }}
                  >
                    {map?.title}
                  </h3>
                  <p className="text-sm" style={{ color: "rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)" }}>
                    {info?.addressLine1}, {info?.addressLine2}
                  </p>
                </div>
              </div>
            </div>
            <div className="relative w-full overflow-hidden" style={{ height: "500px", minHeight: "400px" }}>
              <iframe
                src={`https://maps.google.com/maps?q=${KATHMANDU_COORDS.lat},${KATHMANDU_COORDS.lng}&hl=${language}&z=15&output=embed`}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title={map?.title}
                className="absolute inset-0"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
