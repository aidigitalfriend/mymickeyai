'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Loader2,
  Mail,
  Shield,
} from 'lucide-react';
import { LegalCallout, LegalSection } from '../_components/LegalHudPrimitives';

interface ReportFormData {
  name: string;
  email: string;
  reportType: string;
  severity: string;
  description: string;
  evidence: string;
  agentName: string;
  timestamp: string;
  actions: string;
  contactPreference: string;
  agreeToTerms: boolean;
}

const INITIAL_FORM: ReportFormData = {
  name: '',
  email: '',
  reportType: 'inappropriate-content',
  severity: 'medium',
  description: '',
  evidence: '',
  agentName: '',
  timestamp: '',
  actions: '',
  contactPreference: 'email',
  agreeToTerms: false,
};

const REPORT_TYPES = [
  { value: 'inappropriate-content', label: 'Inappropriate Content' },
  { value: 'abuse', label: 'Abuse or Harassment' },
  { value: 'misuse', label: 'Misuse of Service' },
  { value: 'security', label: 'Security Vulnerability' },
  { value: 'false-information', label: 'False Information' },
  { value: 'scam', label: 'Scam or Fraud' },
  { value: 'copyright-dmca', label: 'Copyright / DMCA Concern' },
  { value: 'privacy', label: 'Privacy or Data Concern' },
  { value: 'other', label: 'Other' },
];

const SEVERITY_LEVELS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

const FAQS = [
  {
    q: 'Will my identity be kept confidential?',
    a: 'Yes, we handle all reports confidentially. Your identity is kept strictly private and is only disclosed to law enforcement if required by law after thorough review.',
  },
  {
    q: 'What happens after I submit a report?',
    a: 'Our Trust & Safety team logs your submission with a unique reference ID and reviews it within 24–48 hours. We investigate the details provided and take appropriate action, which may include warnings, content removal, or account suspension.',
  },
  {
    q: 'Can I report anonymously?',
    a: 'Yes. Select "Anonymous Report (No Follow-up Needed)" as your preferred contact method. Providing a valid email still helps us reach out only if critical clarification is needed.',
  },
  {
    q: 'What types of issues can I report?',
    a: 'You can report inappropriate content, abuse or harassment, misuse of /mint, /tools, or /lab, security vulnerabilities, false information, fraud, copyright/DMCA issues, or privacy violations.',
  },
  {
    q: 'What if someone files a knowingly false report?',
    a: 'Filing a knowingly false or malicious report violates our Terms of Service. By submitting this form, you certify that your information is accurate to the best of your knowledge and acknowledge potential civil or legal consequences for deliberate false reporting.',
  },
  {
    q: 'How will My Mickey AI use my report information?',
    a: 'Your report is used solely for investigation, safety enforcement, and abuse prevention. We do not sell or share report data with third parties except as required by law.',
  },
];

