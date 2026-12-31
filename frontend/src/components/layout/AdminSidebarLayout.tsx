import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  ExternalLink,
  FolderKanban,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage, type TranslationKey } from "../../context/LanguageContext";
import { Avatar } from "../ui/Avatar";
import { BrandMark } from "./BrandMark";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";

const ADMIN_NAV: Array<{
  to: string;
  labelKey: TranslationKey;
  icon: typeof BarChart3;
  exact?: boolean;
}> = [
  { to: "/admin", labelKey: "admin.navOverview", icon: BarChart3, exact: true },
  {
    to: "/admin/categories",
    labelKey: "admin.navCategories",
    icon: FolderKanban,
  },
  {
    to: "/admin/verifications",
    labelKey: "admin.navVerifications",
    icon: ShieldCheck,
  },
  { to: "/admin/users", labelKey: "admin.navUsers", icon: Users },
];

export const AdminSidebarLayout: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isActive = (to: string, exact?: boolean) =>
    exact ? location.pathname === to : location.pathname.startsWith(to);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const sidebarContent = (
    <div className="flex flex-col h-full glass-surface-strong border-y-0 border-l-0 border-r border-[#D8E2EC]/80">
      <div className="h-[68px] px-5 bg-[#0F2942] flex items-center justify-between shrink-0">
        <Link to="/admin" className="no-underline flex items-center gap-2">
          <BrandMark inverted />
          <span className="px-2 py-0.5 rounded-md bg-white/15 text-[11px] font-semibold text-[#93C5FD]">
            {t("admin.badge")}
          </span>
        </Link>
        <button
          type="button"
          aria-label={t("common.closeMenu")}
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden min-w-10 min-h-10 rounded-lg text-white/80 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      <nav
        className="flex-1 p-3.5 space-y-1 overflow-y-auto"
        aria-label="Admin navigation"
      >
        {ADMIN_NAV.map(({ to, labelKey, icon: Icon, exact }) => {
          const active = isActive(to, exact);
          return (
            <Link
              key={to}
              to={to}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center gap-3 min-h-11 px-3.5 rounded-xl text-sm font-semibold transition-colors no-underline ${
                active
                  ? "bg-[#EBF3FF] text-[#0B5ED7]"
                  : "text-[#435970] hover:bg-[#EEF3F8] hover:text-[#0F2942]"
              }`}
            >
              <Icon size={18} />
              <span>{t(labelKey)}</span>
            </Link>
          );
        })}

        <div className="my-3 border-t border-[#EEF3F8]" />

        <Link
          to="/services"
          onClick={() => setDrawerOpen(false)}
          className="flex items-center gap-3 min-h-11 px-3.5 rounded-xl text-sm font-semibold text-[#435970] hover:bg-[#EEF3F8] hover:text-[#0F2942] no-underline"
        >
          <ExternalLink size={17} />
          <span>{t("admin.publicMarketplace")}</span>
        </Link>
      </nav>

      <div className="p-4 border-t border-[#D8E2EC]/70 bg-white/50 space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <LanguageSwitcher align="left" direction="up" />
          <ThemeToggle />
        </div>

        <div className="flex items-center gap-3">
          <Avatar
            src={user?.profile_image || user?.avatar_url}
            name={user?.name || "Admin"}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[#0F2942] truncate">
              {user?.name || t("nav.roleAdmin")}
            </p>
            <p className="text-xs text-[#62778C] truncate">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-11 rounded-xl border border-[#DC2626]/30 bg-white text-[#DC2626] hover:bg-[#FEF2F2] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut size={16} /> {t("nav.signOut")}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] flex">
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-[100dvh]">
        {sidebarContent}
      </aside>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-[650] bg-[#0F2942]/50 backdrop-blur-xs lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-[100dvh]"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 h-[64px] glass-surface-strong border-x-0 border-t-0 border-b border-[#D8E2EC]/80 px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label={t("common.openMenu")}
              onClick={() => setDrawerOpen(true)}
              className="min-w-11 min-h-11 rounded-xl flex items-center justify-center text-[#0F2942] hover:bg-[#EEF3F8] cursor-pointer shrink-0"
            >
              <Menu size={20} />
            </button>
            <span className="text-base font-extrabold text-[#0F2942] truncate">
              {t("admin.mobileTitle")}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 xl:p-10 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
