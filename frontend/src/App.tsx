import React, { Suspense, lazy, useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { ErrorBoundary } from "./components/ui/ErrorBoundary";
import { Skeleton } from "./components/ui/Skeleton";
import { AppNavbar } from "./components/layout/AppNavbar";
import { Footer } from "./components/layout/Footer";
import { ProtectedRoute } from "./components/layout/ProtectedRoute";
import { AdminSidebarLayout } from "./components/layout/AdminSidebarLayout";

const HomePage = lazy(() =>
  import("./features/marketing/HomePage").then((m) => ({ default: m.HomePage })),
);
const ServicesExplorerPage = lazy(() =>
  import("./features/directory/ServicesExplorerPage").then((m) => ({
    default: m.ServicesExplorerPage,
  })),
);
const ProviderDetailPage = lazy(() =>
  import("./features/directory/ProviderDetailPage").then((m) => ({
    default: m.ProviderDetailPage,
  })),
);
const LoginPage = lazy(() =>
  import("./features/auth/LoginPage").then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import("./features/auth/RegisterPage").then((m) => ({
    default: m.RegisterPage,
  })),
);
const ForgotPasswordPage = lazy(() =>
  import("./features/auth/ForgotPasswordPage").then((m) => ({
    default: m.ForgotPasswordPage,
  })),
);
const ResetPasswordPage = lazy(() =>
  import("./features/auth/ResetPasswordPage").then((m) => ({
    default: m.ResetPasswordPage,
  })),
);
const BookingsPage = lazy(() =>
  import("./features/bookings/BookingsPage").then((m) => ({
    default: m.BookingsPage,
  })),
);
const BookingDetailPage = lazy(() =>
  import("./features/bookings/BookingDetailPage").then((m) => ({
    default: m.BookingDetailPage,
  })),
);
const SavedProvidersPage = lazy(() =>
  import("./features/account/SavedProvidersPage").then((m) => ({
    default: m.SavedProvidersPage,
  })),
);
const ProfileSettingsPage = lazy(() =>
  import("./features/account/ProfileSettingsPage").then((m) => ({
    default: m.ProfileSettingsPage,
  })),
);
const ProviderDashboardPage = lazy(() =>
  import("./features/provider/ProviderDashboardPage").then((m) => ({
    default: m.ProviderDashboardPage,
  })),
);
const ProviderVerificationPage = lazy(() =>
  import("./features/provider/ProviderVerificationPage").then((m) => ({
    default: m.ProviderVerificationPage,
  })),
);
const AdminOverviewPage = lazy(() =>
  import("./features/admin/AdminOverviewPage").then((m) => ({
    default: m.AdminOverviewPage,
  })),
);
const AdminCategoriesPage = lazy(() =>
  import("./features/admin/AdminCategoriesPage").then((m) => ({
    default: m.AdminCategoriesPage,
  })),
);
const AdminVerificationsPage = lazy(() =>
  import("./features/admin/AdminVerificationsPage").then((m) => ({
    default: m.AdminVerificationsPage,
  })),
);
const AdminUsersPage = lazy(() =>
  import("./features/admin/AdminUsersPage").then((m) => ({
    default: m.AdminUsersPage,
  })),
);
const NotFoundPage = lazy(() =>
  import("./features/system/NotFoundPage").then((m) => ({
    default: m.NotFoundPage,
  })),
);

const RouteFallback = () => (
  <main className="container-wide py-12 space-y-6">
    <Skeleton className="h-10 w-64" />
    <Skeleton className="h-64 w-full rounded-2xl" />
  </main>
);

const ScrollReset = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const GuestOnly: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <RouteFallback />;
  if (user) {
    if (user.role === "admin") return <Navigate to="/admin" replace />;
    if (user.role === "provider") return <Navigate to="/dashboard" replace />;
    return <Navigate to="/services" replace />;
  }
  return <>{children}</>;
};

const AppShell: React.FC = () => {
  const location = useLocation();
  const hideFooter =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/services");

  return (
    <div className="min-h-[100svh] flex flex-col">
      <ScrollReset />
      <AppNavbar />
      <div className="flex-1 flex flex-col">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            {/* Public Discovery */}
            <Route path="/" element={<HomePage />} />
            <Route path="/services" element={<ServicesExplorerPage />} />
            <Route
              path="/services/:categoryId"
              element={<ServicesExplorerPage />}
            />
            <Route
              path="/providers/:profileId"
              element={<ProviderDetailPage />}
            />

            {/* Auth */}
            <Route
              path="/login"
              element={
                <GuestOnly>
                  <LoginPage />
                </GuestOnly>
              }
            />
            <Route
              path="/register"
              element={
                <GuestOnly>
                  <RegisterPage />
                </GuestOnly>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <GuestOnly>
                  <ForgotPasswordPage />
                </GuestOnly>
              }
            />
            <Route
              path="/reset-password/:token"
              element={
                <GuestOnly>
                  <ResetPasswordPage />
                </GuestOnly>
              }
            />

            {/* Authenticated Client / Provider */}
            <Route
              path="/bookings"
              element={
                <ProtectedRoute allowedRoles={["user", "provider"]}>
                  <BookingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/bookings/:bookingId"
              element={
                <ProtectedRoute allowedRoles={["user", "provider", "admin"]}>
                  <BookingDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/saved"
              element={
                <ProtectedRoute allowedRoles={["user", "provider"]}>
                  <SavedProvidersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute allowedRoles={["user", "provider", "admin"]}>
                  <ProfileSettingsPage />
                </ProtectedRoute>
              }
            />

            {/* Provider Studio */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={["provider"]}>
                  <ProviderDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/provider-verify"
              element={
                <ProtectedRoute allowedRoles={["provider"]}>
                  <ProviderVerificationPage />
                </ProtectedRoute>
              }
            />

            {/* Admin Console */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminSidebarLayout>
                    <AdminOverviewPage />
                  </AdminSidebarLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/categories"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminSidebarLayout>
                    <AdminCategoriesPage />
                  </AdminSidebarLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/verifications"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminSidebarLayout>
                    <AdminVerificationsPage />
                  </AdminSidebarLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminSidebarLayout>
                    <AdminUsersPage />
                  </AdminSidebarLayout>
                </ProtectedRoute>
              }
            />

            {/* Backward-compatible legacy route redirects */}
            <Route path="/main" element={<Navigate to="/" replace />} />
            <Route path="/home" element={<Navigate to="/services" replace />} />
            <Route
              path="/provider-dashboard"
              element={<Navigate to="/dashboard" replace />}
            />
            <Route
              path="/admin-dashboard"
              element={<Navigate to="/admin" replace />}
            />
            <Route
              path="/admin-category"
              element={<Navigate to="/admin/categories" replace />}
            />
            <Route
              path="/admin/verification"
              element={<Navigate to="/admin/verifications" replace />}
            />

            {/* 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </div>
      {!hideFooter && <Footer />}
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ErrorBoundary>
          <BrowserRouter>
            <ToastProvider>
              <AuthProvider>
                <AppShell />
              </AuthProvider>
            </ToastProvider>
          </BrowserRouter>
        </ErrorBoundary>
      </LanguageProvider>
    </ThemeProvider>
  );
}
