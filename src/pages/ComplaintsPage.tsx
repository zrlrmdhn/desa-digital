import { useEffect, useMemo, useState, type FormEvent } from "react";
import { MessageSquareWarning, Plus, Search, X } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../auth/AuthContext";
import { createComplaint, listComplaints, updateComplaint, type ComplaintRecord, type ComplaintStatus } from "../services/complaints";

const categories = ["Infrastruktur", "Kebersihan", "Keamanan", "Administrasi", "Lainnya"];
const statusLabels: Record<ComplaintStatus, string> = { menunggu: "Menunggu", diproses: "Diproses", selesai: "Selesai", ditolak: "Ditolak" };
const inputClass = "mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

export function ComplaintsPage() {
  const { user, profile } = useAuth();
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reviewingId, setReviewingId] = useState("");
  const [draft, setDraft] = useState({ title: "", category: categories[0], description: "" });
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const canCreate = profile?.role === "warga";
  const canReview = profile?.role === "super_admin" || profile?.role === "admin_desa" || profile?.role === "ketua_rt_rw";

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user || !profile) { setComplaints([]); setLoading(false); return; }
      setLoading(true); setError("");
      try { const result = await listComplaints(user.uid, profile); if (active) setComplaints(result); }
      catch (loadError) { if (active) setError(loadError instanceof Error ? loadError.message : "Pengaduan gagal dimuat."); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [user?.uid, profile?.role, profile?.rtId, profile?.rwId]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("id");
    if (!term) return complaints;
    return complaints.filter((item) => item.title.toLocaleLowerCase("id").includes(term) || item.category.toLocaleLowerCase("id").includes(term) || item.reporterName.toLocaleLowerCase("id").includes(term));
  }, [complaints, search]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !profile || !canCreate) return;
    if (!profile.rtId || !profile.rwId) { toast.error("Profil warga perlu dilengkapi dengan RT dan RW."); return; }
    setSaving(true);
    try {
      await createComplaint({ reporterUid: user.uid, reporterName: profile.displayName || user.displayName || user.email || "Warga", title: draft.title.trim(), category: draft.category, description: draft.description.trim(), rtId: profile.rtId, rwId: profile.rwId });
      setComplaints(await listComplaints(user.uid, profile)); setFormOpen(false); setDraft({ title: "", category: categories[0], description: "" }); toast.success("Pengaduan berhasil dikirim.");
    } catch (saveError) { toast.error(saveError instanceof Error ? saveError.message : "Pengaduan gagal disimpan."); }
    finally { setSaving(false); }
  }

  async function handleReview(item: ComplaintRecord, status: ComplaintStatus) {
    if (!user || !profile) return;
    setReviewingId(item.id);
    try { await updateComplaint(item.id, status, user.uid, reviewNotes[item.id] ?? ""); setComplaints(await listComplaints(user.uid, profile)); toast.success("Status pengaduan diperbarui."); }
    catch (reviewError) { toast.error(reviewError instanceof Error ? reviewError.message : "Status pengaduan gagal diperbarui."); }
    finally { setReviewingId(""); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 text-xs font-medium text-brand-700">Desa Digital / Modul</div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Pengaduan Masyarakat</h1><p className="mt-1.5 text-sm text-slate-500">Sampaikan laporan dan pantau tindak lanjutnya.</p></div>{canCreate && <button onClick={() => setFormOpen(true)} className="button-primary"><Plus size={16} /> Buat pengaduan</button>}</div>
      {!profile && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Profil peran akun belum tersedia. Hubungi admin desa untuk memeriksa pengaturan akun Anda.</div>}
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
      {formOpen && canCreate && <section className="panel p-5 md:p-6"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-base font-bold text-slate-900">Buat pengaduan</h2><p className="mt-1 text-xs text-slate-500">Pengaduan akan dikaitkan dengan wilayah pada profil Anda.</p></div><button type="button" onClick={() => setFormOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Tutup formulir"><X size={18} /></button></div><form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-700">Judul<input required className={inputClass} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label><label className="text-xs font-semibold text-slate-700">Kategori<select className={inputClass} value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label className="text-xs font-semibold text-slate-700 sm:col-span-2">Keterangan<textarea required rows={4} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label><div className="flex gap-2 sm:col-span-2"><button type="submit" disabled={saving} className="button-primary disabled:opacity-60">{saving ? "Mengirim..." : "Kirim pengaduan"}</button><button type="button" onClick={() => setFormOpen(false)} className="button-secondary">Batal</button></div></form></section>}
      <section className="panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-4 p-5 md:px-6"><div><h2 className="text-sm font-bold text-slate-900">Daftar pengaduan</h2><p className="mt-1 text-xs text-slate-400">{loading ? "Memuat data..." : `${filtered.length} laporan ditemukan`}</p></div><label className="relative block w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" placeholder="Cari judul, kategori, pemohon" /></label></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left"><thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-400"><tr><th className="px-6 py-3">Laporan</th><th className="px-4 py-3">Pelapor</th><th className="px-4 py-3">RT/RW</th><th className="px-4 py-3">Status</th><th className="px-6 py-3 text-right">Tindak lanjut</th></tr></thead><tbody className="divide-y divide-slate-100">
          {!loading && filtered.map((item) => <tr key={item.id} className="align-top hover:bg-slate-50/70"><td className="px-6 py-3.5"><div className="flex items-start gap-3"><div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-700"><MessageSquareWarning size={15} /></div><div><p className="text-xs font-semibold text-slate-800">{item.title}</p><p className="mt-1 text-[10px] text-slate-400">{item.category} · {item.description}</p></div></div></td><td className="px-4 py-3.5 text-xs text-slate-600">{item.reporterName}</td><td className="px-4 py-3.5 text-xs text-slate-500">{item.rtId}/{item.rwId}</td><td className="px-4 py-3.5"><span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{statusLabels[item.status] ?? item.status}</span>{item.responseNote && <p className="mt-1 max-w-44 text-[10px] text-slate-400">{item.responseNote}</p>}</td><td className="px-6 py-3.5 text-right">{canReview && <div className="flex min-w-36 flex-col items-end gap-2"><select value={reviewNotes[`status:${item.id}`] ?? item.status} onChange={(event) => setReviewNotes({ ...reviewNotes, [`status:${item.id}`]: event.target.value })} className="h-8 rounded-lg border border-slate-200 px-2 text-[10px]"><option value="menunggu">Menunggu</option><option value="diproses">Diproses</option><option value="selesai">Selesai</option><option value="ditolak">Ditolak</option></select><input value={reviewNotes[item.id] ?? ""} onChange={(event) => setReviewNotes({ ...reviewNotes, [item.id]: event.target.value })} className="h-8 w-full rounded-lg border border-slate-200 px-2 text-[10px]" placeholder="Catatan (opsional)" /><button disabled={reviewingId === item.id} onClick={() => void handleReview(item, (reviewNotes[`status:${item.id}`] ?? item.status) as ComplaintStatus)} className="rounded-lg px-2.5 py-1.5 text-[10px] font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-50">Simpan status</button></div>}</td></tr>)}
          {!loading && filtered.length === 0 && <tr><td colSpan={5} className="px-6 py-14 text-center text-sm text-slate-400">{error ? "Data belum dapat dimuat. Periksa akses akun atau hubungi admin desa." : "Belum ada pengaduan."}</td></tr>}
          {loading && <tr><td colSpan={5} className="px-6 py-14 text-center text-sm text-slate-400">Memuat pengaduan...</td></tr>}
        </tbody></table></div>
      </section>
    </div>
  );
}
