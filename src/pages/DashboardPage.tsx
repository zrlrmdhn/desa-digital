import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, FilePlus2, MapPin, MessageSquareWarning, Plus, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { getDashboardData, type DashboardData } from "../services/dashboard";
import { StatCard } from "../components/dashboard/StatCard";
import type { LetterStatus } from "../services/letters";

const letterStatusLabels: Record<LetterStatus, string> = { menunggu_rt: "Menunggu RT", menunggu_rw: "Menunggu RW", diproses: "Diproses", selesai: "Selesai", ditolak: "Ditolak" };
const roleLabels = { super_admin: "Admin Sistem", admin_desa: "Admin Desa", ketua_rt_rw: "Ketua RT/RW", warga: "Warga" };

function statusClass(status: LetterStatus) {
  if (status === "selesai") return "bg-brand-50 text-brand-700";
  if (status === "diproses" || status === "menunggu_rw") return "bg-blue-50 text-blue-700";
  if (status === "ditolak") return "bg-rose-50 text-rose-700";
  return "bg-amber-50 text-amber-700";
}

function formatDate(timestamp?: { toDate: () => Date }) {
  return timestamp ? timestamp.toDate().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—";
}

export function DashboardPage() {
  const { user, profile } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user || !profile) { setData(null); setLoading(false); return; }
      setLoading(true); setError("");
      try { const result = await getDashboardData(user.uid, profile); if (active) setData(result); }
      catch (loadError) { if (active) setError(loadError instanceof Error ? loadError.message : "Ringkasan layanan gagal dimuat."); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [user?.uid, profile?.role, profile?.rtId, profile?.rwId]);

  if (!profile) return <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Profil peran akun belum tersedia. Hubungi admin desa untuk memeriksa pengaturan akun Anda.</div>;

  const count = (value?: number) => loading ? "—" : String(value ?? 0);
  const isWarga = profile.role === "warga";
  const isLeader = profile.role === "ketua_rt_rw";
  const roleTitle = isWarga ? "Beranda Warga" : isLeader ? `Ringkasan RT ${profile.rtId ?? "—"} / RW ${profile.rwId ?? "—"}` : "Dashboard Desa";
  const subtitle = isWarga
    ? "Akses cepat ke layanan dan pantau pengajuan Anda."
    : isLeader
      ? "Pantau pelayanan dan kondisi wilayah yang menjadi tanggung jawab Anda."
      : "Ringkasan pelayanan dan administrasi desa terkini.";
  const stats = isWarga ? [
    { label: "Profil Saya", value: data?.residentProfile ? "Terhubung" : "Belum ada", change: "Data warga", note: data?.residentProfile ? `RT ${data.residentProfile.rtId} / RW ${data.residentProfile.rwId}` : "hubungi admin desa", icon: "users", tone: "green" },
    { label: "Pengajuan Saya", value: count(data?.letterCount), change: `${data?.pendingLetters ?? 0} menunggu`, note: "surat yang Anda ajukan", icon: "file", tone: "blue" },
    { label: "Pengaduan Saya", value: count(data?.complaintCount), change: "laporan saya", note: "pantau tindak lanjutnya", icon: "message", tone: "orange" },
    { label: "Pengumuman", value: count(data?.announcementCount), change: "informasi desa", note: "terbaru", icon: "house", tone: "purple" },
  ] as const : isLeader ? [
    { label: "Penduduk Wilayah", value: count(data?.residentCount), change: "RT/RW Anda", note: "data yang dapat diakses", icon: "users", tone: "green" },
    { label: "Surat Perlu Tinjau", value: count(data?.pendingLetters), change: "belum selesai", note: "perlu ditindaklanjuti", icon: "file", tone: "blue" },
    { label: "Pengaduan Aktif", value: count(data?.activeComplaints), change: "belum selesai", note: "di wilayah Anda", icon: "message", tone: "orange" },
    { label: "Kepala Keluarga", value: count(data?.familyCount), change: "RT/RW Anda", note: "berdasarkan nomor KK", icon: "house", tone: "purple" },
  ] as const : [
    { label: "Total Penduduk", value: count(data?.residentCount), change: "Desa", note: "data kependudukan", icon: "users", tone: "green" },
    { label: "Kepala Keluarga", value: count(data?.familyCount), change: "Desa", note: "berdasarkan nomor KK", icon: "house", tone: "blue" },
    { label: "Pengajuan Surat", value: count(data?.letterCount), change: `${data?.pendingLetters ?? 0} menunggu`, note: "perlu ditinjau", icon: "file", tone: "orange" },
    { label: "Pengaduan Aktif", value: count(data?.activeComplaints), change: "belum selesai", note: "perlu tindak lanjut", icon: "message", tone: "purple" },
  ] as const;
  const populationData = [{ label: isLeader ? "Wilayah Anda" : "Desa", laki: data?.maleCount ?? 0, perempuan: data?.femaleCount ?? 0 }];
  const displayName = profile.displayName || user?.displayName || user?.email || "Pengguna";

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-2 flex items-center gap-2 text-xs font-medium text-brand-700"><MapPin size={13} /> {roleLabels[profile.role]}</div><h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-[28px]">{isWarga ? `Halo, ${displayName}` : roleTitle}</h1><p className="mt-1.5 text-sm text-slate-500">{subtitle}</p></div><div className="flex flex-wrap gap-2"><button className="button-secondary"><CalendarDays size={15} /> {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</button>{isWarga ? <><Link to="/surat" className="button-primary"><Plus size={16} /> Ajukan Surat</Link><Link to="/pengaduan" className="button-secondary"><MessageSquareWarning size={15} /> Buat Pengaduan</Link></> : isLeader ? <><Link to="/surat" className="button-primary"><FilePlus2 size={15} /> Tinjau Surat</Link><Link to="/pengaduan" className="button-secondary"><MessageSquareWarning size={15} /> Tindak Pengaduan</Link></> : <><Link to="/penduduk" className="button-primary"><Plus size={16} /> Data Penduduk</Link><Link to="/laporan" className="button-secondary">Lihat Laporan</Link></>}</div></div>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Ringkasan gagal dimuat: {error}</div>}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map((item) => <StatCard key={item.label} {...item} />)}</section>

      {isWarga ? <section className="grid gap-5 xl:grid-cols-[1fr_1fr]"><div className="panel p-5 md:p-6"><h2 className="text-sm font-bold text-slate-900">Data kependudukan saya</h2>{data?.residentProfile ? <div className="mt-5 space-y-3"><p className="text-lg font-bold text-slate-900">{data.residentProfile.fullName}</p><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] text-slate-400">Wilayah</p><p className="mt-1 text-xs font-semibold text-slate-700">RT {data.residentProfile.rtId} / RW {data.residentProfile.rwId}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] text-slate-400">Jenis kelamin</p><p className="mt-1 text-xs font-semibold text-slate-700">{data.residentProfile.gender}</p></div><div className="rounded-xl bg-slate-50 p-3 sm:col-span-2"><p className="text-[10px] text-slate-400">Alamat</p><p className="mt-1 text-xs font-semibold text-slate-700">{data.residentProfile.address}</p></div></div><Link to="/penduduk" className="mt-2 inline-flex items-center gap-2 text-xs font-semibold text-brand-700">Lihat data saya <ArrowRight size={13} /></Link></div> : <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-800">Data kependudukan belum dihubungkan dengan akun ini. Hubungi admin desa agar profil warga Anda dipasangkan.</div>}</div><div className="panel p-5 md:p-6"><div className="flex items-center justify-between"><div><h2 className="text-sm font-bold text-slate-900">Pengumuman desa</h2><p className="mt-1 text-xs text-slate-400">Informasi yang sudah diterbitkan</p></div><Link to="/pengumuman" className="rounded-lg p-2 text-brand-700 hover:bg-brand-50" aria-label="Buka pengumuman"><ArrowRight size={16} /></Link></div><div className="mt-5 space-y-4">{loading && <p className="text-xs text-slate-400">Memuat pengumuman...</p>}{!loading && data?.recentAnnouncements.length === 0 && <p className="py-8 text-center text-xs text-slate-400">Belum ada pengumuman.</p>}{data?.recentAnnouncements.map((item) => <article key={item.id} className="border-b border-slate-100 pb-3 last:border-0"><h3 className="text-xs font-semibold text-slate-800">{item.title}</h3><p className="mt-1 text-[11px] text-slate-500">{item.summary}</p></article>)}</div></div></section> : <section className="grid gap-5 xl:grid-cols-[1.1fr_1fr]"><div className="panel p-5 md:p-6"><div><h2 className="text-sm font-bold text-slate-900">Komposisi penduduk</h2><p className="mt-1 text-xs text-slate-400">{isLeader ? "Data yang dapat diakses di wilayah Anda" : "Ringkasan penduduk desa terkini"}</p></div><div className="mt-5 h-[245px] w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={populationData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}><CartesianGrid stroke="#eef2f6" vertical={false} strokeDasharray="4 4" /><XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 10 }} allowDecimals={false} /><Tooltip contentStyle={{ border: "1px solid #e2e8f0", borderRadius: 12, fontSize: 12 }} /><Bar dataKey="laki" name="Laki-laki" fill="#15966d" radius={[5, 5, 0, 0]} /><Bar dataKey="perempuan" name="Perempuan" fill="#38bdf8" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div><div className="mt-2 flex gap-5 text-[11px] text-slate-500"><span>Laki-laki: {data?.maleCount ?? 0}</span><span>Perempuan: {data?.femaleCount ?? 0}</span></div></div><div className="panel p-5 md:p-6"><div className="flex items-start justify-between"><div><h2 className="text-sm font-bold text-slate-900">Pengaduan terbaru</h2><p className="mt-1 text-xs text-slate-400">{isLeader ? "Pengaduan di wilayah Anda" : "Laporan yang perlu dipantau"}</p></div><Link to="/pengaduan" className="rounded-lg p-2 text-brand-700 hover:bg-brand-50" aria-label="Buka pengaduan"><ArrowRight size={16} /></Link></div><div className="mt-5 space-y-4">{loading && <p className="text-xs text-slate-400">Memuat pengaduan...</p>}{!loading && data?.recentComplaints.length === 0 && <p className="py-8 text-center text-xs text-slate-400">Belum ada pengaduan.</p>}{data?.recentComplaints.map((item) => <div key={item.id} className="flex gap-3 border-b border-slate-100 pb-3 last:border-0"><span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500 ring-4 ring-amber-50" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-slate-800">{item.title}</p><p className="mt-1 truncate text-[11px] text-slate-500">{item.reporterName} · {item.category}</p><p className="mt-1 text-[10px] text-slate-400">Status: {item.status}</p></div></div>)}</div></div></section>}

      <section className="panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 p-5 md:px-6"><div><h2 className="text-sm font-bold text-slate-900">{isWarga ? "Pengajuan surat saya" : "Pengajuan surat terbaru"}</h2><p className="mt-1 text-xs text-slate-400">{isWarga ? "Status pengajuan milik Anda" : "Data terbaru dari Firestore"}</p></div><Link to="/surat" className="button-secondary !h-8 !px-3 !text-[11px]">{isWarga ? "Buka layanan surat" : "Lihat semua"} <ArrowRight size={13} /></Link></div><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-400"><tr><th className="px-6 py-3">Pemohon</th><th className="px-4 py-3">Jenis surat</th><th className="px-4 py-3">Tanggal</th><th className="px-4 py-3">Status</th><th className="px-6 py-3 text-right">Wilayah</th></tr></thead><tbody className="divide-y divide-slate-100">{loading && <tr><td colSpan={5} className="px-6 py-10 text-center text-xs text-slate-400">Memuat pengajuan...</td></tr>}{!loading && data?.recentLetters.length === 0 && <tr><td colSpan={5} className="px-6 py-10 text-center text-xs text-slate-400">Belum ada pengajuan surat.</td></tr>}{data?.recentLetters.map((request) => <tr key={request.id} className="hover:bg-slate-50/70"><td className="px-6 py-3.5 text-xs font-semibold text-slate-800">{request.requesterName}</td><td className="px-4 py-3.5 text-xs text-slate-500">{request.letterType}</td><td className="px-4 py-3.5 text-xs text-slate-500">{formatDate(request.createdAt)}</td><td className="px-4 py-3.5"><span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusClass(request.status)}`}>{letterStatusLabels[request.status] ?? request.status}</span></td><td className="px-6 py-3.5 text-right text-xs text-slate-500">{request.rtId}/{request.rwId}</td></tr>)}</tbody></table></div></section>

      <section className="grid gap-4 md:grid-cols-3"><div className="rounded-2xl bg-brand-700 p-5 text-white md:col-span-2"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-medium text-brand-100">Pusat layanan desa</p><h3 className="mt-2 max-w-md text-lg font-bold">Pelayanan publik lebih mudah, cepat, dan transparan.</h3><p className="mt-2 max-w-lg text-xs leading-relaxed text-brand-100">Kelola administrasi dan kebutuhan masyarakat melalui satu sistem terintegrasi.</p><Link to="/surat" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-brand-800 hover:bg-brand-50">{isWarga ? "Lihat layanan surat" : "Buka pelayanan surat"} <ArrowRight size={14} /></Link></div><div className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/10 sm:flex"><FilePlus2 size={38} strokeWidth={1.2} /></div></div></div><div className="panel flex flex-col justify-between p-5"><div><div className="grid h-9 w-9 place-items-center rounded-xl bg-sky-50 text-sky-700"><Users size={18} /></div><h3 className="mt-3 text-sm font-bold text-slate-900">{isWarga ? "Wilayah saya" : "Data wilayah"}</h3><p className="mt-1 text-xs leading-relaxed text-slate-500">{isWarga ? `RT ${profile.rtId ?? "—"} / RW ${profile.rwId ?? "—"}` : "Pantau data berdasarkan RT dan RW."}</p></div>{!isWarga && <Link to="/wilayah" className="mt-5 flex items-center gap-2 text-xs font-bold text-brand-700">Kelola wilayah <ArrowRight size={14} /></Link>}</div></section>
    </div>
  );
}

