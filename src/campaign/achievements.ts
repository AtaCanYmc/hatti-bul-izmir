import type { PlayerProgressState } from "./storage.js";

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  check: (state: PlayerProgressState) => boolean;
}

function chapterCompletedCount(state: PlayerProgressState, prefix: string): number {
  let count = 0;
  for (let i = 1; i <= 6; i++) {
    if (state.campaignLevels[`${prefix}-${i}`]?.completed) count += 1;
  }
  return count;
}

export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  {
    id: "first_journey",
    title: "İlk Yolculuk",
    description: "İlk geçerli rotanı tamamla.",
    check: (s) => s.totalCompletedMissions >= 1,
  },
  {
    id: "konak_master",
    title: "Konak Rehberi",
    description: "Konak bölümündeki 6 görevi tamamla.",
    check: (s) => chapterCompletedCount(s, "konak") >= 6,
  },
  {
    id: "karsiyaka_master",
    title: "Karşıyaka Geçidi",
    description: "Karşıyaka bölümündeki 6 görevi tamamla.",
    check: (s) => chapterCompletedCount(s, "karsiyaka") >= 6,
  },
  {
    id: "bornova_master",
    title: "Bornova Kavşağı",
    description: "Bornova bölümündeki 6 görevi tamamla.",
    check: (s) => chapterCompletedCount(s, "bornova") >= 6,
  },
  {
    id: "balcova_master",
    title: "Balçova Yedek Hattı",
    description: "Balçova bölümündeki 6 görevi tamamla.",
    check: (s) => chapterCompletedCount(s, "balcova") >= 6,
  },
  {
    id: "korfez_master",
    title: "Körfez Ustası",
    description: "Körfez bölümündeki 6 görevi tamamla.",
    check: (s) => chapterCompletedCount(s, "korfez") >= 6,
  },
  {
    id: "five_modes",
    title: "Beş Modlu İzmir",
    description: "Metro, İZBAN, Tramvay, Vapur ve Otobüs hatlarının tümünü kullan.",
    check: (s) =>
      (["metro", "rail", "tram", "ferry", "bus"] as const).every(
        (m) => (s.modeUsageCounts[m] ?? 0) > 0,
      ),
  },
  {
    id: "zero_transfer_pro",
    title: "Aktarmasız Ustalık",
    description: "Aktarmasız bir görevi Ustalık (3/3) derecesiyle tamamla.",
    check: (s) => s.zeroTransferMasteryCount >= 1,
  },
  {
    id: "multimodal_navigator",
    title: "Çok Modlu Kaptan",
    description: "En az 2 aktarmalı geçerli bir rota tamamla.",
    check: (s) => s.completedMultimodal2Plus >= 1,
  },
  {
    id: "disruption_solver",
    title: "Kesinti Çözücü",
    description: "Simüle kesinti görevini geçerli tamamla.",
    check: (s) => s.completedDisruptions >= 1,
  },
  {
    id: "explorer_25",
    title: "İzmir Kaşifi",
    description: "En az 25 benzersiz İzmir durağını ziyaret et.",
    check: (s) => s.visitedStopIds.length >= 25,
  },
  {
    id: "daily_streak_3",
    title: "Üç Günlük Seri",
    description: "3 gün üst üste Günün Görevi tamamla.",
    check: (s) => s.dailyStreak.best >= 3,
  },
];

/**
 * Pure, deterministic, idempotent achievement evaluator.
 */
export function evaluateUnlockedAchievements(state: PlayerProgressState): string[] {
  const unlocked = new Set(state.unlockedAchievements);
  for (const ach of ACHIEVEMENTS) {
    if (ach.check(state)) {
      unlocked.add(ach.id);
    }
  }
  return Array.from(unlocked).sort((a, b) => a.localeCompare(b));
}
