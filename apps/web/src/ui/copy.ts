import type { ChallengeMode, DifficultyTier, RouteValidationError, TransitMode } from "../domain.js";

/** Game time as players read it: whole minutes, never "0". */
export function formatMinutes(seconds: number): string {
  return `~${Math.max(1, Math.round(seconds / 60))} dk`;
}

export const MODE_LABELS: Record<ChallengeMode, string> = {
  daily: "Günün Görevi",
  free_journey: "Serbest Yolculuk",
  scenario: "Kesinti Görevi",
  story: "İzmir'in Bir Günü",
};

export const DIFFICULTY_TR: Record<DifficultyTier, string> = {
  easy: "Kolay",
  medium: "Orta",
  hard: "Zor",
};

export const FILTER_MODES: readonly { mode: TransitMode; label: string }[] = [
  { mode: "metro", label: "Metro" },
  { mode: "rail", label: "İZBAN" },
  { mode: "tram", label: "Tramvay" },
  { mode: "ferry", label: "Vapur" },
  { mode: "bus", label: "Otobüs" },
];

export function modeLabel(mode: TransitMode | undefined): string {
  return FILTER_MODES.find((f) => f.mode === mode)?.label ?? "";
}

/** Player-facing Turkish reason for a broken rule; never shows raw IDs. */
export function describeRuleErrorTr(error: RouteValidationError, stopName: (id: string) => string): string {
  switch (error.code) {
    case "FORBIDDEN_STOP_VISITED":
      return `${error.stopId ? stopName(error.stopId) : "Kapalı bir durak"} bu görevde kapalı.`;
    case "MISSING_REQUIRED_STOP":
      return `${error.stopId ? stopName(error.stopId) : "Zorunlu durak"} durağına uğramadın.`;
    case "MAX_TRANSFERS_EXCEEDED":
      return "Aktarma sınırı aşıldı.";
    case "DISALLOWED_MODE":
      return "Bu görevde kullanılamayan bir ulaşım türü seçildi.";
    case "INVALID_TARGET_STOP":
      return "Rota hedef durakta bitmedi.";
    default:
      return "Rota görevin kurallarına uymadı.";
  }
}

export function formatBreakdownTr(code: string, points: number, fallbackLabel: string, fallbackExp: string) {
  if (code === "COMPLETION_BASE") {
    return { label: "Geçerli tamamlama", explanation: "Başlangıçtan hedefe geçerli rota tamamlandı." };
  }
  if (code === "EFFICIENCY_BONUS") {
    return {
      label: "Süre",
      explanation:
        points >= 30
          ? "En iyi rotanın süresini yakaladın ya da geçtin."
          : points > 0
            ? "En iyi rotanın süresine yakın kaldın."
            : "En iyi rotadan epey uzun sürdü.",
    };
  }
  if (code === "TRANSFER_BONUS") {
    return {
      label: "Aktarma",
      explanation:
        points >= 20
          ? "En iyi rota kadar ya da daha az aktarma yaptın."
          : points > 0
            ? "En iyi rotadan 1 fazla aktarma yaptın."
            : "En iyi rotadan birkaçtan fazla aktarma yaptın.",
    };
  }
  if (code === "PLANNING_BONUS") {
    return {
      label: "Planlama",
      explanation:
        points >= 20
          ? "Hiç geri almadan bitirdin."
          : points > 0
            ? "Bir kez geri aldın."
            : "Birden fazla kez geri aldın ya da rotayı sıfırladın.",
    };
  }
  if (code === "CYCLE_PENALTY") {
    return { label: "Aynı durağa dönüş", explanation: "Rota aynı durağa birden fazla kez uğradı." };
  }
  if (code === "HARD_CONSTRAINT_FAILED") {
    return { label: "Kurallara uymadı", explanation: fallbackExp };
  }
  return { label: fallbackLabel, explanation: fallbackExp };
}
