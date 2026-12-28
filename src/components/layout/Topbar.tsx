import { Bell, LogOut, Menu, Search } from "lucide-react";
import { useAuth } from "../../auth/AuthContext";
import toast from "react-hot-toast";

type Props = { onMenuClick: () => void };
const roleLabels = { super_admin: "Super admin", admin_desa: "Admin desa", ketua_rt_rw: "Ketua RT/RW", warga: "Warga" };

export function Topbar({ onMenuClick }: Props) {
  const { user, profile, logout } = useAuth();

  async function handleLogout() {
    try { await logout(); toast.success("Anda telah keluar."); }
    catch { toast.error("Tidak dapat keluar. Coba lagi."); }
  }

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-100 bg-white/90 px-4 backdrop-blur md:px-8">
      <div className="flex items-center gap-3"><button onClick={onMenuClick} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Buka menu"><Menu size={21} /></button><div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex"><span>Workspace</span><span>/</span><span className="font-semibold text-slate-700">Administrasi Desa</span></div><div className="text-sm font-bold text-slate-800 sm:hidden">Desa Digital</div></div>
      <div className="flex items-center gap-2 md:gap-4"><button className="hidden h-10 w-64 items-center gap-2 rounded-xl border border-slate-200 px-3 text-left text-xs text-slate-400 transition hover:border-brand-300 md:flex"><Search size={16} /><span className="flex-1">Cari menu atau data...</span><kbd className="rounded border bg-slate-50 px-1.5 py-0.5 text-[10px]">⌘ K</kbd></button><button className="relative grid h-10 w-10 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100" aria-label="Notifikasi"><Bell size={19} /><span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-rose-500" /></button><div className="hidden h-8 w-px bg-slate-200 sm:block" /><div className="flex items-center gap-2 rounded-xl p-1.5"><div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-100 text-xs font-bold uppercase text-brand-800">{(profile?.displayName?.[0] ?? user?.email?.[0] ?? "A")}</div><div className="hidden max-w-40 text-left sm:block"><p className="truncate text-xs font-bold text-slate-800">{profile?.displayName || user?.email || "Pengguna"}</p><p className="text-[10px] text-slate-400">{profile ? roleLabels[profile.role] : "Memuat peran..."}</p></div><button onClick={handleLogout} className="ml-1 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-rose-600" aria-label="Keluar" title="Keluar"><LogOut size={16} /></button></div></div>
    </header>
  );
}
