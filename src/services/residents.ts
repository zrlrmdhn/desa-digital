import {
  addDoc,
  collection,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  doc,
  type Firestore,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import type { UserProfile } from "../auth/AuthContext";

export type ResidentGender = "Laki-laki" | "Perempuan";

export type ResidentData = {
  fullName: string;
  nik: string;
  kkNumber: string;
  gender: ResidentGender;
  birthDate: string;
  address: string;
  rtId: string;
  rwId: string;
  authUid?: string;
};

export type ResidentRecord = ResidentData & { id: string };

function requireFirestore(): Firestore {
  if (!db) throw new Error("Layanan data belum siap. Hubungi pengelola aplikasi.");
  return db;
}

export async function listResidents(_uid: string, profile: UserProfile): Promise<ResidentRecord[]> {
  const firestore = requireFirestore();
  const residents = collection(firestore, "residents");
  let residentsQuery;

  if (profile.role === "super_admin" || profile.role === "admin_desa") {
    residentsQuery = query(residents, orderBy("fullName"));
  } else if (profile.role === "ketua_rt_rw") {
    if (!profile.rwId) throw new Error("Profil ketua perlu dilengkapi dengan rwId.");
    residentsQuery = profile.leaderScope === "rw"
      ? query(residents, where("rwId", "==", profile.rwId))
      : profile.rtId
        ? query(residents, where("rtId", "==", profile.rtId), where("rwId", "==", profile.rwId))
        : (() => { throw new Error("Profil ketua RT perlu dilengkapi dengan rtId."); })();
  } else if (profile.role === "warga") {
    const kkNumber = profile.kkNumber?.trim();
    if (!kkNumber) throw new Error("Nomor KK akun belum diatur. Hubungi admin desa untuk melengkapi profil akun.");
    residentsQuery = query(residents, where("kkNumber", "==", kkNumber));
  } else {
    throw new Error("Peran akun belum dikenali.");
  }

  const snapshot = await getDocs(residentsQuery);
  return snapshot.docs
    .map((residentDoc) => ({ id: residentDoc.id, ...(residentDoc.data() as ResidentData) }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "id"));
}

export async function saveResident(data: ResidentData, residentId?: string): Promise<void> {
  const firestore = requireFirestore();
  const cleanData = {
    fullName: data.fullName.trim(),
    nik: data.nik.trim(),
    kkNumber: data.kkNumber.trim(),
    gender: data.gender,
    birthDate: data.birthDate,
    address: data.address.trim(),
    rtId: data.rtId.trim(),
    rwId: data.rwId.trim(),
    authUid: data.authUid?.trim() || "",
    updatedAt: serverTimestamp(),
  };

  if (residentId) {
    await updateDoc(doc(firestore, "residents", residentId), cleanData);
    return;
  }

  await addDoc(collection(firestore, "residents"), {
    ...cleanData,
    createdAt: serverTimestamp(),
  });
}

