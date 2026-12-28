import { collection, deleteField, doc, getDocs, setDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import type { UserProfile } from "../auth/AuthContext";
import type { UserRole } from "../types";

export type UserProfileRecord = UserProfile & { uid: string };

function requireDb() {
  if (!db) throw new Error("Layanan data belum siap. Hubungi pengelola aplikasi.");
  return db;
}

export async function listUserProfiles(): Promise<UserProfileRecord[]> {
  const snapshot = await getDocs(collection(requireDb(), "users"));
  return snapshot.docs
    .map((item) => ({ uid: item.id, ...(item.data() as UserProfile) }))
    .sort((a, b) => (a.displayName || a.uid).localeCompare(b.displayName || b.uid, "id"));
}

export async function saveUserProfile(uid: string, profile: UserProfile & { role: UserRole }) {
  if (profile.role === "warga"
    && (!/^\d{3}$/.test(profile.rtId?.trim() ?? "") || !/^\d{3}$/.test(profile.rwId?.trim() ?? ""))) {
    throw new Error("Nomor RT dan RW warga harus masing-masing terdiri dari tepat 3 angka, misalnya 001.");
  }
  if (profile.role === "ketua_rt_rw"
    && (!['rt', 'rw'].includes(profile.leaderScope ?? '')
      || !/^\d{3}$/.test(profile.rwId?.trim() ?? '')
      || (profile.leaderScope !== 'rw' && !/^\d{3}$/.test(profile.rtId?.trim() ?? '')))) {
    throw new Error("Cakupan ketua dan wilayah RT/RW harus dilengkapi dengan benar.");
  }
  if (profile.role === "warga" && !/^\d{16}$/.test(profile.kkNumber?.trim() ?? "")) {
    throw new Error("Akun warga harus memiliki nomor KK yang terdiri dari tepat 16 angka.");
  }
  await setDoc(doc(requireDb(), "users", uid.trim()), {
    role: profile.role,
    leaderScope: profile.role === "ketua_rt_rw" ? profile.leaderScope ?? "rt" : deleteField(),
    displayName: profile.displayName?.trim() ?? "",
    rtId: profile.rtId?.trim() ?? "",
    rwId: profile.rwId?.trim() ?? "",
    kkNumber: profile.role === "warga" ? profile.kkNumber?.trim() ?? "" : "",
  }, { merge: true });
}
