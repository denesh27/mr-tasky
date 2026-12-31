import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Briefcase,
  CheckCircle2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { strongPasswordSchema } from "../../lib/schemas";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import type { User } from "../../types/models";
import { PageMeta } from "../../components/layout/PageMeta";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";

export const ProfileSettingsPage: React.FC = () => {
  const { user, setUserDirect } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone_number || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upgrading, setUpgrading] = useState(false);

  if (!user) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Display name must be at least 2 characters.");
      return;
    }
    setSavingProfile(true);
    try {
      const res = await api.put<{ user: User }>("/api/user/profile", {
        name: name.trim(),
        phone_number: phone.trim(),
      });
      setUserDirect({ ...user, ...res.data.user });
      toast.success("Profile details updated.");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Unable to update profile."));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    const check = strongPasswordSchema.safeParse(newPassword);
    if (!check.success) {
      setPasswordError(check.error.issues[0]?.message || "Password too weak.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      await api.put("/api/user/change-password", {
        currentPassword,
        newPassword,
      });
      toast.success("Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(getApiErrorMessage(err, "Unable to change password."));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleBecomeProvider = async () => {
    setUpgrading(true);
    try {
      const res = await api.put<User>("/api/user/become-provider");
      setUserDirect({ ...user, ...res.data });
      toast.success("Account upgraded! Complete verification in Provider Studio.");
      setUpgradeOpen(false);
      navigate("/dashboard");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Unable to upgrade account."));
    } finally {
      setUpgrading(false);
    }
  };

  return (
    <main className="container-wide py-8 sm:py-10 space-y-6">
      <PageMeta title="Account Settings" />

      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
          {t("profile.title")}
        </h1>
        <p className="text-sm text-[#435970] mt-1">{t("profile.subtitle")}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <section className="rounded-2xl glass-surface p-6 space-y-5">
            <h2 className="text-base font-bold text-[#0F2942]">
              {t("profile.personalInfo")}
            </h2>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <Input
                label={t("profile.emailLabel")}
                type="email"
                value={user.email}
                disabled
                helperText={t("profile.emailHelper")}
                leftIcon={<Mail size={16} />}
              />

              <Input
                label={t("profile.displayNameLabel")}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                leftIcon={<UserIcon size={16} />}
                required
              />

              <Input
                label={t("profile.phoneLabel")}
                type="tel"
                placeholder="e.g. 012-345 6789"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                helperText={t("profile.phoneHelper")}
                leftIcon={<Phone size={16} />}
              />

              <div className="flex justify-end">
                <Button type="submit" loading={savingProfile}>
                  {t("common.saveChanges")}
                </Button>
              </div>
            </form>
          </section>

          <section className="rounded-2xl glass-surface p-6 space-y-5">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-[#0D6EFD]" />
              <h2 className="text-base font-bold text-[#0F2942]">
                {t("profile.changePassword")}
              </h2>
            </div>

            {passwordError && (
              <div
                role="alert"
                className="rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#DC2626]"
              >
                {passwordError}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <Input
                label={t("profile.currentPassword")}
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                leftIcon={<Lock size={16} />}
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label={t("profile.newPassword")}
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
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
              </div>
              <div className="flex justify-end">
                <Button type="submit" variant="navy" loading={savingPassword}>
                  {t("profile.updatePassword")}
                </Button>
              </div>
            </form>
          </section>
        </div>

        <aside className="lg:col-span-4">
          {user.role === "provider" ? (
            <div className="rounded-2xl bg-[#0F2942] text-white p-6 space-y-4 border border-white/10">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <Briefcase size={20} />
              </div>
              <h2 className="text-lg font-extrabold">
                {t("profile.studioActiveTitle")}
              </h2>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">
                {t("profile.studioActiveBody")}
              </p>
              <Button
                variant="primary"
                className="w-full"
                onClick={() => navigate("/dashboard")}
              >
                {t("profile.openStudio")}
              </Button>
            </div>
          ) : user.role === "user" ? (
            <div className="rounded-2xl bg-[#0F2942] text-white p-6 space-y-4 border border-white/10">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <Briefcase size={20} />
              </div>
              <h2 className="text-lg font-extrabold">
                {t("profile.offerTitle")}
              </h2>
              <ul className="space-y-2 text-sm text-[#CBD5E1] list-none p-0 m-0">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-[#5EEAD4]" />
                  {t("profile.offerBenefit1")}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-[#5EEAD4]" />
                  {t("profile.offerBenefit2")}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-[#5EEAD4]" />
                  {t("profile.offerBenefit3")}
                </li>
              </ul>
              <Button
                variant="primary"
                className="w-full"
                onClick={() => setUpgradeOpen(true)}
              >
                {t("profile.switchToProvider")}
              </Button>
            </div>
          ) : null}
        </aside>
      </div>

      <Modal
        isOpen={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        title={t("profile.upgradeTitle")}
        subtitle={t("profile.upgradeSubtitle")}
        size="sm"
      >
        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="outline" onClick={() => setUpgradeOpen(false)}>
            {t("common.cancel")}
          </Button>
          <Button loading={upgrading} onClick={handleBecomeProvider}>
            {t("profile.confirmUpgrade")}
          </Button>
        </div>
      </Modal>
    </main>
  );
};
