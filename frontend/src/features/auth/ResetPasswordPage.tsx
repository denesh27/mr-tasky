import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, Lock } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { strongPasswordSchema } from "../../lib/schemas";
import { useLanguage } from "../../context/LanguageContext";
import { PageMeta } from "../../components/layout/PageMeta";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";

export const ResetPasswordPage: React.FC = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const check = strongPasswordSchema.safeParse(password);
    if (!check.success) {
      setError(check.error.issues[0]?.message || "Password is too weak.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post(`/api/auth/reset-password/${token}`, {
        newPassword: password,
      });
      setDone(true);
      window.setTimeout(() => navigate("/login"), 2500);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to reset password."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100svh-68px)] px-4 py-12 flex items-center justify-center">
      <PageMeta title="Choose New Password" />
      <div className="w-full max-w-md glass-surface-strong rounded-3xl p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2942] tracking-tight">
            {t("auth.resetTitle")}
          </h1>
          <p className="text-sm text-[#435970] mt-1">{t("auth.resetBody")}</p>
        </div>

        {done ? (
          <div className="rounded-2xl border border-[#0F766E]/25 bg-[#E6F7F5] p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#0F766E] font-bold text-sm">
              <CheckCircle2 size={18} /> {t("auth.passwordUpdated")}
            </div>
            <p className="text-sm text-[#0F2942]">
              {t("auth.redirectingSignIn")}
            </p>
            <Link
              to="/login"
              className="inline-block text-sm font-semibold text-[#0B5ED7] hover:underline"
            >
              {t("auth.signInNow")}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#DC2626]"
              >
                {error}
              </div>
            )}
            <Input
              label={t("profile.newPassword")}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock size={16} />}
              required
            />
            <Input
              label={t("profile.confirmNewPassword")}
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              leftIcon={<Lock size={16} />}
              required
            />
            <Button
              type="submit"
              size="lg"
              loading={submitting}
              className="w-full"
            >
              {t("profile.updatePassword")}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
};
