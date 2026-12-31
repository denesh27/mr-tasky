import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { useLanguage } from "../../context/LanguageContext";
import { PageMeta } from "../../components/layout/PageMeta";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";

export const ForgotPasswordPage: React.FC = () => {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sentMessage, setSentMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address so we can send the reset link.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<{ message: string }>(
        "/api/auth/forgot-password",
        { email: email.trim() },
      );
      setSentMessage(res.data.message);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to process password reset."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100svh-68px)] px-4 py-12 flex items-center justify-center">
      <PageMeta title="Forgot Password" />
      <div className="w-full max-w-md glass-surface-strong rounded-3xl p-6 sm:p-8 space-y-6">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#435970] hover:text-[#0F2942] no-underline"
        >
          <ArrowLeft size={16} /> {t("auth.backToSignIn")}
        </Link>

        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2942] tracking-tight">
            {t("auth.forgotTitle")}
          </h1>
          <p className="text-sm text-[#435970] mt-1.5 leading-relaxed">
            {t("auth.forgotBody")}
          </p>
        </div>

        {sentMessage ? (
          <div className="rounded-2xl border border-[#0F766E]/25 bg-[#E6F7F5] p-4 flex items-start gap-3">
            <CheckCircle2 size={20} className="text-[#0F766E] shrink-0 mt-0.5" />
            <p className="text-sm font-medium text-[#0F2942] leading-relaxed">
              {sentMessage}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label={t("auth.emailLabel")}
              type="email"
              placeholder="aisyah@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={error}
              leftIcon={<Mail size={16} />}
              required
            />
            <Button
              type="submit"
              size="lg"
              loading={submitting}
              className="w-full"
            >
              {t("auth.sendResetLink")}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
};