export default function ReportsFormClient() {
  const [formData, setFormData] = useState<ReportFormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const validateForm = (): boolean => {
    const next: Record<string, string> = {};
    if (!formData.name.trim()) {
      next.name = 'Full name is required.';
    }
    if (!formData.email.trim()) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(formData.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!formData.description.trim()) {
      next.description = 'Please provide a detailed description of the issue.';
    } else if (formData.description.trim().length < 50) {
      next.description = 'Description must be at least 50 characters.';
    }
    if (!formData.agreeToTerms) {
      next.agreeToTerms = 'You must acknowledge and agree to the legal disclaimer.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value, type } = e.target;
    const nextVal = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    setFormData((prev) => ({ ...prev, [name]: nextVal }));
    if (errors[name] || errors.submit) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        delete copy.submit;
        return copy;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setSubmittedRef(null);

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        referenceCode?: string;
        error?: string;
      };

      if (!res.ok || !data.success) {
        setErrors({ submit: data.error || 'Failed to submit report. Please try again.' });
        return;
      }

      setSubmittedRef(data.referenceCode || 'RECORDED');
      setFormData(INITIAL_FORM);
    } catch {
      setErrors({ submit: 'Network error while submitting report. Please try again or email support@mymickey.ai.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputBase =
    'w-full rounded-xl border bg-black/35 px-3.5 py-2.5 text-xs sm:text-[13px] text-[#e2f1ff] placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70 transition-colors';

  return (
    <div className="space-y-6">
      {/* Overview 3-Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-black/15 backdrop-blur-[2px] border border-rose-400/25 p-5 space-y-2">
          <Shield className="h-5 w-5 text-rose-300" aria-hidden="true" />
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.1em] text-rose-300">
            Your Safety Matters
          </h2>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Every report is logged in our Trust &amp; Safety queue and investigated thoroughly to protect our
            community.
          </p>
        </div>

        <div className="rounded-2xl bg-black/15 backdrop-blur-[2px] border border-amber-400/25 p-5 space-y-2">
          <FileText className="h-5 w-5 text-amber-300" aria-hidden="true" />
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.1em] text-amber-300">
            Detailed Documentation
          </h2>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Provide clear steps, affected module or persona, and timestamps so we can resolve the issue quickly.
          </p>
        </div>

        <div className="rounded-2xl bg-black/15 backdrop-blur-[2px] border border-cyan-400/25 p-5 space-y-2">
          <Mail className="h-5 w-5 text-cyan-300" aria-hidden="true" />
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.1em] text-cyan-300">
            Confidential Handling
          </h2>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Reports are stored securely and reviewed confidentially by the Digital Friend Zone Trust &amp; Safety team.
          </p>
        </div>
      </div>

      {/* Report Form */}
      <LegalSection title="Submit an Abuse, Security or Policy Report" accent="rose">
        {submittedRef && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-emerald-400/45 bg-emerald-950/30 p-4 flex items-start gap-3"
          >
            <CheckCircle2 className="h-5 w-5 text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 text-xs">
              <div className="font-bold text-emerald-200 uppercase tracking-[0.12em]">
                Report Submitted Successfully · Ref: {submittedRef}
              </div>
              <p className="text-emerald-100/90 leading-relaxed">
                Thank you for helping keep My Mickey AI safe. Your report has been recorded in our Trust &amp; Safety
                system and will be reviewed within 24–48 hours. Save reference code{' '}
                <code className="markdown-inline-code">{submittedRef}</code> for any follow-up inquiries.
              </p>
            </div>
          </div>
        )}

        {errors.submit && (
          <div
            role="alert"
            className="rounded-xl border border-rose-400/45 bg-rose-950/30 p-4 flex items-start gap-3"
          >
            <AlertCircle className="h-5 w-5 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5 text-xs">
              <div className="font-bold text-rose-200 uppercase tracking-[0.12em]">Submission Error</div>
              <p className="text-rose-100/90">{errors.submit}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Name & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="report-name" className="block text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-200">
                Full Name *
              </label>
              <input
                id="report-name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                placeholder="Your full name"
                className={`${inputBase} ${errors.name ? 'border-rose-400/75' : 'border-white/15'}`}
              />
              {errors.name && <p className="text-[11px] text-rose-300">{errors.name}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-email" className="block text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-200">
                Email Address *
              </label>
              <input
                id="report-email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@domain.com"
                className={`${inputBase} ${errors.email ? 'border-rose-400/75' : 'border-white/15'}`}
              />
              {errors.email && <p className="text-[11px] text-rose-300">{errors.email}</p>}
            </div>
          </div>

          {/* Report Type & Severity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="report-type" className="block text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-200">
                Report Type *
              </label>
              <select
                id="report-type"
                name="reportType"
                value={formData.reportType}
                onChange={handleChange}
                className={`${inputBase} border-white/15`}
              >
                {REPORT_TYPES.map((t) => (
                  <option key={t.value} value={t.value} className="bg-[#050912] text-[#e2f1ff]">
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-severity" className="block text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-200">
                Severity Level *
              </label>
              <select
                id="report-severity"
                name="severity"
                value={formData.severity}
                onChange={handleChange}
                className={`${inputBase} border-white/15`}
              >
                {SEVERITY_LEVELS.map((s) => (
                  <option key={s.value} value={s.value} className="bg-[#050912] text-[#e2f1ff]">
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Module / Persona & Incident Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="report-module" className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-300">
                Module or Persona Involved (Optional)
              </label>
              <input
                id="report-module"
                name="agentName"
                type="text"
                value={formData.agentName}
                onChange={handleChange}
                placeholder="e.g., /mint Chat, Tools Hub, AI Lab, Live Voice"
                className={`${inputBase} border-white/15`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-timestamp" className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-300">
                When Did This Occur? (Optional)
              </label>
              <input
                id="report-timestamp"
                name="timestamp"
                type="datetime-local"
                value={formData.timestamp}
                onChange={handleChange}
                className={`${inputBase} border-white/15`}
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label htmlFor="report-description" className="block text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-200">
              Detailed Description of the Issue * <span className="text-slate-400 font-normal">(minimum 50 characters)</span>
            </label>
            <textarea
              id="report-description"
              name="description"
              rows={5}
              value={formData.description}
              onChange={handleChange}
              placeholder="Provide a clear, detailed description of the inappropriate activity, security issue, or policy violation including specific examples and context."
              className={`${inputBase} resize-y ${errors.description ? 'border-rose-400/75' : 'border-white/15'}`}
            />
            <div className="flex items-center justify-between text-[11px]">
              <span className={formData.description.trim().length >= 50 ? 'text-emerald-300' : 'text-slate-400'}>
                {formData.description.trim().length} / 50 min characters
              </span>
              {errors.description && <span className="text-rose-300">{errors.description}</span>}
            </div>
          </div>

          {/* Evidence */}
          <div className="space-y-1.5">
            <label htmlFor="report-evidence" className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-300">
              Evidence or References (Optional)
            </label>
            <textarea
              id="report-evidence"
              name="evidence"
              rows={3}
              value={formData.evidence}
              onChange={handleChange}
              placeholder="Include URLs, tool outputs, screenshot descriptions, or relevant context supporting your report."
              className={`${inputBase} border-white/15 resize-y`}
            />
          </div>

          {/* Actions Already Taken */}
          <div className="space-y-1.5">
            <label htmlFor="report-actions" className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-300">
              Actions Already Taken (Optional)
            </label>
            <textarea
              id="report-actions"
              name="actions"
              rows={2}
              value={formData.actions}
              onChange={handleChange}
              placeholder="Have you already cleared sessions, changed passwords, or reported the issue elsewhere?"
              className={`${inputBase} border-white/15 resize-y`}
            />
          </div>

          {/* Preferred Contact Method */}
          <div className="space-y-1.5">
            <label htmlFor="report-contact" className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-300">
              Preferred Contact Method
            </label>
            <select
              id="report-contact"
              name="contactPreference"
              value={formData.contactPreference}
              onChange={handleChange}
              className={`${inputBase} border-white/15`}
            >
              <option value="email" className="bg-[#050912] text-[#e2f1ff]">
                Email
              </option>
              <option value="phone" className="bg-[#050912] text-[#e2f1ff]">
                Phone
              </option>
              <option value="no-contact" className="bg-[#050912] text-[#e2f1ff]">
                Anonymous Report (No Follow-up Needed)
              </option>
            </select>
          </div>

          {/* Legal Disclaimer */}
          <LegalCallout accent="rose" title="Legal Disclaimer" icon={AlertTriangle}>
            <p>By submitting this report, you acknowledge and agree that:</p>
            <ul className="list-disc pl-5 space-y-1 text-rose-100/90">
              <li>You are providing truthful and accurate information to the best of your knowledge.</li>
              <li>Submitting knowingly false, fraudulent, or malicious reports is strictly prohibited.</li>
              <li>
                You may be held legally responsible for knowingly filing false reports or supplying fabricated
                information, which may result in civil or legal consequences.
              </li>
              <li>
                Our Trust &amp; Safety team will investigate all reports and may cooperate with law enforcement where
                required by law.
              </li>
              <li>
                You authorize My Mickey AI (Digital Friend Zone) to use the submitted details for investigation,
                remediation, and abuse prevention.
              </li>
            </ul>
          </LegalCallout>

          {/* Mandatory Agreement Checkbox */}
          <div className="space-y-1.5">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                id="agreeToTerms"
                name="agreeToTerms"
                checked={formData.agreeToTerms}
                onChange={handleChange}
                className="mt-1 h-4 w-4 accent-rose-400 cursor-pointer shrink-0"
              />
              <span className="text-xs text-zinc-200 leading-relaxed">
                <strong className="text-rose-300">I acknowledge and agree</strong> to the legal disclaimer above and
                certify that the information provided in this report is truthful and accurate to the best of my
                knowledge. *
              </span>
            </label>
            {errors.agreeToTerms && <p className="text-[11px] text-rose-300 pl-7">{errors.agreeToTerms}</p>}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-6 rounded-xl border border-rose-400/65 bg-gradient-to-r from-rose-950/60 via-amber-950/50 to-rose-950/60 hover:border-rose-300 hover:brightness-125 disabled:opacity-55 text-xs font-bold uppercase tracking-[0.18em] text-rose-100 hover:text-white shadow-[0_0_24px_rgba(244,63,94,0.2)] transition-all flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-rose-200" aria-hidden="true" />
                <span>Submitting Report...</span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4 text-rose-300" aria-hidden="true" />
                <span>Submit Report</span>
              </>
            )}
          </button>

          <p className="text-center text-[11px] text-slate-400">
            Reports are reviewed by our Trust &amp; Safety team within 24–48 hours.
          </p>
        </form>
      </LegalSection>

      {/* Frequently Asked Questions */}
      <LegalSection title="Frequently Asked Questions" accent="cyan">
        <div className="space-y-3">
          {FAQS.map((item) => (
            <details
              key={item.q}
              className="group rounded-xl border border-white/10 bg-black/25 open:border-cyan-400/35 px-4 py-3 transition-colors"
            >
              <summary className="flex items-center gap-2.5 font-semibold text-cyan-200 cursor-pointer list-none select-none">
                <span className="text-cyan-400 font-bold group-open:rotate-45 transition-transform">+</span>
                <span>{item.q}</span>
              </summary>
              <p className="mt-2.5 pl-5 text-xs text-zinc-300 leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
      </LegalSection>

      {/* Direct Contact */}
      <LegalSection title="Need Additional Help?" accent="violet">
        <p className="text-zinc-300">
          Prefer to contact our Trust &amp; Safety or Legal team directly? Reach out anytime at{' '}
          <a href="mailto:support@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
            support@mymickey.ai
          </a>{' '}
          or{' '}
          <a href="mailto:legal@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
            legal@mymickey.ai
          </a>
          .
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <a
            href="mailto:support@mymickey.ai?subject=Trust%20%26%20Safety%20Inquiry%20%E2%80%94%20My%20Mickey%20AI"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-cyan-400/55 bg-cyan-500/15 hover:bg-cyan-400/25 text-xs font-bold uppercase tracking-[0.14em] text-cyan-100 hover:text-white transition-all"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Email Trust &amp; Safety</span>
          </a>
          <Link
            href="/privacy"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] hover:border-purple-400/55 text-xs font-bold uppercase tracking-[0.14em] text-slate-200 hover:text-purple-200 transition-all"
          >
            <span>Read Privacy Policy</span>
          </Link>
          <Link
            href="/terms"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] hover:border-emerald-400/55 text-xs font-bold uppercase tracking-[0.14em] text-slate-200 hover:text-emerald-200 transition-all"
          >
            <span>Terms of Service</span>
          </Link>
        </div>
      </LegalSection>
    </div>
  );
}
