import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Megaphone, Pencil, Plus, Search, X } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../auth/AuthContext";
import { listAnnouncements, saveAnnouncement, type Announcement } from "../services/announcements";

const emptyAnnouncement = { title: "", summary: "", content: "", isPublished: false, authorUid: "", authorName: "" };
const inputClass = "mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

export function AnnouncementsPage() {
  const { user, profile } = useAuth();
  const [items, setItems] = useState<Announcement[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [draft, setDraft] = useState(emptyAnnouncement);
  const canManage = profile?.role === "super_admin" || profile?.role === "admin_desa";

  useEffect(() => {
    let active = true;
    async function load() {
      if (!profile) { setItems([]); setLoading(false); return; }
      setLoading(true); setError("");
      try { const result = await listAnnouncements(profile); if (active) setItems(result); }
      catch (loadError) { if (active) setError(loadError instanceof Error ? loadError.message : "Pengumuman gagal dimuat."); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [profile?.role]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("id");
    if (!term) return items;
    return items.filter((item) => item.title.toLocaleLowerCase("id").includes(term) || item.summary.toLocaleLowerCase("id").includes(term));
  }, [items, search]);

  function openNew() {
    setEditing(null);
    setDraft({ ...emptyAnnouncement, authorUid: user?.uid ?? "", authorName: profile?.displayName || user?.email || "Admin Desa" });
    setFormOpen(true);
  }

  function openEdit(item: Announcement) {
    setEditing(item);
    setDraft({ title: item.title, summary: item.summary, content: item.content, isPublished: item.isPublished, authorUid: item.authorUid, authorName: item.authorName });
    setFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage || !user || !profile) return;
    setSaving(true);
    try {
      await saveAnnouncement({ ...draft, authorUid: user.uid, authorName: profile.displayName || user.email || "Admin Desa" }, editing?.id);
      setItems(await listAnnouncements(profile));
      setFormOpen(false); setEditing(null); setDraft(emptyAnnouncement);
      toast.success(draft.isPublished ? "Pengumuman diterbitkan." : "Draf pengumuman disimpan.");
    } catch (saveError) { toast.error(saveError instanceof Error ? saveError.message : "Pengumuman gagal disimpan."); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 text-xs font-medium text-brand-700">Desa Digital / Modul</div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Informasi & Pengumuman</h1><p className="mt-1.5 text-sm text-slate-500">Informasi resmi desa yang dapat diterbitkan oleh admin.</p></div>{canManage && <button onClick={openNew} className="button-primary"><Plus size={16} /> Tulis pengumuman</button>}</div>
      {!profile && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Profil peran akun belum tersedia. Hubungi admin desa untuk memeriksa pengaturan akun Anda.</div>}
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
      {formOpen && canManage && <section className="panel p-5 md:p-6"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-base font-bold text-slate-900">{editing ? "Ubah pengumuman" : "Pengumuman baru"}</h2><p className="mt-1 text-xs text-slate-500">Simpan sebagai draf atau tandai untuk diterbitkan.</p></div><button type="button" onClick={() => setFormOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Tutup formulir"><X size={18} /></button></div><form onSubmit={handleSubmit} className="grid gap-4"><label className="text-xs font-semibold text-slate-700">Judul<input required className={inputClass} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label><label className="text-xs font-semibold text-slate-700">Ringkasan<input required className={inputClass} value={draft.summary} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} /></label><label className="text-xs font-semibold text-slate-700">Isi pengumuman<textarea required rows={6} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" value={draft.content} onChange={(event) => setDraft({ ...draft, content: event.target.value })} /></label><label className="flex items-center gap-2 text-xs font-semibold text-slate-700"><input type="checkbox" checked={draft.isPublished} onChange={(event) => setDraft({ ...draft, isPublished: event.target.checked })} className="h-4 w-4 accent-emerald-700" /> Terbitkan untuk pengguna</label><div className="flex gap-2"><button type="submit" disabled={saving} className="button-primary disabled:opacity-60">{saving ? "Menyimpan..." : draft.isPublished ? "Simpan & terbitkan" : "Simpan draf"}</button><button type="button" onClick={() => setFormOpen(false)} className="button-secondary">Batal</button></div></form></section>}
      <section className="panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-4 p-5 md:px-6"><div><h2 className="text-sm font-bold text-slate-900">Daftar pengumuman</h2><p className="mt-1 text-xs text-slate-400">{loading ? "Memuat data..." : `${filtered.length} pengumuman ditemukan`}</p></div><label className="relative block w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" placeholder="Cari pengumuman" /></label></div><div className="divide-y divide-slate-100">
        {!loading && filtered.map((item) => <article key={item.id} className="flex flex-wrap items-start justify-between gap-4 px-5 py-5 md:px-6"><div className="flex min-w-0 flex-1 gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700"><Megaphone size={17} /></div><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-bold text-slate-900">{item.title}</h3><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${item.isPublished ? "bg-brand-50 text-brand-700" : "bg-amber-50 text-amber-700"}`}>{item.isPublished ? "Terbit" : "Draf"}</span></div><p className="mt-1 text-xs text-slate-500">{item.summary}</p><p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-slate-600">{item.content}</p><p className="mt-3 text-[10px] text-slate-400">Oleh {item.authorName}</p></div></div>{canManage && <button onClick={() => openEdit(item)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50"><Pencil size={13} /> Ubah</button>}</article>)}
        {!loading && filtered.length === 0 && <div className="px-6 py-14 text-center text-sm text-slate-400">{error ? "Data belum dapat dimuat. Periksa akses akun atau hubungi admin desa." : "Belum ada pengumuman."}</div>}
        {loading && <div className="px-6 py-14 text-center text-sm text-slate-400">Memuat pengumuman...</div>}
      </div></section>
    </div>
  );
}
