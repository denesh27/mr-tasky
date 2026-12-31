import React, { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Briefcase,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { getApiErrorMessage } from "../../lib/api";
import { getPasswordStrength, registerFormSchema } from "../../lib/schemas";
import { PageMeta } from "../../components/layout/PageMeta";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole =
    searchParams.get("role") === "provider" ? "provider" : "user";

  const [role, setRole] = useState<"user" | "provider">(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => getPasswordStrength(password), [password]);
  const strengthBarColors = [
    "bg-[#DC2626]",
    "bg-[#D97706]",
    "bg-[#0D6EFD]",
    "bg-[#0F766E]",
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFieldErrors({});

    const parsed = registerFormSchema.safeParse({
      name,
      email,
      password,
      confirmPassword,
      role,
    });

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
      const user = await register({
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        role: parsed.data.role,
      });
      toast.success("Account created successfully.");
      navigate(user.role === "provider" ? "/dashboard" : "/services", {
        replace: true,
      });
    } catch (err) {
      setFormError(
        getApiErrorMessage(err, "Unable to create your account right now."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100svh-68px)] px-4 py-10 sm:py-14 flex items-center justify-center">
      <PageMeta title="Create Account" />
      <div className="w-full max-w-lg glass-surface-strong rounded-3xl p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
            {t("auth.registerTitle")}
          </h1>
          <p className="text-sm text-[#435970] mt-1">
            {t("auth.alreadyRegistered")}{" "}
            <Link
              to="/login"
              className="font-semibold text-[#0B5ED7] hover:underline"
            >
              {t("auth.signInBtn")}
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
          <fieldset className="border-0 p-0 m-0">
            <legend className="text-[13px] font-semibold text-[#0F2942] mb-2">
              {t("auth.roleQuestion")}
            </legend>
            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  value: "user" as const,
                  icon: UserIcon,
                  title: t("auth.roleClientTitle"),
                  desc: t("auth.roleClientDesc"),
                },
                {
                  value: "provider" as const,
                  icon: Briefcase,
                  title: t("auth.roleProviderTitle"),
                  desc: t("auth.roleProviderDesc"),
                },
              ].map(({ value, icon: Icon, title, desc }) => {
                const active = role === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRole(value)}
                    aria-pressed={active}
                    className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      active
                        ? "border-[#0D6EFD] bg-[#EBF3FF]/60 ring-2 ring-[#0D6EFD]/15"
                        : "border-[#D8E2EC] bg-white hover:border-[#B8C7D8]"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2.5 ${
                        active
                          ? "bg-[#0D6EFD] text-white"
                          : "bg-[#EEF3F8] text-[#0F2942]"
                      }`}
                    >
                      <Icon size={18} />
                    </div>
                    <p className="text-sm font-bold text-[#0F2942]">{title}</p>
                    <p className="text-xs text-[#435970] mt-0.5">{desc}</p>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <Input
            label={t("auth.fullNameLabel")}
            type="text"
            autoComplete="name"
            placeholder="e.g. Aisyah Rahman"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={fieldErrors.name}
            leftIcon={<UserIcon size={16} />}
            required
          />

          <Input
            label={t("auth.emailLabel")}
            type="email"
            autoComplete="email"
            placeholder="aisyah@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            leftIcon={<Mail size={16} />}
            required
          />

          <div className="space-y-2">
            <Input
              label={t("auth.passwordLabel")}
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder={t("auth.newPasswordPlaceholder")}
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

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#62778C]">
                  {t("auth.passwordStrength")}
                </span>
                <span className="font-semibold text-[#0F2942]">
                  {strength.label}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 h-1.5">
                {[1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    className={`rounded-full transition-colors ${
                      strength.score >= level
                        ? strengthBarColors[strength.score - 1]
                        : "bg-[#E2E8F0] dark:bg-[#1E334D]"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <Input
            label={t("auth.confirmPasswordLabel")}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder={t("auth.confirmPasswordPlaceholder")}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldErrors.confirmPassword}
            leftIcon={<Lock size={16} />}
            required
          />

          <Button
            type="submit"
            size="lg"
            loading={submitting}
            className="w-full mt-2"
          >
            {t("auth.createAccountBtn")}
          </Button>
        </form>
      </div>
    </main>
  );
};
