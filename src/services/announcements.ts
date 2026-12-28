import { addDoc, collection, doc, getDocs, query, serverTimestamp, updateDoc, where, type Timestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import type { UserProfile } from "../auth/AuthContext";

export type Announcement = {
  id: string;
  title: string;
  summary: string;
  content: string;
  isPublished: boolean;
  authorUid: string;
  authorName: string;
  createdAt?: Timestamp;
};

function requireDb() {
  if (!db) throw new Error("Layanan data belum siap. Hubungi pengelola aplikasi.");
  return db;
}

export async function listAnnouncements(profile: UserProfile): Promise<Announcement[]> {
  const items = collection(requireDb(), "announcements");
  const isAdmin = profile.role === "super_admin" || profile.role === "admin_desa";
  const announcementsQuery = isAdmin ? query(items) : query(items, where("isPublished", "==", true));
  const snapshot = await getDocs(announcementsQuery);
  return snapshot.docs
    .map((item) => ({ id: item.id, ...(item.data() as Omit<Announcement, "id">) }))
    .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
}

export async function saveAnnouncement(data: Omit<Announcement, "id">, announcementId?: string) {
  const firestore = requireDb();
  const payload = { ...data, updatedAt: serverTimestamp(), publishedAt: data.isPublished ? serverTimestamp() : null };
  if (announcementId) {
    await updateDoc(doc(firestore, "announcements", announcementId), payload);
    return;
  }
  await addDoc(collection(firestore, "announcements"), { ...payload, createdAt: serverTimestamp() });
}


