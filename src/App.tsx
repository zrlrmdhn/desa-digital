import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { RequireAuth } from "./components/auth/RequireAuth";
import { RequireRole } from "./components/auth/RequireRole";
import { AppLayout } from "./components/layout/AppLayout";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { ResidentsPage } from "./pages/ResidentsPage";
import { RegionsPage } from "./pages/RegionsPage";
import { LettersPage } from "./pages/LettersPage";
import { ComplaintsPage } from "./pages/ComplaintsPage";
import { AnnouncementsPage } from "./pages/AnnouncementsPage";
import { ReportsPage } from "./pages/ReportsPage";
import { UserProfilesPage } from "./pages/UserProfilesPage";

const adminRoles = ["super_admin", "admin_desa"] as const;
const reportRoles = ["super_admin", "admin_desa", "ketua_rt_rw"] as const;

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/penduduk" element={<ResidentsPage />} />
            <Route path="/wilayah" element={<RequireRole allowed={[...adminRoles]}><RegionsPage /></RequireRole>} />
            <Route path="/surat" element={<LettersPage />} />
            <Route path="/pengaduan" element={<ComplaintsPage />} />
            <Route path="/pengumuman" element={<AnnouncementsPage />} />
            <Route path="/laporan" element={<RequireRole allowed={[...reportRoles]}><ReportsPage /></RequireRole>} />
            <Route path="/pengaturan" element={<RequireRole allowed={["super_admin"]}><UserProfilesPage /></RequireRole>} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
