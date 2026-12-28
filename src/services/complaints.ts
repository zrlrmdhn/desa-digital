import { addDoc, collection, doc, getDocs, query, serverTimestamp, updateDoc, where, type Timestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import type { UserProfile } from "../auth/AuthContext";

export type ComplaintStatus = "menunggu" | "diproses" | "selesai" | "ditolak";
export type ComplaintRecord = {
  id: string;
  reporterUid: string;
  reporterName: string;
  title: string;
  category: string;
  description: string;
  rtId: string;
  rwId: string;
  status: ComplaintStatus;
  responseNote?: string;
  createdAt?: Timestamp;
};

function requireDb() {
  if (!db) throw new Error("Layanan data belum siap. Hubungi pengelola aplikasi.");
  return db;
}

export async function listComplaints(uid: string, profile: UserProfile): Promise<ComplaintRecord[]> {
  const complaints = collection(requireDb(), "complaints");
  let complaintsQuery;
  if (profile.role === "super_admin" || profile.role === "admin_desa") complaintsQuery = query(complaints);
  else if (profile.role === "ketua_rt_rw") {
    if (!profile.rwId) throw new Error("Profil ketua perlu dilengkapi dengan rwId.");
    complaintsQuery = profile.leaderScope === "rw"
      ? query(complaints, where("rwId", "==", profile.rwId))
      : profile.rtId
        ? query(complaints, where("rtId", "==", profile.rtId), where("rwId", "==", profile.rwId))
        : (() => { throw new Error("Profil ketua RT perlu dilengkapi dengan rtId."); })();
  } else if (profile.role === "warga") complaintsQuery = query(complaints, where("reporterUid", "==", uid));
  else throw new Error("Peran akun belum dikenali.");

  const snapshot = await getDocs(complaintsQuery);
  return snapshot.docs.map((item) => ({ id: item.id, ...(item.data() as Omit<ComplaintRecord, "id">) })).sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
}

export async function createComplaint(input: Omit<ComplaintRecord, "id" | "status">) {
  await addDoc(collection(requireDb(), "complaints"), { ...input, status: "menunggu" satisfies ComplaintStatus, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
}

export async function updateComplaint(id: string, status: ComplaintStatus, reviewerUid: string, responseNote: string) {
  await updateDoc(doc(requireDb(), "complaints", id), { status, assignedTo: reviewerUid, updatedAt: serverTimestamp(), responseNote: responseNote.trim() });
}


