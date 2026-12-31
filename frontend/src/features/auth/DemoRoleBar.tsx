import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Briefcase, ShieldCheck, User as UserIcon } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { getApiErrorMessage } from "../../lib/api";
import type { UserRole } from "../../types/models";
import { Button } from "../../components/ui/Button";

export const DemoRoleBar: React.FC = () => {
  const { demoLoginEnabled, demoLogin } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [busyRole, setBusyRole] = useState<UserRole | null>(null);

  if (!demoLoginEnabled) return null;

  const handleDemo = async (role: UserRole) => {
    setBusyRole(role);
    try {
      const user = await demoLogin(role);
      toast.success(`Signed in as ${user.name}`);
      if (user.role === "admin") navigate("/admin");
      else if (user.role === "provider") navigate("/dashboard");
      else navigate("/services");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Demo login failed."));
    } finally {
      setBusyRole(null);
    }
  };

  return (
    <div className="rounded-2xl glass-surface p-4 space-y-3">
      <div>
        <p className="text-xs font-bold text-[#0F2942]">{t("auth.demoTitle")}</p>
        <p className="text-xs text-[#435970] mt-0.5">
          {t("auth.demoSubtitle")}
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <Button
          variant="outline"
          size="sm"
          loading={busyRole === "user"}
          disabled={busyRole !== null}
          onClick={() => handleDemo("user")}
        >
          <UserIcon size={15} /> {t("auth.demoClient")}
        </Button>
        <Button
          variant="outline"
          size="sm"
          loading={busyRole === "provider"}
          disabled={busyRole !== null}
          onClick={() => handleDemo("provider")}
        >
          <Briefcase size={15} /> {t("auth.demoProvider")}
        </Button>
        <Button
          variant="outline"
          size="sm"
          loading={busyRole === "admin"}
          disabled={busyRole !== null}
          onClick={() => handleDemo("admin")}
        >
          <ShieldCheck size={15} /> {t("auth.demoAdmin")}
        </Button>
      </div>
    </div>
  );
};
