import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowRight, FileText, Plus, Printer, Search, X } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../auth/AuthContext";
import { createLetterRequest, listLetterRequests, updateLetterStatus, type LetterRequest, type LetterStatus } from "../services/letters";
import { listResidents, type ResidentRecord } from "../services/residents";
import { villageIdentity } from "../config/village";

const letterTypes = ["Surat Keterangan Domisili", "Surat Keterangan Usaha", "Surat Pengantar SKCK", "Surat Keterangan Tidak Mampu", "Surat Keterangan Umum"];
const statusLabels: Record<LetterStatus, string> = { menunggu_rt: "Menunggu RT", menunggu_rw: "Menunggu RW", diproses: "Diproses", selesai: "Selesai", ditolak: "Ditolak" };
const inputClass = "mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

function statusTone(status: LetterStatus) {
  if (status === "selesai") return "bg-brand-50 text-brand-700";
  if (status === "diproses" || status === "menunggu_rw") return "bg-blue-50 text-blue-700";
  if (status === "ditolak") return "bg-rose-50 text-rose-700";
  return "bg-amber-50 text-amber-700";
}

function formatDate(value?: string | Date) {
  const date = value instanceof Date ? value : value && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, Number(value.slice(8, 10)))
    : value ? new Date(value) : new Date();
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

