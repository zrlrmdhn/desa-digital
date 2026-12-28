import { ArrowUpRight, Construction, Search } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

type Props = { title: string; description: string };

export function PlaceholderPage({ title, description }: Props) {
  const [query, setQuery] = useState("");
  return (
    <div className="space-y-6">
      <div><div className="mb-2 text-xs font-medium text-brand-700">Desa Digital / Modul</div><h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1><p className="mt-1.5 text-sm text-slate-500">{description}</p></div>
      <div className="panel flex min-h-[390px] flex-col items-center justify-center px-6 py-12 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-brand-700"><Construction size={29} strokeWidth={1.6}/></div>
        <h2 className="mt-5 text-lg font-bold text-slate-900">Modul sedang disiapkan</h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">Halaman {title.toLowerCase()} sudah disiapkan dalam struktur aplikasi. Fitur database, formulir, dan pengelolaan data akan dibuat pada tahap implementasi berikutnya.</p>
        <div className="mt-6 w-full max-w-sm"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/><input value={query} onChange={e => setQuery(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" placeholder={`Cari di ${title.toLowerCase()}...`}/></div></div>
        <button onClick={() => toast("Fitur ini akan diimplementasikan pada tahap berikutnya.")} className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-brand-700 hover:underline">Lihat rencana pengembangan <ArrowUpRight size={14}/></button>
      </div>
    </div>
  );
}