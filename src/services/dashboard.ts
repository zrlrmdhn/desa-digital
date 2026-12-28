import { listResidents } from "./residents";
import { listLetterRequests } from "./letters";
import { listComplaints } from "./complaints";
import { listAnnouncements } from "./announcements";
import type { UserProfile } from "../auth/AuthContext";
import type { ResidentRecord } from "./residents";
import type { LetterRequest } from "./letters";
import type { ComplaintRecord } from "./complaints";
import type { Announcement } from "./announcements";

export type DashboardData = {
  residentCount: number;
  familyCount: number;
  maleCount: number;
  femaleCount: number;
  letterCount: number;
  pendingLetters: number;
  activeComplaints: number;
  complaintCount: number;
  announcementCount: number;
  residentProfile: ResidentRecord | null;
  recentLetters: LetterRequest[];
  recentComplaints: ComplaintRecord[];
  recentAnnouncements: Announcement[];
};

export async function getDashboardData(uid: string, profile: UserProfile): Promise<DashboardData> {
  const results = await Promise.allSettled([
    listResidents(uid, profile),
    listLetterRequests(uid, profile),
    listComplaints(uid, profile),
    listAnnouncements(profile),
  ]);
  const labels = ["penduduk", "surat", "pengaduan", "pengumuman"];
  const failures = results.flatMap((result, index) => result.status === "rejected"
    ? [`${labels[index]}: ${result.reason instanceof Error ? result.reason.message : String(result.reason)}`]
    : []);
  if (failures.length) throw new Error(failures.join("; "));
  const [residents, letters, complaints, announcements] = results.map((result) =>
    result.status === "fulfilled" ? result.value : [],
  ) as [ResidentRecord[], LetterRequest[], ComplaintRecord[], Announcement[]];

  return {
    residentCount: residents.length,
    familyCount: new Set(residents.map((resident) => resident.kkNumber).filter(Boolean)).size,
    maleCount: residents.filter((resident) => resident.gender === "Laki-laki").length,
    femaleCount: residents.filter((resident) => resident.gender === "Perempuan").length,
    letterCount: letters.length,
    pendingLetters: letters.filter((item) => item.status !== "selesai" && item.status !== "ditolak").length,
    activeComplaints: complaints.filter((item) => item.status !== "selesai" && item.status !== "ditolak").length,
    complaintCount: complaints.length,
    announcementCount: announcements.filter((item) => item.isPublished).length,
    residentProfile: profile.role === "warga" ? residents[0] ?? null : null,
    recentLetters: letters.slice(0, 5),
    recentComplaints: complaints.slice(0, 3),
    recentAnnouncements: announcements.filter((item) => item.isPublished).slice(0, 3),
  };
}


