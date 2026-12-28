import {
  Activity, ChartNoAxesCombined, ChevronLeft, FileText, House, LayoutDashboard, MapPinned,
  Megaphone, MessageSquareWarning, Settings, Users, X,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import type { UserRole } from "../../types";

type LinkItem = { label: string; path: string; icon: typeof LayoutDashboard; badge?: string };

const navigationByRole: Record<UserRole, LinkItem[]> = {
  super_admin: [
    { label: "Dashboard", path: "/", icon: LayoutDashboard },
    { label: "Data Penduduk", path: "/penduduk", icon: Users },
    { label: "Manajemen RT/RW", path: "/wilayah", icon: MapPinned },
    { label: "Pelayanan Surat", path: "/surat", icon: FileText },
    { label: "Pengaduan", path: "/pengaduan", icon: MessageSquareWarning },
    { label: "Pengumuman", path: "/pengumuman", icon: Megaphone },
    { label: "Laporan", path: "/laporan", icon: ChartNoAxesCombined },
  ],
  admin_desa: [
    { label: "Dashboard", path: "/", icon: LayoutDashboard },
    { label: "Data Penduduk", path: "/penduduk", icon: Users },
    { label: "Manajemen RT/RW", path: "/wilayah", icon: MapPinned },
    { label: "Pelayanan Surat", path: "/surat", icon: FileText },
    { label: "Pengaduan", path: "/pengaduan", icon: MessageSquareWarning },
    { label: "Pengumuman", path: "/pengumuman", icon: Megaphone },
    { label: "Laporan", path: "/laporan", icon: ChartNoAxesCombined },
  ],
  ketua_rt_rw: [
    { label: "Dashboard", path: "/", icon: LayoutDashboard },
    { label: "Data Penduduk", path: "/penduduk", icon: Users },
    { label: "Pelayanan Surat", path: "/surat", icon: FileText },
    { label: "Pengaduan", path: "/pengaduan", icon: MessageSquareWarning },
    { label: "Pengumuman", path: "/pengumuman", icon: Megaphone },
    { label: "Laporan", path: "/laporan", icon: ChartNoAxesCombined },
  ],
  warga: [
    { label: "Beranda", path: "/", icon: LayoutDashboard },
    { label: "Data Saya", path: "/penduduk", icon: Users },
    { label: "Ajukan Surat", path: "/surat", icon: FileText },
    { label: "Pengaduan Saya", path: "/pengaduan", icon: MessageSquareWarning },
    { label: "Pengumuman", path: "/pengumuman", icon: Megaphone },
  ],
};

type Props = { open: boolean; onClose: () => void };

export function Sidebar({ open, onClose }: Props) {
  const { profile } = useAuth();
  const mainLinks = profile ? navigationByRole[profile.role] ?? [] : [];
  return (
    <>
      {open && <button aria-label="Tutup menu" className="sidebar-backdrop lg:hidden" onClick={onClose} />}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="flex h-[76px] items-center justify-between border-b border-slate-100 px-5">
          <NavLink to="/" className="flex items-center gap-3" onClick={onClose}>
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white shadow-sm"><House size={21} /></div>
            <div><p className="text-[15px] font-bold tracking-tight text-slate-900">Desa<span className="text-brand-600">Digital</span></p><p className="text-[10px] font-medium uppercase tracking-[.16em] text-slate-400">Village management</p></div>
          </NavLink>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:hidden" aria-label="Tutup sidebar"><X size={18} /></button>
        </div>
        <div className="px-4 pt-6">
          <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Menu utama</div>
          <nav className="space-y-1">
            {mainLinks.map(({ label, path, icon: Icon, badge }) => (
              <NavLink key={path} to={path} end={path === "/"} onClick={onClose}
                className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}>
                <Icon size={18} strokeWidth={1.8} /><span className="flex-1">{label}</span>
                {badge && <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600">{badge}</span>}
              </NavLink>
            ))}
          </nav>
          {profile?.role === "super_admin" && <><div className="mb-3 mt-8 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Preferensi</div><NavLink to="/pengaturan" onClick={onClose} className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}><Settings size={18} strokeWidth={1.8} /><span>Manajemen akun</span></NavLink></>}
        </div>
        <div className="mt-auto p-4">
          <div className="rounded-2xl bg-brand-50 p-4"><div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand-700"><Activity size={17} /></div><p className="text-xs font-bold text-slate-800">Pusat bantuan</p><p className="mt-1 text-[11px] leading-relaxed text-slate-500">Butuh bantuan menggunakan aplikasi Desa Digital?</p><button className="mt-3 text-[11px] font-bold text-brand-700 hover:text-brand-900">Pelajari panduan <ChevronLeft className="ml-1 inline rotate-180" size={13} /></button></div>
          <p className="mt-4 text-center text-[10px] text-slate-400">Desa Digital · Layanan Administrasi Desa</p>
        </div>
      </aside>
    </>
  );
}


