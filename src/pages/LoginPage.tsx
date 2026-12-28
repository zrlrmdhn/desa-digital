import { ArrowLeft, Eye, EyeOff, House, LockKeyhole, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import toast from "react-hot-toast";
import { useAuth } from "../auth/AuthContext";
import { auth } from "../lib/firebase";

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? "/";

  if (user) return <Navigate to={destination} replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth) {
      toast.error("Layanan masuk belum siap. Silakan hubungi pengelola aplikasi.");
      return;
    }
    setSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      toast.success("Berhasil masuk.");
      navigate(destination, { replace: true });
    } catch {
      toast.error("Email atau kata sandi salah, atau akun belum diaktifkan.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePasswordReset() {
    if (!auth) {
      toast.error("Layanan pemulihan kata sandi belum siap. Silakan hubungi pengelola aplikasi.");
      return;
    }
    if (!email.trim()) {
      toast("Masukkan alamat email terlebih dahulu.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      toast.success("Tautan reset kata sandi telah dikirim jika email terdaftar.");
    } catch {
      toast.error("Email pemulihan tidak dapat dikirim. Periksa alamat email atau hubungi admin desa.");
    }
  }

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-brand-800 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full border-[1px] border-white/10" />
        <div className="absolute -bottom-40 -left-24 h-[500px] w-[500px] rounded-full border-[1px] border-white/10" />
        <Link to="/" className="relative flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-white/15"><House size={22} /></div><span className="text-lg font-bold">Desa Digital</span></Link>
        <div className="relative max-w-lg"><div className="mb-5 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-brand-100">Sistem pelayanan desa terpadu</div><h1 className="text-4xl font-bold leading-tight tracking-tight">Membangun desa, <span className="text-brand-200">melayani masyarakat.</span></h1><p className="mt-5 max-w-md text-sm leading-relaxed text-brand-100">Satu platform untuk pengelolaan administrasi, pelayanan publik, dan informasi desa yang lebih mudah diakses.</p></div>
        <p className="relative text-xs text-brand-200">© 2026 Desa Digital. Seluruh hak cipta dilindungi.</p>
      </div>
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[410px]">
          <Link to="/" className="mb-10 inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-brand-700"><ArrowLeft size={14} /> Kembali ke beranda</Link>
          <div className="mb-8"><div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-700"><LockKeyhole size={23} /></div><h2 className="text-2xl font-bold tracking-tight text-slate-900">Selamat datang kembali</h2><p className="mt-2 text-sm text-slate-500">Masuk untuk mengakses layanan Desa Digital.</p></div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="block"><span className="mb-2 block text-xs font-semibold text-slate-700">Alamat email</span><span className="input-wrap"><Mail size={17} /><input type="email" required autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@email.com" /></span></label>
            <label className="block"><span className="mb-2 block text-xs font-semibold text-slate-700">Kata sandi</span><span className="input-wrap"><LockKeyhole size={17} /><input type={showPassword ? "text" : "password"} required minLength={6} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan kata sandi" /><button type="button" onClick={() => setShowPassword(!showPassword)} className="text-slate-400 hover:text-slate-700" aria-label="Tampilkan kata sandi">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
            <div className="flex justify-end"><button type="button" onClick={handlePasswordReset} className="text-xs font-semibold text-brand-700 hover:underline">Lupa kata sandi?</button></div>
            <button type="submit" disabled={submitting} className="button-primary h-11 w-full justify-center disabled:cursor-wait disabled:opacity-60">{submitting ? "Memproses..." : "Masuk ke akun"} <ArrowLeft className="rotate-180" size={15} /></button>
          </form>
          {!auth && <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800">Layanan masuk belum tersedia. Silakan hubungi pengelola aplikasi.</div>}
          <p className="mt-8 text-center text-[11px] text-slate-400">Akun dibuat dan dikelola oleh administrator desa.</p>
        </div>
      </div>
    </div>
  );
}
