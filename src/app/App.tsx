import { useEffect, type ReactNode } from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";

import AdminLayout from "../layouts/AdminLayout";
import MinisterLayout from "../layouts/MinisterLayout";
import AdminActivityPage from "../modules/admin/pages/AdminActivityPage";
import AdminOverviewPage from "../modules/admin/pages/AdminOverviewPage";
import AdminSystemPage from "../modules/admin/pages/AdminSystemPage";
import AdminUsersPage from "../modules/admin/pages/AdminUsersPage";
import MinisterDashboardPage from "../modules/minister/pages/MinisterDashboardPage";
import ForgotPasswordPage from "../pages/ForgotPasswordPage";
import NotFoundPage from "../pages/NotFoundPage";
import PasswordTokenPage from "../pages/PasswordTokenPage";
import SettingsPage from "../pages/SettingsPage";
import {
  getAccessToken,
  homeRouteForRole,
  isAuthed,
  isMinister,
  isSystemAdmin,
  LOCAL_MINISTER_ACCESS_TOKEN,
  LOCAL_MINISTER_EMAIL,
  LOCAL_MINISTER_FIRST_NAME,
  LOCAL_MINISTER_LAST_NAME,
  LOCAL_MINISTER_NAME,
  loginWithSession,
} from "./auth";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return null;
}

function RequireAuth({ children }: { children: ReactNode }) {
  if (!isAuthed()) return <Navigate to="/minister" replace />;
  return <>{children}</>;
}

function HomeRedirect() {
  return <Navigate to={isAuthed() ? homeRouteForRole() : "/minister"} replace />;
}

function RequireSystemAdmin({ children }: { children: ReactNode }) {
  if (!isSystemAdmin()) return <Navigate to={homeRouteForRole()} replace />;
  return <>{children}</>;
}

function RequireMinisterPortal({ children }: { children: ReactNode }) {
  if (isSystemAdmin()) return <Navigate to={homeRouteForRole()} replace />;
  return <>{children}</>;
}

export default function App() {
  const navigate = useNavigate();

  if (
    !isAuthed() ||
    (getAccessToken() === LOCAL_MINISTER_ACCESS_TOKEN &&
      localStorage.getItem("user_name") !== LOCAL_MINISTER_NAME)
  ) {
    loginWithSession({
      role: "MINISTER",
      email: LOCAL_MINISTER_EMAIL,
      name: LOCAL_MINISTER_NAME,
      firstName: LOCAL_MINISTER_FIRST_NAME,
      lastName: LOCAL_MINISTER_LAST_NAME,
      accessToken: LOCAL_MINISTER_ACCESS_TOKEN,
    });
  }

  const logout = () => navigate("/minister", { replace: true });

  const goSettings = () => navigate("/settings");
  const goDashboard = () => navigate(homeRouteForRole());

  return (
    <>
      <ScrollToTop />

      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<Navigate to="/minister" replace />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route
          path="/reset-password"
          element={<PasswordTokenPage mode="reset" />}
        />
        <Route
          path="/setup-password"
          element={<PasswordTokenPage mode="setup" />}
        />

        <Route
          path="/minister"
          element={
            <RequireAuth>
              <RequireMinisterPortal>
                <MinisterDashboardPage
                  onOpenSettings={goSettings}
                  onLogout={logout}
                />
              </RequireMinisterPortal>
            </RequireAuth>
          }
        />

        <Route
          path="/admin"
          element={
            <RequireAuth>
              <RequireSystemAdmin>
                <AdminLayout currentPage="overview" onLogout={logout}>
                  <AdminOverviewPage />
                </AdminLayout>
              </RequireSystemAdmin>
            </RequireAuth>
          }
        />

        <Route
          path="/admin/users"
          element={
            <RequireAuth>
              <RequireSystemAdmin>
                <AdminLayout currentPage="users" onLogout={logout}>
                  <AdminUsersPage />
                </AdminLayout>
              </RequireSystemAdmin>
            </RequireAuth>
          }
        />

        <Route
          path="/admin/activity"
          element={
            <RequireAuth>
              <RequireSystemAdmin>
                <AdminLayout currentPage="activity" onLogout={logout}>
                  <AdminActivityPage />
                </AdminLayout>
              </RequireSystemAdmin>
            </RequireAuth>
          }
        />

        <Route
          path="/admin/system"
          element={
            <RequireAuth>
              <RequireSystemAdmin>
                <AdminLayout currentPage="system" onLogout={logout}>
                  <AdminSystemPage />
                </AdminLayout>
              </RequireSystemAdmin>
            </RequireAuth>
          }
        />

        <Route
          path="/admin/settings"
          element={
            <RequireAuth>
              <RequireSystemAdmin>
                <AdminLayout currentPage="settings" onLogout={logout}>
                  <SettingsPage onLogout={logout} />
                </AdminLayout>
              </RequireSystemAdmin>
            </RequireAuth>
          }
        />

        <Route
          path="/settings"
          element={
            <RequireAuth>
              {isSystemAdmin() ? (
                <Navigate to="/admin/settings" replace />
              ) : isMinister() ? (
                <MinisterLayout
                  onLogout={logout}
                  onOpenSettings={goSettings}
                  onGoDashboard={goDashboard}
                  currentPage="settings"
                >
                  <SettingsPage onLogout={logout} />
                </MinisterLayout>
              ) : (
                <div className="min-h-screen bg-background">
                  <SettingsPage onLogout={logout} />
                </div>
              )}
            </RequireAuth>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
