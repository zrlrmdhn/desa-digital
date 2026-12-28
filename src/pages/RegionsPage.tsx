import { useEffect, useMemo, useState, type FormEvent } from "react";
import { MapPinned, Pencil, Plus, Search, X } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../auth/AuthContext";
import { listUserProfiles, type UserProfileRecord } from "../services/userProfiles";
import { listRegions, saveRegion, type RegionData, type RegionRecord } from "../services/regions";

const emptyRegion: RegionData = { rtId: "", rwId: "", leaderName: "", leaderUid: "" };
const inputClass = "mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

export function RegionsPage() {
  const { profile: currentProfile } = useAuth();
  const [regions, setRegions] = useState<RegionRecord[]>([]);
  const [profiles, setProfiles] = useState<UserProfileRecord[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RegionRecord | null>(null);
  const [draft, setDraft] = useState<RegionData>(emptyRegion);
  const canManage = currentProfile?.role === "super_admin" || currentProfile?.role === "admin_desa";

  useEffect(() => {
    let active = true;
    Promise.all([listRegions(), canManage ? listUserProfiles() : Promise.resolve([] as UserProfileRecord[])])
      .then(([regionResult, profileResult]) => {
        if (!active) return;
        setRegions(regionResult);
        setProfiles(profileResult);
      }).catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Data wilayah gagal dimuat.");
      }).finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [canManage]);

  const filteredRegions = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("id");
    const matches = (region: RegionRecord) => !term
      || region.rtId.toLocaleLowerCase("id").includes(term)
      || region.rwId.toLocaleLowerCase("id").includes(term)
      || region.leaderName.toLocaleLowerCase("id").includes(term)
      || profiles.some((item) => item.role === "ketua_rt_rw" && item.rwId === region.rwId && (item.displayName ?? "").toLocaleLowerCase("id").includes(term));
    return regions.filter(matches);
  }, [regions, profiles, search]);

  function getRtLeader(region: Pick<RegionRecord, "rtId" | "rwId" | "leaderUid">) {
    const byUid = profiles.find((item) => item.uid === region.leaderUid && item.role === "ketua_rt_rw" && item.leaderScope !== "rw" && item.rtId === region.rtId && item.rwId === region.rwId);
    return byUid ?? profiles.find((item) => item.role === "ketua_rt_rw" && item.leaderScope !== "rw" && item.rtId === region.rtId && item.rwId === region.rwId);
  }

  function getRwLeader(rwId: string) {
    return profiles.find((item) => item.role === "ketua_rt_rw" && item.leaderScope === "rw" && item.rwId === rwId);
  }

  function openNewForm() {
    setEditing(null);
    setDraft(emptyRegion);
    setFormOpen(true);
  }

  function openEditForm(region: RegionRecord) {
    setEditing(region);
    setDraft({ ...region, leaderUid: getRtLeader(region)?.uid ?? "" });
    setFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage) return;
    if (!/^\d{3}$/.test(draft.rtId.trim()) || !/^\d{3}$/.test(draft.rwId.trim())) {
      toast.error("Nomor RT dan RW harus masing-masing terdiri dari tepat 3 angka, misalnya 001.");
      return;
    }
    const duplicate = regions.some((region) => region.id !== editing?.id && region.rtId === draft.rtId.trim() && region.rwId === draft.rwId.trim());
    if (duplicate) {
      toast.error("RT dan RW tersebut sudah terdaftar.");
      return;
    }
    const rtLeader = profiles.find((item) => item.uid === draft.leaderUid && item.role === "ketua_rt_rw" && item.leaderScope !== "rw");
    if (draft.leaderUid && (!rtLeader || rtLeader.rtId !== draft.rtId.trim() || rtLeader.rwId !== draft.rwId.trim())) {
      toast.error("Pilih akun Ketua RT yang wilayahnya cocok dengan RT/RW ini.");
      return;
    }
    setSaving(true);
    try {
      await saveRegion({ ...draft, leaderUid: rtLeader?.uid ?? "", leaderName: rtLeader?.displayName ?? "" }, editing?.id);
      const [nextRegions, nextProfiles] = await Promise.all([listRegions(), listUserProfiles()]);
      setRegions(nextRegions);
      setProfiles(nextProfiles);
      setFormOpen(false);
      setEditing(null);
      setDraft(emptyRegion);
      toast.success(editing ? "Data wilayah diperbarui." : "Wilayah ditambahkan.");
    } catch (saveError) {
      toast.error(saveError instanceof Error ? saveError.message : "Data wilayah gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><div className="mb-2 text-xs font-medium text-brand-700">Desa Digital / Modul</div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Manajemen RT/RW</h1><p className="mt-1.5 text-sm text-slate-500">Wilayah dan ketua ditautkan ke profil akun yang sesuai.</p></div>
        {canManage && <button onClick={openNewForm} className="button-primary"><Plus size={16} /> Tambah wilayah</button>}
      </div>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
      {formOpen && canManage && <section className="panel p-5 md:p-6">
        <div className="mb-5 flex items-center justify-between gap-4"><div><h2 className="text-base font-bold text-slate-900">{editing ? "Ubah wilayah" : "Tambah wilayah"}</h2><p className="mt-1 text-xs text-slate-500">Ketua RT dipilih dari akun yang ditetapkan ke RT/RW ini. Ketua RW ditampilkan dari profil akun berdasarkan nomor RW.</p></div><button type="button" onClick={() => setFormOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Tutup formulir"><X size={18} /></button></div>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-xs font-semibold text-slate-700">Nomor RW<input required inputMode="numeric" pattern="[0-9]{3}" maxLength={3} title="Masukkan tepat 3 angka, misalnya 003." className={inputClass} value={draft.rwId} onChange={(event) => setDraft({ ...draft, rwId: event.target.value.replace(/\D/g, "").slice(0, 3), leaderUid: "" })} placeholder="Contoh: 003" /></label>
          <label className="text-xs font-semibold text-slate-700">Nomor RT<input required inputMode="numeric" pattern="[0-9]{3}" maxLength={3} title="Masukkan tepat 3 angka, misalnya 001." className={inputClass} value={draft.rtId} onChange={(event) => setDraft({ ...draft, rtId: event.target.value.replace(/\D/g, "").slice(0, 3), leaderUid: "" })} placeholder="Contoh: 001" /></label>
          <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Akun Ketua RT (opsional)<select className={inputClass} value={draft.leaderUid} onChange={(event) => setDraft({ ...draft, leaderUid: event.target.value })}><option value="">Belum ditentukan</option>{profiles.filter((item) => item.role === "ketua_rt_rw" && item.leaderScope !== "rw" && item.rtId === draft.rtId && item.rwId === draft.rwId).map((item) => <option key={item.uid} value={item.uid}>{item.displayName || item.uid}</option>)}</select></label>
          <div className="flex gap-2 sm:col-span-2 xl:col-span-4"><button type="submit" disabled={saving} className="button-primary disabled:opacity-60">{saving ? "Menyimpan..." : "Simpan wilayah"}</button><button type="button" onClick={() => setFormOpen(false)} className="button-secondary">Batal</button></div>
        </form>
      </section>}
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5 md:px-6"><div><h2 className="text-sm font-bold text-slate-900">Daftar wilayah</h2><p className="mt-1 text-xs text-slate-400">{loading ? "Memuat data..." : `${filteredRegions.length} wilayah ditemukan`}</p></div><label className="relative block w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" placeholder="Cari RT, RW, atau nama ketua" /></label></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-400"><tr><th className="px-6 py-3">Wilayah</th><th className="px-4 py-3">Ketua RT</th><th className="px-4 py-3">Ketua RW</th><th className="px-6 py-3 text-right">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">
          {!loading && filteredRegions.map((region) => {
            const rtLeader = getRtLeader(region);
            const rwLeader = getRwLeader(region.rwId);
            return <tr key={region.id} className="hover:bg-slate-50/70"><td className="px-6 py-3.5"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-700"><MapPinned size={16} /></div><div><p className="text-xs font-semibold text-slate-800">RT {region.rtId} / RW {region.rwId}</p><p className="mt-1 text-[10px] text-slate-400">ID: {region.id}</p></div></div></td><td className="px-4 py-3.5 text-xs text-slate-600">{rtLeader?.displayName || (profiles.length ? "Belum ditentukan" : region.leaderName || "Belum ditentukan")}</td><td className="px-4 py-3.5 text-xs text-slate-600">{rwLeader?.displayName || (currentProfile?.role === "ketua_rt_rw" && currentProfile.leaderScope === "rw" && currentProfile.rwId === region.rwId ? currentProfile.displayName : "Belum ditentukan")}</td><td className="px-6 py-3.5 text-right">{canManage && <button onClick={() => openEditForm(region)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50"><Pencil size={13} /> Ubah</button>}</td></tr>;
          })}
          {!loading && filteredRegions.length === 0 && <tr><td colSpan={4} className="px-6 py-14 text-center text-sm text-slate-400">{error ? "Data wilayah belum dapat dimuat. Hubungi admin desa." : "Belum ada data wilayah."}</td></tr>}
          {loading && <tr><td colSpan={4} className="px-6 py-14 text-center text-sm text-slate-400">Memuat wilayah...</td></tr>}
        </tbody></table></div>
      </section>
    </div>
  );
}