export function LettersPage() {
  const { user, profile } = useAuth();
  const [requests, setRequests] = useState<LetterRequest[]>([]);
  const [residents, setResidents] = useState<ResidentRecord[]>([]);
  const [printData, setPrintData] = useState<{ request: LetterRequest; resident: ResidentRecord } | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reviewingId, setReviewingId] = useState("");
  const [draft, setDraft] = useState({ requesterResidentId: "", letterType: letterTypes[0], purpose: "", details: "" });
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const canCreate = profile?.role === "warga";
  const canReview = profile?.role === "super_admin" || profile?.role === "admin_desa" || profile?.role === "ketua_rt_rw";

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user || !profile) {
        setRequests([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const [result, residentResult] = await Promise.all([
          listLetterRequests(user.uid, profile),
          listResidents(user.uid, profile),
        ]);
        if (active) { setRequests(result); setResidents(residentResult); }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Pengajuan surat gagal dimuat.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [user?.uid, profile?.role, profile?.rtId, profile?.rwId]);

  useEffect(() => {
    if (!printData) return;
    const afterPrint = () => setPrintData(null);
    window.addEventListener("afterprint", afterPrint);
    const timer = window.setTimeout(() => window.print(), 150);
    return () => { window.clearTimeout(timer); window.removeEventListener("afterprint", afterPrint); };
  }, [printData]);

  const filteredRequests = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("id");
    if (!term) return requests;
    return requests.filter((request) => request.requesterName.toLocaleLowerCase("id").includes(term) || request.letterType.toLocaleLowerCase("id").includes(term) || statusLabels[request.status].toLocaleLowerCase("id").includes(term));
  }, [requests, search]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !profile || !canCreate) return;
    const resident = residents.find((item) => item.id === draft.requesterResidentId);
    if (!resident) {
      toast.error("Pilih anggota keluarga yang menjadi pemohon surat.");
      return;
    }
    setSaving(true);
    try {
      await createLetterRequest({
        requesterUid: user.uid,
        requesterName: resident.fullName,
        requesterResidentId: resident.id,
        letterType: draft.letterType,
        purpose: draft.purpose.trim(),
        details: draft.details.trim(),
        rtId: resident.rtId,
        rwId: resident.rwId,
      });
      setRequests(await listLetterRequests(user.uid, profile));
      setFormOpen(false);
      setDraft({ requesterResidentId: "", letterType: letterTypes[0], purpose: "", details: "" });
      toast.success("Pengajuan surat berhasil dikirim.");
    } catch (saveError) {
      toast.error(saveError instanceof Error ? saveError.message : "Pengajuan surat gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleReview(request: LetterRequest, status: LetterStatus) {
    if (!user) return;
    setReviewingId(request.id);
    try {
      await updateLetterStatus(request.id, status, user.uid, reviewNotes[request.id] ?? "");
      if (profile) setRequests(await listLetterRequests(user.uid, profile));
      toast.success("Status pengajuan diperbarui.");
    } catch (reviewError) {
      toast.error(reviewError instanceof Error ? reviewError.message : "Status pengajuan gagal diperbarui.");
    } finally {
      setReviewingId("");
    }
  }

  function handlePrint(request: LetterRequest) {
    if (request.status !== "selesai" || !request.letterNumber) return;
    const resident = residents.find((item) => item.id === request.requesterResidentId)
      ?? residents.find((item) => item.authUid === request.requesterUid);
    if (!resident) {
      toast.error("Data penduduk pemohon tidak ditemukan atau belum terhubung ke akun.");
      return;
    }
    setPrintData({ request, resident });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 text-xs font-medium text-brand-700">Desa Digital / Modul</div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Pelayanan Surat</h1><p className="mt-1.5 text-sm text-slate-500">Ajukan surat, pantau persetujuan, dan akses dokumen layanan desa.</p></div>{canCreate && <button disabled={loading || residents.length === 0} onClick={() => setFormOpen(true)} className="button-primary disabled:cursor-not-allowed disabled:opacity-50"><Plus size={16} /> Buat pengajuan</button>}</div>
      {!profile && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Profil peran akun belum tersedia. Hubungi admin desa untuk memeriksa pengaturan akun Anda.</div>}
      {canCreate && !loading && residents.length === 0 && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-800">Data keluarga untuk nomor KK akun ini belum tersedia. Hubungi admin desa untuk memeriksa nomor KK dan data penduduk.</div>}
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      {formOpen && canCreate && <section className="panel p-5 md:p-6"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-base font-bold text-slate-900">Pengajuan surat baru</h2><p className="mt-1 text-xs text-slate-500">Pilih anggota keluarga yang menjadi pemohon. Pengajuan masuk ke RT/RW sesuai profil akun.</p></div><button type="button" onClick={() => setFormOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Tutup formulir"><X size={18} /></button></div><form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-700 sm:col-span-2">Nama pemohon<select required className={inputClass} value={draft.requesterResidentId} onChange={(event) => setDraft({ ...draft, requesterResidentId: event.target.value })}><option value="">Pilih anggota keluarga</option>{residents.map((resident) => <option key={resident.id} value={resident.id}>{resident.fullName} · RT {resident.rtId}/RW {resident.rwId}</option>)}</select></label><label className="text-xs font-semibold text-slate-700">Jenis surat<select className={inputClass} value={draft.letterType} onChange={(event) => setDraft({ ...draft, letterType: event.target.value })}>{letterTypes.map((type) => <option key={type}>{type}</option>)}</select></label><label className="text-xs font-semibold text-slate-700">Keperluan<input required className={inputClass} value={draft.purpose} onChange={(event) => setDraft({ ...draft, purpose: event.target.value })} /></label><label className="text-xs font-semibold text-slate-700 sm:col-span-2">Keterangan<textarea required rows={3} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" value={draft.details} onChange={(event) => setDraft({ ...draft, details: event.target.value })} /></label><div className="flex gap-2 sm:col-span-2"><button type="submit" disabled={saving} className="button-primary disabled:opacity-60">{saving ? "Mengirim..." : "Kirim pengajuan"}</button><button type="button" onClick={() => setFormOpen(false)} className="button-secondary">Batal</button></div></form></section>}

      <section className="panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-4 p-5 md:px-6"><div><h2 className="text-sm font-bold text-slate-900">Daftar pengajuan</h2><p className="mt-1 text-xs text-slate-400">{loading ? "Memuat data..." : `${filteredRequests.length} pengajuan ditemukan`}</p></div><label className="relative block w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" placeholder="Cari pemohon, jenis, status" /></label></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left"><thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-400"><tr><th className="px-6 py-3">Pemohon</th><th className="px-4 py-3">Jenis surat</th><th className="px-4 py-3">RT/RW</th><th className="px-4 py-3">Status</th><th className="px-6 py-3 text-right">Tinjau</th></tr></thead><tbody className="divide-y divide-slate-100">
          {!loading && filteredRequests.map((request) => <tr key={request.id} className="align-top hover:bg-slate-50/70">
            <td className="px-6 py-3.5"><p className="text-xs font-semibold text-slate-800">{request.requesterName}</p><p className="mt-1 max-w-64 text-[10px] text-slate-400">{request.purpose}</p></td>
            <td className="px-4 py-3.5 text-xs text-slate-600">{request.letterType}<p className="mt-1 max-w-60 text-[10px] text-slate-400">{request.details}</p></td>
            <td className="px-4 py-3.5 text-xs text-slate-500">RT {request.rtId}/RW {request.rwId}<p className="mt-1 text-[10px] text-slate-400">{request.letterNumber ?? "Nomor terbit setelah selesai"}</p></td>
            <td className="px-4 py-3.5"><span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusTone(request.status)}`}>{statusLabels[request.status] ?? request.status}</span>{request.reviewNote && <p className="mt-1 max-w-44 text-[10px] text-slate-400">{request.reviewNote}</p>}</td>
            <td className="px-6 py-3.5 text-right"><div className="flex min-w-40 flex-col items-end gap-2">{canReview && <><select value={reviewNotes[`status:${request.id}`] ?? request.status} onChange={(event) => setReviewNotes({ ...reviewNotes, [`status:${request.id}`]: event.target.value })} className="h-8 rounded-lg border border-slate-200 px-2 text-[10px]"><option value="menunggu_rt">Menunggu RT</option><option value="menunggu_rw">Menunggu RW</option><option value="diproses">Diproses</option><option value="selesai">Selesai</option><option value="ditolak">Ditolak</option></select><input value={reviewNotes[request.id] ?? ""} onChange={(event) => setReviewNotes({ ...reviewNotes, [request.id]: event.target.value })} className="h-8 w-full rounded-lg border border-slate-200 px-2 text-[10px]" placeholder="Catatan (opsional)" /><button disabled={reviewingId === request.id} onClick={() => void handleReview(request, (reviewNotes[`status:${request.id}`] ?? request.status) as LetterStatus)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-50">Simpan status <ArrowRight size={12} /></button></>}{request.status === "selesai" && request.letterNumber && <button onClick={() => handlePrint(request)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"><Printer size={12} /> Cetak / PDF</button>}</div></td>
          </tr>)}
          {!loading && filteredRequests.length === 0 && <tr><td colSpan={5} className="px-6 py-14 text-center text-sm text-slate-400">{error ? "Data belum dapat dimuat. Periksa akses akun atau hubungi admin desa." : "Belum ada pengajuan surat."}</td></tr>}
          {loading && <tr><td colSpan={5} className="px-6 py-14 text-center text-sm text-slate-400">Memuat pengajuan surat...</td></tr>}
        </tbody></table></div>
      </section>
      {!canCreate && !canReview && profile && <div className="flex items-center gap-2 text-xs text-slate-400"><FileText size={14} /> Peran akun ini hanya dapat melihat pengajuan milik sendiri.</div>}
      {printData && <article className="print-document" aria-label="Pratinjau surat untuk dicetak">
        <header className="print-letterhead"><p>{villageIdentity.government}</p><h1>{villageIdentity.district}</h1><h1>{villageIdentity.village}</h1><p>{villageIdentity.address}</p></header>
        <h2>{printData.request.letterType.toLocaleUpperCase("id")}</h2>
        <p className="print-letter-number">Nomor: {printData.request.letterNumber}</p>
        <p>Yang bertanda tangan di bawah ini, {villageIdentity.signerTitle}, menerangkan dengan sebenarnya bahwa:</p>
        <table className="print-identity"><tbody>
          <tr><th>Nama</th><td>: {printData.resident.fullName}</td></tr>
          <tr><th>NIK</th><td>: {printData.resident.nik}</td></tr>
          <tr><th>Nomor KK</th><td>: {printData.resident.kkNumber}</td></tr>
          <tr><th>Tanggal lahir</th><td>: {formatDate(printData.resident.birthDate)}</td></tr>
          <tr><th>Jenis kelamin</th><td>: {printData.resident.gender}</td></tr>
          <tr><th>Alamat</th><td>: {printData.resident.address}, RT {printData.resident.rtId} / RW {printData.resident.rwId}</td></tr>
        </tbody></table>
        <p>Nama tersebut di atas merupakan penduduk yang mengajukan <strong>{printData.request.letterType}</strong> untuk keperluan <strong>{printData.request.purpose}</strong>.</p>
        <p>Keterangan pemohon: {printData.request.details}</p>
        <p>Demikian surat keterangan ini dibuat berdasarkan data pengajuan dan administrasi penduduk untuk dipergunakan sebagaimana mestinya.</p>
        <div className="print-signature"><p>Cimahi, {formatDate(new Date())}</p><p><strong>{villageIdentity.signerTitle}</strong></p><div className="print-sign-space" /><p><strong>( {villageIdentity.signerName} )</strong></p></div>
      </article>}
    </div>
  );
}
