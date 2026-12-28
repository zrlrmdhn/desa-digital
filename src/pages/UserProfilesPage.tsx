import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Pencil, Plus, ShieldCheck, X } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../auth/AuthContext";
import { listUserProfiles, saveUserProfile, type UserProfileRecord } from "../services/userProfiles";
import type { UserRole } from "../types";

const roles: { value: UserRole; label: string }[] = [
  { value: "super_admin", label: "Super admin" },
  { value: "admin_desa", label: "Admin desa" },
  { value: "ketua_rt_rw", label: "Ketua RT/RW" },
  { value: "warga", label: "Warga" },
];
const roleLabels = Object.fromEntries(roles.map((role) => [role.value, role.label])) as Record<UserRole, string>;
const inputClass = "mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

function maskHouseholdNumber(value?: string) {
  if (!value) return "Belum diatur";
  return `${"•".repeat(Math.max(0, value.length - 4))}${value.slice(-4)}`;
}

type Draft = { uid: string; displayName: string; role: UserRole; leaderScope: "rt" | "rw"; rtId: string; rwId: string; kkNumber: string };
const emptyDraft: Draft = { uid: "", displayName: "", role: "warga", leaderScope: "rt", rtId: "", rwId: "", kkNumber: "" };

export function UserProfilesPage() {
  const { user, profile: currentProfile } = useAuth();
  const [profiles, setProfiles] = useState<UserProfileRecord[]>([]);
  const [roleFilter, setRoleFilter] = useState<"semua" | UserRole>("semua");
  const [nameOrder, setNameOrder] = useState<"asc" | "desc">("asc");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const isSuperAdmin = currentProfile?.role === "super_admin";

  const sortedProfiles = useMemo(() => {
    const roleRank = new Map(roles.map((role, index) => [role.value, index]));
    return profiles
      .filter((item) => roleFilter === "semua" || item.role === roleFilter)
      .sort((a, b) => {
        const roleDifference = (roleRank.get(a.role) ?? roles.length) - (roleRank.get(b.role) ?? roles.length);
        if (roleDifference !== 0) return roleDifference;
        return (a.displayName || "").localeCompare(b.displayName || "", "id", { sensitivity: "base" }) * (nameOrder === "asc" ? 1 : -1);
      });
  }, [profiles, roleFilter, nameOrder]);

  useEffect(() => {
    if (!isSuperAdmin || !user || !currentProfile) { setLoading(false); return; }
    let active = true;
    listUserProfiles()
      .then((result) => { if (active) setProfiles(result); })
      .catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : "Profil akun gagal dimuat."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isSuperAdmin, user?.uid, currentProfile?.role]);

  function openNew() { setEditing(false); setDraft(emptyDraft); setFormOpen(true); }
  function openEdit(item: UserProfileRecord) {
    setEditing(true);
    setDraft({ uid: item.uid, displayName: item.displayName ?? "", role: item.role, leaderScope: item.leaderScope ?? "rt", rtId: item.rtId ?? "", rwId: item.rwId ?? "", kkNumber: item.kkNumber ?? "" });
    setFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isSuperAdmin) return;
    if (draft.role === "warga" && (!/^\d{3}$/.test(draft.rtId.trim()) || !/^\d{3}$/.test(draft.rwId.trim()))) {
      toast.error("Nomor RT dan RW warga harus masing-masing terdiri dari tepat 3 angka, misalnya 001."); return;
    }
    if (draft.role === "ketua_rt_rw" && (!/^\d{3}$/.test(draft.rwId.trim()) || (draft.leaderScope === "rt" && !/^\d{3}$/.test(draft.rtId.trim())))) {
      toast.error("Wilayah ketua harus diisi dengan nomor RT/RW tiga angka yang benar."); return;
    }
    if (draft.role === "warga" && !/^\d{16}$/.test(draft.kkNumber.trim())) {
      toast.error("Nomor KK akun warga harus terdiri dari tepat 16 angka."); return;
    }
    setSaving(true);
    try {
      await saveUserProfile(draft.uid, {
        role: draft.role,
        leaderScope: draft.leaderScope,
        displayName: draft.displayName,
        rtId: draft.role === "ketua_rt_rw" && draft.leaderScope === "rw" ? "" : draft.rtId,
        rwId: draft.rwId,
        kkNumber: draft.kkNumber,
      });
      setProfiles(await listUserProfiles());
      setFormOpen(false); setDraft(emptyDraft);
      toast.success(editing ? "Profil akun diperbarui." : "Profil akun ditambahkan.");
    } catch (saveError) { toast.error(saveError instanceof Error ? saveError.message : "Profil akun gagal disimpan."); }
    finally { setSaving(false); }
  }

  if (!isSuperAdmin) return <div className="space-y-4"><div><div className="mb-2 text-xs font-medium text-brand-700">Desa Digital / Pengaturan</div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Manajemen Akun & Peran</h1></div><div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Halaman ini hanya tersedia untuk super admin.</div></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 text-xs font-medium text-brand-700">Desa Digital / Pengaturan</div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Manajemen Akun & Peran</h1><p className="mt-1.5 text-sm text-slate-500">Atur peran dan wilayah akun. Ketua RT dibatasi ke RT-nya, sedangkan Ketua RW dapat melihat seluruh RT dalam RW-nya.</p></div><button onClick={openNew} className="button-primary"><Plus size={16} /> Tambah profil</button></div>
      <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-xs leading-relaxed text-sky-800">Buat akun login terlebih dahulu. Setelah itu, masukkan UID akun di sini untuk menetapkan peran dan wilayahnya.</div>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
      {formOpen && <section className="panel p-5 md:p-6">
        <div className="mb-5 flex items-center justify-between"><div><h2 className="text-base font-bold text-slate-900">{editing ? "Ubah profil" : "Tambah profil"}</h2><p className="mt-1 text-xs text-slate-500">Pastikan UID sesuai dengan akun login yang sudah dibuat.</p></div><button type="button" onClick={() => setFormOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Tutup formulir"><X size={18} /></button></div>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold text-slate-700 sm:col-span-2">UID Authentication<input required disabled={editing} className={`${inputClass} disabled:bg-slate-50 disabled:text-slate-400`} value={draft.uid} onChange={(event) => setDraft({ ...draft, uid: event.target.value.trim() })} autoComplete="off" /></label>
          <label className="text-xs font-semibold text-slate-700">Nama tampilan<input className={inputClass} value={draft.displayName} onChange={(event) => setDraft({ ...draft, displayName: event.target.value })} /></label>
          <label className="text-xs font-semibold text-slate-700">Peran<select className={inputClass} value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value as UserRole })}>{roles.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}</select></label>
          {draft.role === "ketua_rt_rw" && <label className="text-xs font-semibold text-slate-700">Cakupan tugas<select className={inputClass} value={draft.leaderScope} onChange={(event) => setDraft({ ...draft, leaderScope: event.target.value as "rt" | "rw", rtId: event.target.value === "rw" ? "" : draft.rtId })}><option value="rt">Ketua RT</option><option value="rw">Ketua RW</option></select></label>}
          {(draft.role === "warga" || (draft.role === "ketua_rt_rw" && draft.leaderScope === "rt")) && <label className="text-xs font-semibold text-slate-700">RT<input required inputMode="numeric" pattern="[0-9]{3}" maxLength={3} title="Masukkan tepat 3 angka, misalnya 001." className={inputClass} value={draft.rtId} onChange={(event) => setDraft({ ...draft, rtId: event.target.value.replace(/\D/g, "").slice(0, 3) })} placeholder="Contoh: 001" /></label>}
          {(draft.role === "warga" || draft.role === "ketua_rt_rw") && <label className="text-xs font-semibold text-slate-700">RW<input required inputMode="numeric" pattern="[0-9]{3}" maxLength={3} title="Masukkan tepat 3 angka, misalnya 001." className={inputClass} value={draft.rwId} onChange={(event) => setDraft({ ...draft, rwId: event.target.value.replace(/\D/g, "").slice(0, 3) })} placeholder="Contoh: 003" /></label>}
          {draft.role === "ketua_rt_rw" && <p className="text-[11px] text-slate-500 sm:col-span-2">Ketua RT hanya melihat data RT yang dipilih. Ketua RW melihat data semua RT di RW yang dipilih.</p>}
          {draft.role === "warga" && <><label className="text-xs font-semibold text-slate-700 sm:col-span-2">Nomor KK<input required inputMode="numeric" pattern="[0-9]{16}" maxLength={16} title="Masukkan tepat 16 angka sesuai Kartu Keluarga." className={inputClass} value={draft.kkNumber} onChange={(event) => setDraft({ ...draft, kkNumber: event.target.value.replace(/\D/g, "").slice(0, 16) })} placeholder="16 angka sesuai Kartu Keluarga" /></label><p className="text-[11px] font-normal text-slate-500 sm:col-span-2">Akun dengan nomor KK yang sama dapat melihat anggota keluarga dan memilih pemohon surat dari keluarga tersebut.</p></>}
          <div className="flex gap-2 sm:col-span-2"><button type="submit" disabled={saving} className="button-primary disabled:opacity-60">{saving ? "Menyimpan..." : "Simpan profil"}</button><button type="button" onClick={() => setFormOpen(false)} className="button-secondary">Batal</button></div>
        </form>
      </section>}
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 md:px-6"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-700"><ShieldCheck size={17} /></div><div><h2 className="text-sm font-bold text-slate-900">Profil terdaftar</h2><p className="mt-1 text-xs text-slate-400">{loading ? "Memuat data..." : `${sortedProfiles.length} profil ditemukan`}</p></div></div><div className="grid w-full gap-2 sm:w-auto sm:grid-cols-2"><select aria-label="Filter peran akun" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value as typeof roleFilter)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-600 outline-none focus:border-brand-500"><option value="semua">Semua peran</option>{roles.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}</select><select aria-label="Urutan nama akun" value={nameOrder} onChange={(event) => setNameOrder(event.target.value as typeof nameOrder)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-600 outline-none focus:border-brand-500"><option value="asc">Nama A-Z</option><option value="desc">Nama Z-A</option></select></div></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left"><thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-400"><tr><th className="px-6 py-3">Nama / UID</th><th className="px-4 py-3">Peran</th><th className="px-4 py-3">Wilayah</th><th className="px-4 py-3">KK keluarga</th><th className="px-6 py-3 text-right">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">{!loading && sortedProfiles.map((item) => <tr key={item.uid} className="hover:bg-slate-50/70"><td className="px-6 py-3.5"><p className="text-xs font-semibold text-slate-800">{item.displayName || "Tanpa nama"}</p><p className="mt-1 font-mono text-[10px] text-slate-400">{item.uid}</p></td><td className="px-4 py-3.5 text-xs text-slate-600">{item.role === "ketua_rt_rw" ? `Ketua ${item.leaderScope === "rw" ? "RW" : "RT"}` : roleLabels[item.role] ?? item.role}</td><td className="px-4 py-3.5 text-xs text-slate-500">{item.rwId ? `${item.rtId ? `RT ${item.rtId} / ` : ""}RW ${item.rwId}` : "-"}</td><td className="px-4 py-3.5 text-xs text-slate-500">{item.role === "warga" ? maskHouseholdNumber(item.kkNumber) : "-"}</td><td className="px-6 py-3.5 text-right"><button onClick={() => openEdit(item)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50"><Pencil size={13} /> Ubah</button></td></tr>)}{!loading && sortedProfiles.length === 0 && <tr><td colSpan={5} className="px-6 py-12 text-center text-xs text-slate-400">Tidak ada profil untuk filter ini.</td></tr>}{loading && <tr><td colSpan={5} className="px-6 py-12 text-center text-xs text-slate-400">Memuat profil...</td></tr>}</tbody></table></div>
      </section>
    </div>
  );
}
