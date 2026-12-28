import { Navigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import type { UserRole } from "../../types";

type Props = { allowed: UserRole[]; children: React.ReactNode };

export function RequireRole({ allowed, children }: Props) {
  const { profile, loading } = useAuth();
  if (loading) return <div className="grid min-h-[40vh] place-items-center text-sm text-slate-500">Memeriksa akses...</div>;
  if (!profile || !allowed.includes(profile.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}
