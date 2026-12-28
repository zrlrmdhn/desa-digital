import { addDoc, collection, getDocs, query, runTransaction, serverTimestamp, where, doc, type Timestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import type { UserProfile } from "../auth/AuthContext";

export type LetterStatus = "menunggu_rt" | "menunggu_rw" | "diproses" | "selesai" | "ditolak";

export type LetterRequest = {
  id: string;
  requesterUid: string;
  requesterName: string;
  requesterResidentId?: string;
  letterType: string;
  purpose: string;
  details: string;
  rtId: string;
  rwId: string;
  status: LetterStatus;
  letterNumber?: string;
  issuedAt?: Timestamp;
  issuedBy?: string;
  reviewNote?: string;
  createdAt?: Timestamp;
};

function requireDb() {
  if (!db) throw new Error("Layanan data belum siap. Hubungi pengelola aplikasi.");
  return db;
}

export async function listLetterRequests(uid: string, profile: UserProfile): Promise<LetterRequest[]> {
  const firestore = requireDb();
  const requests = collection(firestore, "letterRequests");
  let requestsQuery;

  if (profile.role === "super_admin" || profile.role === "admin_desa") {
    requestsQuery = query(requests);
  } else if (profile.role === "ketua_rt_rw") {
    if (!profile.rwId) throw new Error("Profil ketua perlu dilengkapi dengan rwId.");
    requestsQuery = profile.leaderScope === "rw"
      ? query(requests, where("rwId", "==", profile.rwId))
      : profile.rtId
        ? query(requests, where("rtId", "==", profile.rtId), where("rwId", "==", profile.rwId))
        : (() => { throw new Error("Profil ketua RT perlu dilengkapi dengan rtId."); })();
  } else if (profile.role === "warga") {
    requestsQuery = query(requests, where("requesterUid", "==", uid));
  } else {
    throw new Error("Peran akun belum dikenali.");
  }

  const snapshot = await getDocs(requestsQuery);
  return snapshot.docs
    .map((item) => ({ id: item.id, ...(item.data() as Omit<LetterRequest, "id">) }))
    .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
}

export async function createLetterRequest(input: Omit<LetterRequest, "id" | "status" | "createdAt">) {
  const firestore = requireDb();
  await addDoc(collection(firestore, "letterRequests"), {
    ...input,
    status: "menunggu_rt" satisfies LetterStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateLetterStatus(id: string, status: LetterStatus, reviewerUid: string, reviewNote: string) {
  const firestore = requireDb();
  const requestRef = doc(firestore, "letterRequests", id);
  const monthCodes = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  const typeCodes: Record<string, string> = {
    "Surat Keterangan Domisili": "SKD",
    "Surat Keterangan Usaha": "SKU",
    "Surat Pengantar SKCK": "SKCK",
    "Surat Keterangan Tidak Mampu": "SKTM",
    "Surat Keterangan Umum": "SKUM",
  };

  await runTransaction(firestore, async (transaction) => {
    const requestSnapshot = await transaction.get(requestRef);
    if (!requestSnapshot.exists()) throw new Error("Pengajuan surat tidak ditemukan.");
    const request = requestSnapshot.data() as Omit<LetterRequest, "id">;
    let issuance: { letterNumber: string; issuedAt: ReturnType<typeof serverTimestamp>; issuedBy: string } | undefined;

    if (status === "selesai" && !request.letterNumber) {
      const now = new Date();
      const year = now.getFullYear();
      const typeCode = typeCodes[request.letterType] ?? "SKUM";
      const counterId = `${year}_${typeCode}_RT${request.rtId}_RW${request.rwId}`;
      const counterRef = doc(firestore, "letterCounters", counterId);
      const counterSnapshot = await transaction.get(counterRef);
      const sequence = (counterSnapshot.exists() ? Number(counterSnapshot.data().sequence) : 0) + 1;
      const letterNumber = `${String(sequence).padStart(3, "0")}/${typeCode}/RT${request.rtId}/RW${request.rwId}/${monthCodes[now.getMonth()]}/${year}`;
      transaction.set(counterRef, {
        sequence,
        year,
        typeCode,
        rtId: request.rtId,
        rwId: request.rwId,
        updatedAt: serverTimestamp(),
      });
      issuance = { letterNumber, issuedAt: serverTimestamp(), issuedBy: reviewerUid };
    }

    transaction.update(requestRef, {
      status,
      reviewedBy: reviewerUid,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      reviewNote: reviewNote.trim(),
      ...(issuance ?? {}),
    });
  });
}
