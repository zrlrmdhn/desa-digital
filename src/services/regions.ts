import { addDoc, collection, getDocs, serverTimestamp, updateDoc, doc } from "firebase/firestore";
import { db } from "../lib/firebase";

export type RegionData = {
  rtId: string;
  rwId: string;
  leaderName: string;
  leaderUid: string;
};

export type RegionRecord = RegionData & { id: string };

function requireDb() {
  if (!db) throw new Error("Layanan data belum siap. Hubungi pengelola aplikasi.");
  return db;
}

export async function listRegions(): Promise<RegionRecord[]> {
  const snapshot = await getDocs(collection(requireDb(), "regions"));
  return snapshot.docs
    .map((item) => ({ id: item.id, ...(item.data() as RegionData) }))
    .sort((a, b) => a.rwId.localeCompare(b.rwId, "id") || a.rtId.localeCompare(b.rtId, "id"));
}

export async function saveRegion(data: RegionData, regionId?: string): Promise<void> {
  if (!/^\d{3}$/.test(data.rtId.trim()) || !/^\d{3}$/.test(data.rwId.trim())) {
    throw new Error("Nomor RT dan RW harus masing-masing terdiri dari tepat 3 angka, misalnya 001.");
  }
  const firestore = requireDb();
  const regionData = {
    rtId: data.rtId.trim(),
    rwId: data.rwId.trim(),
    leaderName: data.leaderName.trim(),
    leaderUid: data.leaderUid.trim(),
    updatedAt: serverTimestamp(),
  };

  if (regionId) {
    await updateDoc(doc(firestore, "regions", regionId), regionData);
    return;
  }

  await addDoc(collection(firestore, "regions"), {
    ...regionData,
    createdAt: serverTimestamp(),
  });
}
