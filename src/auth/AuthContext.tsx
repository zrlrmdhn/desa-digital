import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { getDoc as getFirestoreDoc, doc as firestoreDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import type { UserRole } from "../types";

export type UserProfile = {
  role: UserRole;
  leaderScope?: "rt" | "rw";
  rtId?: string;
  rwId?: string;
  kkNumber?: string;
  displayName?: string;
};

type AuthContextValue = {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(Boolean(auth));

  useEffect(() => {
    const firebaseAuth = auth;
    const firestore = db;
    if (!firebaseAuth || !firestore) {
      setLoading(false);
      return;
    }

    return onAuthStateChanged(firebaseAuth, async (nextUser) => {
      setUser(nextUser);
      setProfile(null);
      if (!nextUser) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const profileSnapshot = await getFirestoreDoc(firestoreDoc(firestore, "users", nextUser.uid));
        if (profileSnapshot.exists()) setProfile(profileSnapshot.data() as UserProfile);
      } catch {
        setProfile(null);
      } finally {
        setLoading(false);
      }
    }, () => {
      setUser(null);
      setProfile(null);
      setLoading(false);
    });
  }, []);

  async function logout() {
    if (auth) await signOut(auth);
  }

  return <AuthContext.Provider value={{ user, profile, loading, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth harus digunakan di dalam AuthProvider");
  return value;
}
