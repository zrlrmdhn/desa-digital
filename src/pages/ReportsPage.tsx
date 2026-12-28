import { useEffect, useState } from "react";
import { Download, FileBarChart2 } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../auth/AuthContext";
import { listResidents } from "../services/residents";
import { listLetterRequests } from "../services/letters";
import { listComplaints } from "../services/complaints";

type ReportRow = { rtId: string; rwId: string; residents: number; families: Set<string>; letters: number; activeComplaints: number };

function csvCell(value: string | number) {
  const text = String(value).replace(/"/g, '""');
  return `"${text}"`;
}

export function ReportsPage() {
  const { user, profile } = useAuth();
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user || !profile) { setRows([]); setLoading(false); return; }
      setLoading(true); setError("");
      try {
        const [residents, letters, complaints] = await Promise.all([
          listResidents(user.uid, profile), listLetterRequests(user.uid, profile), listComplaints(user.uid, profile),
        ]);
        const grouped = new Map<string, ReportRow>();
        function rowFor(rtId: string, rwId: string) {
          const key = `${rwId}/${rtId}`;
          let row = grouped.get(key);
          if (!row) { row = { rtId, rwId, residents: 0, families: new Set(), letters: 0, activeComplaints: 0 }; grouped.set(key, row); }
          return row;
        }
        residents.forEach((resident) => { const row = rowFor(resident.rtId, resident.rwId); row.residents += 1; if (resident.kkNumber) row.families.add(resident.kkNumber); });
        letters.forEach((letter) => { rowFor(letter.rtId, letter.rwId).letters += 1; });
        complaints.forEach((complaint) => { if (complaint.status !== "selesai" && complaint.status !== "ditolak") rowFor(complaint.rtId, complaint.rwId).activeComplaints += 1; });
        const result = [...grouped.values()].sort((a, b) => a.rwId.localeCompare(b.rwId, "id") || a.rtId.localeCompare(b.rtId, "id"));
        if (active) setRows(result);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Laporan gagal dimuat.");
      } finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [user?.uid, profile?.role, profile?.rtId, profile?.rwId]);

  function exportCsv() {
    const lines = [
      ["RW", "RT", "Penduduk", "Kepala Keluarga", "Pengajuan Surat", "Pengaduan Aktif"].map(csvCell).join(","),
      ...rows.map((row) => [row.rwId, row.rtId, row.residents, row.families.size, row.letters, row.activeComplaints].map(csvCell).join(",")),
    ];
    const blob = new Blob([`\uFEFF${lines.join("\r\n")}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "laporan-desa.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Rekap agregat diunduh.");
  }

  const totalResidents = rows.reduce((sum, row) => sum + row.residents, 0);
  const totalFamilies = rows.reduce((sum, row) => sum + row.families.size, 0);
  const totalLetters = rows.reduce((sum, row) => sum + row.letters, 0);
  const totalComplaints = rows.reduce((sum, row) => sum + row.activeComplaints, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 text-xs font-medium text-brand-700">Desa Digital / Modul</div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Laporan</h1><p className="mt-1.5 text-sm text-slate-500">Rekap data sesuai wilayah dan hak akses akun Anda.</p></div><button onClick={exportCsv} disabled={loading || rows.length === 0} className="button-primary disabled:cursor-not-allowed disabled:opacity-50"><Download size={15} /> Unduh CSV</button></div>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Laporan gagal dimuat: {error}</div>}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><div className="panel p-5"><p className="text-xs text-slate-500">Penduduk</p><p className="mt-2 text-2xl font-bold text-slate-900">{loading ? "—" : totalResidents}</p></div><div className="panel p-5"><p className="text-xs text-slate-500">Kepala keluarga</p><p className="mt-2 text-2xl font-bold text-slate-900">{loading ? "—" : totalFamilies}</p></div><div className="panel p-5"><p className="text-xs text-slate-500">Pengajuan surat</p><p className="mt-2 text-2xl font-bold text-slate-900">{loading ? "—" : totalLetters}</p></div><div className="panel p-5"><p className="text-xs text-slate-500">Pengaduan aktif</p><p className="mt-2 text-2xl font-bold text-slate-900">{loading ? "—" : totalComplaints}</p></div></section>
      <section className="panel overflow-hidden"><div className="flex items-center gap-3 p-5 md:px-6"><div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-700"><FileBarChart2 size={17} /></div><div><h2 className="text-sm font-bold text-slate-900">Rekap per wilayah</h2><p className="mt-1 text-xs text-slate-400">Laporan hanya memuat jumlah, tanpa identitas penduduk.</p></div></div><div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left"><thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-400"><tr><th className="px-6 py-3">Wilayah</th><th className="px-4 py-3">Penduduk</th><th className="px-4 py-3">KK</th><th className="px-4 py-3">Surat</th><th className="px-6 py-3 text-right">Pengaduan aktif</th></tr></thead><tbody className="divide-y divide-slate-100">{loading && <tr><td colSpan={5} className="px-6 py-12 text-center text-xs text-slate-400">Memuat laporan...</td></tr>}{!loading && rows.map((row) => <tr key={`${row.rwId}-${row.rtId}`} className="text-xs text-slate-600"><td className="px-6 py-3.5 font-semibold text-slate-800">RT {row.rtId} / RW {row.rwId}</td><td className="px-4 py-3.5">{row.residents}</td><td className="px-4 py-3.5">{row.families.size}</td><td className="px-4 py-3.5">{row.letters}</td><td className="px-6 py-3.5 text-right">{row.activeComplaints}</td></tr>)}{!loading && rows.length === 0 && <tr><td colSpan={5} className="px-6 py-12 text-center text-xs text-slate-400">Belum ada data untuk direkap.</td></tr>}</tbody></table></div></section>
    </div>
  );
}

