import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Pencil, Plus, Search, Users, X } from "lucide-react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { listResidents, saveResident, type ResidentData, type ResidentRecord } from "../services/residents";
import { listRegions, type RegionRecord } from "../services/regions";

const emptyResident: ResidentData = {
  fullName: "",
  nik: "",
  kkNumber: "",
  gender: "Laki-laki",
  birthDate: "",
  address: "",
  rtId: "",
  rwId: "",
  authUid: "",
};

const inputClass = "mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

function maskNumber(value: string) {
  if (!value) return "—";
  return `${"•".repeat(Math.max(0, value.length - 4))}${value.slice(-4)}`;
}

export function ResidentsPage() {
  const { user, profile } = useAuth();
  const [residents, setResidents] = useState<ResidentRecord[]>([]);
  const [regions, setRegions] = useState<RegionRecord[]>([]);
  const [search, setSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState<"semua" | ResidentData["gender"]>("semua");
  const [nameOrder, setNameOrder] = useState<"asc" | "desc">("asc");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ResidentRecord | null>(null);
  const [draft, setDraft] = useState<ResidentData>(emptyResident);
  const canManage = profile?.role === "super_admin" || profile?.role === "admin_desa";

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user || !profile) {
        setResidents([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const [result, regionResult] = await Promise.all([listResidents(user.uid, profile), listRegions()]);
        if (active) { setResidents(result); setRegions(regionResult); }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Data penduduk gagal dimuat.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [user?.uid, profile?.role, profile?.rtId, profile?.rwId, profile?.kkNumber]);

  const filteredResidents = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("id");
    return residents
      .filter((resident) => genderFilter === "semua" || resident.gender === genderFilter)
      .filter((resident) => !term
        || resident.fullName.toLocaleLowerCase("id").includes(term)
        || resident.nik.includes(term)
        || resident.kkNumber.includes(term)
        || `${resident.rtId}/${resident.rwId}`.toLocaleLowerCase("id").includes(term))
      .sort((a, b) => {
        const genderRank = (a.gender === "Laki-laki" ? 0 : 1) - (b.gender === "Laki-laki" ? 0 : 1);
        if (genderRank !== 0) return genderRank;
        return a.fullName.localeCompare(b.fullName, "id", { sensitivity: "base" }) * (nameOrder === "asc" ? 1 : -1);
      });
  }, [residents, search, genderFilter, nameOrder]);

  function openNewForm() {
    setEditing(null);
    setDraft(emptyResident);
    setFormOpen(true);
  }

  function openEditForm(resident: ResidentRecord) {
    setEditing(resident);
    setDraft({ ...resident });
    setFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage) return;
    if (!/^\d{16}$/.test(draft.nik) || !/^\d{16}$/.test(draft.kkNumber)) {
      toast.error("NIK dan nomor KK harus terdiri dari 16 angka.");
      return;
    }
    setSaving(true);
    try {
      await saveResident(draft, editing?.id);
      if (user && profile) setResidents(await listResidents(user.uid, profile));
      toast.success(editing ? "Data penduduk diperbarui." : "Data penduduk disimpan.");
      setFormOpen(false);
      setEditing(null);
      setDraft(emptyResident);
    } catch (saveError) {
      toast.error(saveError instanceof Error ? saveError.message : "Data penduduk gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 text-xs font-medium text-brand-700">Desa Digital / Modul</div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{profile?.role === "warga" ? "Data Keluarga" : "Data Penduduk"}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{profile?.role === "warga" ? "Anggota keluarga yang tercatat dalam satu Kartu Keluarga." : "Kelola data penduduk sesuai wilayah dan hak akses akun Anda."}</p>
        </div>
        {canManage && <button onClick={openNewForm} disabled={regions.length === 0} title={regions.length === 0 ? "Tambahkan wilayah terlebih dahulu" : undefined} className="button-primary disabled:cursor-not-allowed disabled:opacity-50"><Plus size={16} /> Tambah penduduk</button>}
      </div>

      {!profile && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Profil peran akun belum tersedia. Hubungi admin desa untuk memeriksa pengaturan akun Anda.</div>}
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      {formOpen && canManage && <section className="panel p-5 md:p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div><h2 className="text-base font-bold text-slate-900">{editing ? "Ubah data penduduk" : "Tambah penduduk"}</h2><p className="mt-1 text-xs text-slate-500">NIK dan nomor KK disimpan sebagai teks agar angka nol di depan tetap terjaga.</p></div>
          <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Tutup formulir"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <label className="text-xs font-semibold text-slate-700 sm:col-span-2 xl:col-span-1">Nama lengkap<input required className={inputClass} value={draft.fullName} onChange={(event) => setDraft({ ...draft, fullName: event.target.value })} autoComplete="off" /></label>
          <label className="text-xs font-semibold text-slate-700">NIK<input required className={inputClass} value={draft.nik} onChange={(event) => setDraft({ ...draft, nik: event.target.value.replace(/\D/g, "").slice(0, 16) })} inputMode="numeric" maxLength={16} autoComplete="off" /></label>
          <label className="text-xs font-semibold text-slate-700">Nomor KK<input required className={inputClass} value={draft.kkNumber} onChange={(event) => setDraft({ ...draft, kkNumber: event.target.value.replace(/\D/g, "").slice(0, 16) })} inputMode="numeric" maxLength={16} autoComplete="off" /></label>
          <label className="text-xs font-semibold text-slate-700">Jenis kelamin<select className={inputClass} value={draft.gender} onChange={(event) => setDraft({ ...draft, gender: event.target.value as ResidentData["gender"] })}><option>Laki-laki</option><option>Perempuan</option></select></label>
          <label className="text-xs font-semibold text-slate-700">Tanggal lahir<input required type="date" className={inputClass} value={draft.birthDate} onChange={(event) => setDraft({ ...draft, birthDate: event.target.value })} /></label>
          <label className="text-xs font-semibold text-slate-700 sm:col-span-2 xl:col-span-3">RT/RW<select required className={inputClass} value={draft.rtId && draft.rwId ? `${draft.rwId}|${draft.rtId}` : ""} onChange={(event) => { const [rwId, rtId] = event.target.value.split("|"); setDraft({ ...draft, rwId: rwId ?? "", rtId: rtId ?? "" }); }}><option value="">Pilih wilayah</option>{regions.map((region) => <option key={region.id} value={`${region.rwId}|${region.rtId}`}>RT {region.rtId} / RW {region.rwId}</option>)}</select>{regions.length === 0 && <span className="mt-1 block text-[10px] text-amber-700">Tambahkan wilayah di <Link to="/wilayah" className="font-semibold underline">Manajemen RT/RW</Link> terlebih dahulu.</span>}</label>
          <label className="text-xs font-semibold text-slate-700 sm:col-span-2 xl:col-span-3">Alamat<input required className={inputClass} value={draft.address} onChange={(event) => setDraft({ ...draft, address: event.target.value })} /></label>
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs leading-relaxed text-sky-800 sm:col-span-2 xl:col-span-3">Anggota keluarga untuk akun warga ditampilkan berdasarkan nomor KK pada profil akun. Pastikan nomor KK dan wilayah pada data penduduk benar.</div>
          <div className="flex gap-2 sm:col-span-2 xl:col-span-3"><button type="submit" disabled={saving} className="button-primary disabled:opacity-60">{saving ? "Menyimpan..." : "Simpan data"}</button><button type="button" onClick={() => setFormOpen(false)} className="button-secondary">Batal</button></div>
        </form>
      </section>}

      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5 md:px-6">
          <div><h2 className="text-sm font-bold text-slate-900">{profile?.role === "warga" ? "Anggota keluarga" : "Daftar penduduk"}</h2><p className="mt-1 text-xs text-slate-400">{loading ? "Memuat data..." : `${filteredResidents.length} data ditemukan`}</p></div>
          <div className="grid w-full gap-2 sm:w-auto sm:grid-cols-3">
            <label className="relative block sm:min-w-64"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" placeholder="Cari nama, NIK, KK, atau RT/RW" /></label>
            <select aria-label="Filter jenis kelamin" value={genderFilter} onChange={(event) => setGenderFilter(event.target.value as typeof genderFilter)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-600 outline-none focus:border-brand-500"><option value="semua">Semua jenis kelamin</option><option value="Laki-laki">Laki-laki</option><option value="Perempuan">Perempuan</option></select>
            <select aria-label="Urutan nama penduduk" value={nameOrder} onChange={(event) => setNameOrder(event.target.value as typeof nameOrder)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-600 outline-none focus:border-brand-500"><option value="asc">Nama A–Z</option><option value="desc">Nama Z–A</option></select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-400"><tr><th className="px-6 py-3">Nama</th><th className="px-4 py-3">NIK</th><th className="px-4 py-3">No. KK</th><th className="px-4 py-3">Jenis kelamin</th><th className="px-4 py-3">RT/RW</th><th className="px-6 py-3 text-right">Aksi</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {!loading && filteredResidents.map((resident) => <tr key={resident.id} className="hover:bg-slate-50/70"><td className="px-6 py-3.5"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-700"><Users size={16} /></div><div><p className="text-xs font-semibold text-slate-800">{resident.fullName}</p><p className="mt-1 max-w-56 truncate text-[10px] text-slate-400">{resident.address}</p></div></div></td><td className="px-4 py-3.5 text-xs text-slate-600">{maskNumber(resident.nik)}</td><td className="px-4 py-3.5 text-xs text-slate-600">{maskNumber(resident.kkNumber)}</td><td className="px-4 py-3.5 text-xs text-slate-500">{resident.gender}</td><td className="px-4 py-3.5 text-xs text-slate-500">{resident.rtId}/{resident.rwId}</td><td className="px-6 py-3.5 text-right">{canManage && <button onClick={() => openEditForm(resident)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50"><Pencil size={13} /> Ubah</button>}</td></tr>)}
              {!loading && filteredResidents.length === 0 && <tr><td colSpan={6} className="px-6 py-14 text-center text-sm text-slate-400">{error ? "Periksa aturan akses dan profil akun." : "Belum ada data penduduk."}</td></tr>}
              {loading && <tr><td colSpan={6} className="px-6 py-14 text-center text-sm text-slate-400">Memuat data penduduk...</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}


