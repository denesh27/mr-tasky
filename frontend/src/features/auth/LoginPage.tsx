import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { getApiErrorMessage } from "../../lib/api";
import { loginFormSchema } from "../../lib/schemas";
import { PageMeta } from "../../components/layout/PageMeta";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { DemoRoleBar } from "./DemoRoleBar";

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFieldErrors({});

    const parsed = loginFormSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({
        email: parsed.data.email,
        password: parsed.data.password,
        rememberMe,
      });
      toast.success(`Welcome back, ${user.name}`);
      if (fromPath) navigate(fromPath, { replace: true });
      else if (user.role === "admin") navigate("/admin", { replace: true });
      else if (user.role === "provider") navigate("/dashboard", { replace: true });
      else navigate("/services", { replace: true });
    } catch (err) {
      setFormError(
        getApiErrorMessage(err, "Incorrect email address or password."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100svh-68px)] px-4 py-10 sm:py-16 flex items-center justify-center">
      <PageMeta title="Sign In" />
      <div className="w-full max-w-md space-y-5">
        <div className="glass-surface-strong rounded-3xl p-6 sm:p-8 space-y-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] mb-2">
              <ShieldCheck size={14} /> {t("auth.secureSignIn")}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
              {t("auth.loginTitle")}
            </h1>
            <p className="text-sm text-[#435970] mt-1">
              {t("auth.newHere")}{" "}
              <Link
                to="/register"
                className="font-semibold text-[#0B5ED7] hover:underline"
              >
                {t("auth.createAccountLink")}
              </Link>
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#DC2626]"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label={t("auth.emailLabel")}
              type="email"
              name="email"
              autoComplete="email"
              placeholder="aisyah@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              leftIcon={<Mail size={16} />}
              required
            />

            <Input
              label={t("auth.passwordLabel")}
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              placeholder={t("auth.passwordPlaceholder")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              leftIcon={<Lock size={16} />}
              rightSlot={
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((v) => !v)}
                  className="min-w-9 min-h-9 rounded-lg flex items-center justify-center text-[#62778C] hover:text-[#0F2942] cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              }
              required
            />

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <label className="inline-flex items-center gap-2 text-sm text-[#435970] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#0D6EFD]"
                />
                {t("auth.rememberMe")}
              </label>

              <Link
                to="/forgot-password"
                className="text-sm font-semibold text-[#0B5ED7] hover:underline"
              >
                {t("auth.forgotPassword")}
              </Link>
            </div>

            <Button
              type="submit"
              size="lg"
              loading={submitting}
              className="w-full"
            >
              {t("auth.signInBtn")}
            </Button>
          </form>
        </div>

        <DemoRoleBar />
      </div>
    </main>
  );
};
