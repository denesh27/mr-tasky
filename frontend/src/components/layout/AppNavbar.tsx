import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  Bookmark,
  Briefcase,
  CalendarCheck,
  CheckCheck,
  ChevronDown,
  Compass,
  LogOut,
  Menu,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { useRealtimeEvents } from "../../hooks/useRealtimeEvents";
import { api } from "../../lib/api";
import { formatRelativeTime } from "../../lib/format";
import type { NotificationItem } from "../../types/models";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { BrandMark } from "./BrandMark";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";

export const AppNavbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { language, t } = useLanguage();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null);
  const [notifOpenPath, setNotifOpenPath] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  const mobileOpen = mobileOpenPath === location.pathname;
  const menuOpen = menuOpenPath === location.pathname;
  const notifOpen = notifOpenPath === location.pathname;

  const setMobileOpen = (open: boolean) =>
    setMobileOpenPath(open ? location.pathname : null);
  const setMenuOpen = (open: boolean) =>
    setMenuOpenPath(open ? location.pathname : null);
  const setNotifOpen = (open: boolean) =>
    setNotifOpenPath(open ? location.pathname : null);

  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const isHomeRoute = location.pathname === "/";
  const isAdminArea = location.pathname.startsWith("/admin");
  const overDarkHero = isHomeRoute && !scrolledPastHero;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpenPath(null);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpenPath(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (!isHomeRoute) return;

    const updateTone = () => {
      const heroEl = document.getElementById("hero-top");
      if (!heroEl) {
        setScrolledPastHero(window.scrollY >= 420);
        return;
      }
      setScrolledPastHero(heroEl.getBoundingClientRect().bottom <= 88);
    };

    const frame = window.requestAnimationFrame(updateTone);
    window.addEventListener("scroll", updateTone, { passive: true });
    window.addEventListener("resize", updateTone);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateTone);
      window.removeEventListener("resize", updateTone);
    };
  }, [isHomeRoute]);

  useEffect(() => {
    if (!user || isAdminArea) return;
    let active = true;
    const loadNotifications = async () => {
      try {
        const res = await api.get<{
          items: NotificationItem[];
          unreadCount: number;
        }>("/api/notifications");
        if (active) {
          setNotifications(res.data.items);
          setUnreadCount(res.data.unreadCount);
        }
      } catch {
        // Silent fail
      }
    };
    loadNotifications();
    return () => {
      active = false;
    };
  }, [user, location.pathname, isAdminArea]);

  useRealtimeEvents({
    enabled: Boolean(user && !isAdminArea),
    onNotification: (event) => {
      setUnreadCount((c) => c + 1);
      toast.info(event.title);
      api
        .get<{ items: NotificationItem[]; unreadCount: number }>(
          "/api/notifications",
        )
        .then((res) => {
          setNotifications(res.data.items);
          setUnreadCount(res.data.unreadCount);
        })
        .catch(() => {});
    },
  });

  if (isAdminArea) return null;

  const isActive = (path: string) =>
    path === "/"
      ? location.pathname === "/"
      : location.pathname.startsWith(path);

  const linkClass = (path: string) => {
    const active = isActive(path);
    if (overDarkHero) {
      return `inline-flex items-center gap-1.5 min-h-11 px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap no-underline ${
        active
          ? "bg-white/20 text-white"
          : "text-white/85 hover:bg-white/12 hover:text-white"
      }`;
    }
    return `inline-flex items-center gap-1.5 min-h-11 px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap no-underline ${
      active
        ? "bg-[#EBF3FF] text-[#0B5ED7]"
        : "text-[#435970] hover:bg-[#0F2942]/[0.06] hover:text-[#0F2942]"
    }`;
  };

  const handleMarkRead = async (item: NotificationItem) => {
    if (!item.is_read) {
      try {
        await api.patch(`/api/notifications/${item.notification_id}/read`);
        setNotifications((prev) =>
          prev.map((n) =>
            n.notification_id === item.notification_id
              ? { ...n, is_read: true }
              : n,
          ),
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Ignore
      }
    }
    setNotifOpen(false);
    if (item.link_url) navigate(item.link_url);
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch("/api/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate("/");
  };

  return (
    <>
      <header
        className={
          isHomeRoute
            ? "fixed top-3 inset-x-0 z-[500] px-3 sm:px-6 lg:px-10 transition-all duration-300"
            : "sticky top-0 z-[500] h-[68px] glass-surface-strong border-x-0 border-t-0 border-b border-[#D8E2EC]/80"
        }
      >
        <div
          className={
            isHomeRoute
              ? `max-w-[1600px] mx-auto h-[64px] px-4 sm:px-6 rounded-2xl flex items-center justify-between gap-4 transition-all duration-300 ${
                  overDarkHero ? "glass-dark" : "glass-surface-strong"
                }`
              : "container-wide h-full flex items-center justify-between gap-4"
          }
        >
          <div className="flex items-center gap-6 lg:gap-8">
            <Link to="/" className="no-underline shrink-0">
              <BrandMark inverted={overDarkHero} />
            </Link>

            <nav
              aria-label={t("nav.primaryAria")}
              className="hidden lg:flex items-center gap-1"
            >
              <Link to="/services" className={linkClass("/services")}>
                <Compass size={16} /> {t("nav.exploreServices")}
              </Link>
              {user && user.role !== "admin" && (
                <>
                  <Link to="/bookings" className={linkClass("/bookings")}>
                    <CalendarCheck size={16} /> {t("nav.bookings")}
                  </Link>
                  <Link to="/saved" className={linkClass("/saved")}>
                    <Bookmark size={16} /> {t("nav.saved")}
                  </Link>
                </>
              )}
              {user?.role === "provider" && (
                <Link to="/dashboard" className={linkClass("/dashboard")}>
                  <Briefcase size={16} /> {t("nav.providerStudio")}
                </Link>
              )}
              {user?.role === "admin" && (
                <Link to="/admin" className={linkClass("/admin")}>
                  <ShieldCheck size={16} /> {t("nav.adminConsole")}
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher overDarkHero={overDarkHero} />
            <ThemeToggle overDarkHero={overDarkHero} />

            {user ? (
              <>
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    aria-label={t("nav.notifications")}
                    onClick={() => setNotifOpen(!notifOpen)}
                    className={`relative min-w-11 min-h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                      overDarkHero
                        ? "text-white/90 hover:bg-white/15"
                        : "text-[#435970] hover:bg-[#0F2942]/[0.06] hover:text-[#0F2942]"
                    }`}
                  >
                    <Bell size={19} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center tabular-nums-strict">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2.5 w-80 sm:w-96 glass-surface-strong rounded-2xl overflow-hidden z-50">
                      <div className="flex items-center justify-between px-4 py-3 border-b border-[#D8E2EC]/70">
                        <span className="text-sm font-bold text-[#0F2942]">
                          {t("nav.notifications")}
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllRead}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5ED7] hover:underline cursor-pointer"
                          >
                            <CheckCheck size={14} /> {t("nav.markAllRead")}
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-[#D8E2EC]/60">
                        {notifications.length === 0 ? (
                          <p className="p-6 text-center text-sm text-[#62778C]">
                            {t("nav.noNotifications")}
                          </p>
                        ) : (
                          notifications.map((item) => (
                            <button
                              key={item.notification_id}
                              type="button"
                              onClick={() => handleMarkRead(item)}
                              className={`w-full text-left px-4 py-3 hover:bg-white/75 transition-colors cursor-pointer flex items-start gap-3 ${
                                !item.is_read ? "bg-[#EBF3FF]/55" : ""
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                  !item.is_read ? "bg-[#0D6EFD]" : "bg-transparent"
                                }`}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-[#0F2942] leading-snug">
                                  {item.title}
                                </p>
                                <p className="text-xs text-[#435970] mt-0.5 line-clamp-2">
                                  {item.body}
                                </p>
                                <p className="text-[11px] text-[#62778C] mt-1">
                                  {formatRelativeTime(item.created_at, language)}
                                </p>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="relative hidden sm:block" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(!menuOpen)}
                    className={`flex items-center gap-2.5 min-h-11 pl-1.5 pr-3 rounded-xl border transition-colors cursor-pointer ${
                      overDarkHero
                        ? "border-white/25 bg-white/10 hover:bg-white/20 text-white"
                        : "border-[#D8E2EC] hover:border-[#B8C7D8] bg-white/80 text-[#0F2942]"
                    }`}
                  >
                    <Avatar
                      src={user.profile_image || user.avatar_url}
                      name={user.name}
                      size="sm"
                    />
                    <span className="text-sm font-semibold max-w-28 truncate">
                      {user.name}
                    </span>
                    <ChevronDown
                      size={15}
                      className={`transition-transform ${
                        overDarkHero ? "text-white/75" : "text-[#62778C]"
                      } ${menuOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {menuOpen && (
                    <div className="absolute right-0 mt-2.5 w-60 glass-surface-strong rounded-2xl p-2 z-50">
                      <div className="px-3 py-2.5 border-b border-[#D8E2EC]/70 mb-1">
                        <p className="text-sm font-bold text-[#0F2942] truncate">
                          {user.name}
                        </p>
                        <p className="text-xs text-[#62778C] truncate">
                          {user.email}
                        </p>
                        <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EEF3F8] text-[#0F2942]">
                          {user.role === "admin"
                            ? t("nav.roleAdmin")
                            : user.role === "provider"
                              ? t("nav.roleProvider")
                              : t("nav.roleUser")}
                        </span>
                      </div>

                      {user.role === "admin" && (
                        <Link
                          to="/admin"
                          className="flex items-center gap-2.5 min-h-10 px-3 rounded-xl text-sm font-semibold text-[#435970] hover:bg-white hover:text-[#0F2942] no-underline"
                        >
                          <ShieldCheck size={16} /> {t("nav.adminConsole")}
                        </Link>
                      )}

                      {user.role === "provider" && (
                        <Link
                          to="/dashboard"
                          className="flex items-center gap-2.5 min-h-10 px-3 rounded-xl text-sm font-semibold text-[#435970] hover:bg-white hover:text-[#0F2942] no-underline"
                        >
                          <Briefcase size={16} /> {t("nav.providerStudio")}
                        </Link>
                      )}

                      {user.role !== "admin" && (
                        <Link
                          to="/bookings"
                          className="flex items-center gap-2.5 min-h-10 px-3 rounded-xl text-sm font-semibold text-[#435970] hover:bg-white hover:text-[#0F2942] no-underline"
                        >
                          <CalendarCheck size={16} /> {t("nav.myBookings")}
                        </Link>
                      )}

                      <Link
                        to="/profile"
                        className="flex items-center gap-2.5 min-h-10 px-3 rounded-xl text-sm font-semibold text-[#435970] hover:bg-white hover:text-[#0F2942] no-underline"
                      >
                        <UserIcon size={16} /> {t("nav.accountSettings")}
                      </Link>

                      <div className="my-1 border-t border-[#D8E2EC]/70" />

                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2.5 min-h-10 px-3 rounded-xl text-sm font-semibold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <LogOut size={16} /> {t("nav.signOut")}
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link to="/login" className="no-underline">
                  <Button
                    variant="ghost"
                    size="sm"
                    className={
                      overDarkHero
                        ? "text-white hover:bg-white/15 hover:text-white"
                        : ""
                    }
                  >
                    {t("nav.signIn")}
                  </Button>
                </Link>
                <Link to="/register" className="no-underline">
                  <Button variant="primary" size="sm">
                    {t("nav.createAccount")}
                  </Button>
                </Link>
              </div>
            )}

            <button
              type="button"
              aria-label={t("common.openMenu")}
              onClick={() => setMobileOpen(true)}
              className={`lg:hidden min-w-11 min-h-11 rounded-xl flex items-center justify-center cursor-pointer ${
                overDarkHero
                  ? "text-white hover:bg-white/15"
                  : "text-[#0F2942] hover:bg-[#0F2942]/[0.06]"
              }`}
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[650] bg-[#0F2942]/50 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-80 max-w-[85vw] h-[100dvh] glass-surface-strong border-l-0 border-y-0 p-5 flex flex-col justify-between overflow-y-auto"
          >
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-[#D8E2EC]/70">
                <Link to="/" className="no-underline">
                  <BrandMark />
                </Link>
                <button
                  type="button"
                  aria-label={t("common.closeMenu")}
                  onClick={() => setMobileOpen(false)}
                  className="min-w-11 min-h-11 rounded-xl flex items-center justify-center text-[#435970] hover:bg-white cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {user && (
                <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/75 border border-white mt-4">
                  <Avatar
                    src={user.profile_image || user.avatar_url}
                    name={user.name}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0F2942] truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-[#62778C]">
                      {user.role === "admin"
                        ? t("nav.roleAdmin")
                        : user.role === "provider"
                          ? t("nav.roleProvider")
                          : t("nav.roleUser")}
                    </p>
                  </div>
                </div>
              )}

              <nav className="mt-5 flex flex-col gap-1">
                <Link
                  to="/services"
                  className="flex items-center gap-2.5 min-h-11 px-3.5 rounded-xl text-sm font-semibold text-[#0F2942] hover:bg-white no-underline"
                >
                  <Compass size={17} /> {t("nav.exploreServices")}
                </Link>
                {user && user.role !== "admin" && (
                  <>
                    <Link
                      to="/bookings"
                      className="flex items-center gap-2.5 min-h-11 px-3.5 rounded-xl text-sm font-semibold text-[#0F2942] hover:bg-white no-underline"
                    >
                      <CalendarCheck size={17} /> {t("nav.bookings")}
                    </Link>
                    <Link
                      to="/saved"
                      className="flex items-center gap-2.5 min-h-11 px-3.5 rounded-xl text-sm font-semibold text-[#0F2942] hover:bg-white no-underline"
                    >
                      <Bookmark size={17} /> {t("nav.savedProviders")}
                    </Link>
                  </>
                )}
                {user?.role === "provider" && (
                  <Link
                    to="/dashboard"
                    className="flex items-center gap-2.5 min-h-11 px-3.5 rounded-xl text-sm font-semibold text-[#0F2942] hover:bg-white no-underline"
                  >
                    <Briefcase size={17} /> {t("nav.providerStudio")}
                  </Link>
                )}
                {user?.role === "admin" && (
                  <Link
                    to="/admin"
                    className="flex items-center gap-2.5 min-h-11 px-3.5 rounded-xl text-sm font-semibold text-[#0F2942] hover:bg-white no-underline"
                  >
                    <ShieldCheck size={17} /> {t("nav.adminConsole")}
                  </Link>
                )}
                {user && (
                  <Link
                    to="/profile"
                    className="flex items-center gap-2.5 min-h-11 px-3.5 rounded-xl text-sm font-semibold text-[#0F2942] hover:bg-white no-underline"
                  >
                    <UserIcon size={17} /> {t("nav.accountSettings")}
                  </Link>
                )}
              </nav>
            </div>

            <div className="pt-5 border-t border-[#D8E2EC]/70 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <LanguageSwitcher align="left" direction="up" />
                <ThemeToggle showLabel />
              </div>

              {user ? (
                <Button
                  variant="outline"
                  onClick={handleSignOut}
                  className="w-full text-[#DC2626] border-[#DC2626]/30 hover:bg-[#FEF2F2] hover:border-[#DC2626]"
                >
                  <LogOut size={16} /> {t("nav.signOut")}
                </Button>
              ) : (
                <>
                  <Link to="/login" className="no-underline">
                    <Button variant="outline" className="w-full">
                      {t("nav.signIn")}
                    </Button>
                  </Link>
                  <Link to="/register" className="no-underline">
                    <Button variant="primary" className="w-full">
                      {t("nav.createAccount")}
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
