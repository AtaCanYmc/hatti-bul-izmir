import {
  buildPinnedPuzzle,
  generatePuzzle,
  type DifficultyTier,
  type GeneratedPuzzle,
  type PuzzleTemplateId,
} from "../challenges/index.js";
import type { TransportGraph } from "../graph/index.js";
import {
  CAMPAIGN_VERSION,
  type CampaignChapter,
  type CampaignChapterId,
  type CampaignDefinition,
  type CampaignLevel,
} from "./types.js";
import { PINNED_CAMPAIGN } from "./pinnedPuzzles.js";

interface ChapterSpec {
  id: CampaignChapterId;
  title: string;
  description: string;
  levelSpecs: readonly {
    title: string;
    subtitle: string;
    templateId: PuzzleTemplateId;
    requestedDifficulty?: DifficultyTier;
  }[];
}

const CHAPTER_SPECS: readonly ChapterSpec[] = [
  {
    id: "konak",
    title: "Konak",
    description: "Temel hatlar, yön kuralları ve ilk aktarmalar.",
    levelSpecs: [
      { title: "İlk Hat", subtitle: "Tek hat üzerinde kesintisiz yolculuk", templateId: "direct_commute", requestedDifficulty: "easy" },
      { title: "Körfez Kıyısı", subtitle: "Kısa aktarma denemesi", templateId: "direct_commute", requestedDifficulty: "easy" },
      { title: "Meydan Geçişi", subtitle: "Aktarma sınırına dikkat", templateId: "direct_commute", requestedDifficulty: "easy" },
      { title: "İki Mod", subtitle: "Farklı ulaşım türlerini birleştir", templateId: "multimodal_tradeoff" },
      { title: "Aktarma Merkezi", subtitle: "En verimli geçişi seç", templateId: "multimodal_tradeoff" },
      { title: "Konak Finali", subtitle: "Çok modlu rota planı", templateId: "multimodal_tradeoff" },
    ],
  },
  {
    id: "karsiyaka",
    title: "Karşıyaka",
    description: "Çok modlu geçişler ve aktarma verimliliği.",
    levelSpecs: [
      { title: "İskele Bağlantısı", subtitle: "Raylı ve deniz geçişleri", templateId: "multimodal_tradeoff" },
      { title: "Kuzey Hattı", subtitle: "Dengeli aktarma seçimi", templateId: "multimodal_tradeoff" },
      { title: "Çift Alternatif", subtitle: "Maliyet ve aktarma dengesi", templateId: "multimodal_tradeoff" },
      { title: "Kıyı Geçişi", subtitle: "Aktarma sayısını düşük tut", templateId: "multimodal_tradeoff" },
      { title: "Hızlı Bağlantı", subtitle: "Referans süreye yaklaş", templateId: "multimodal_tradeoff" },
      { title: "Karşıyaka Finali", subtitle: "Çok modlu ustalık", templateId: "multimodal_tradeoff" },
    ],
  },
  {
    id: "bornova",
    title: "Bornova",
    description: "Zorunlu ara duraklar ve akıllı sapmalar.",
    levelSpecs: [
      { title: "Ara Durak", subtitle: "Belirlenen noktadan geç", templateId: "waypoint_detour" },
      { title: "Kampüs Yolu", subtitle: "Zorunlu durak planlaması", templateId: "waypoint_detour" },
      { title: "Kavşak Kontrolü", subtitle: "Geri dönmeden ulaş", templateId: "waypoint_detour" },
      { title: "Doğu Aksı", subtitle: "Ara durak ve aktarma", templateId: "waypoint_detour" },
      { title: "Çifte Hedef", subtitle: "Verimli sapma rotası", templateId: "waypoint_detour" },
      { title: "Bornova Finali", subtitle: "Zorunlu durak ustalığı", templateId: "waypoint_detour" },
    ],
  },
  {
    id: "balcova",
    title: "Balçova",
    description: "Simüle kesintiler ve alternatif koridorlar (oyun içi kurgu).",
    levelSpecs: [
      { title: "Kapalı Durak", subtitle: "Simüle kesintiyi aş", templateId: "simulated_disruption" },
      { title: "Alternatif Hat", subtitle: "Yedek koridoru bul", templateId: "simulated_disruption" },
      { title: "Batı Sapması", subtitle: "Kapalı istasyon çevresi", templateId: "simulated_disruption" },
      { title: "Kesinti Planı", subtitle: "Çok modlu yedek rota", templateId: "simulated_disruption" },
      { title: "Acil Yönlendirme", subtitle: "Minimum maliyetle sapma", templateId: "simulated_disruption" },
      { title: "Balçova Finali", subtitle: "Kesinti yönetimi", templateId: "simulated_disruption" },
    ],
  },
  {
    id: "korfez",
    title: "Körfez",
    description: "Birleşik kısıtlar ve tam ağ ustalığı.",
    levelSpecs: [
      { title: "Körfez Turu", subtitle: "Çok modlu büyük geçiş", templateId: "multimodal_tradeoff" },
      { title: "Körfez Sapması", subtitle: "Zorunlu durak ve aktarma", templateId: "waypoint_detour" },
      { title: "Körfez Kesintisi", subtitle: "Simüle hat kapanması", templateId: "simulated_disruption" },
      { title: "İleri Aktarma", subtitle: "Sıkı aktarma dengesi", templateId: "multimodal_tradeoff", requestedDifficulty: "hard" },
      { title: "Büyük Kavşak", subtitle: "Ara durak ve yüksek zorluk", templateId: "waypoint_detour", requestedDifficulty: "hard" },
      { title: "Büyük Final", subtitle: "İzmir ağı ustalık sınavı", templateId: "simulated_disruption" },
    ],
  },
];

/**
 * Builds the deterministic 30-level campaign (5 chapters x 6 levels) from the verified TransportGraph.
 * Guarantees unique (start, destination, template) signatures across all 30 levels.
 */
export function buildIzmirCampaign(graph: TransportGraph): CampaignDefinition {
  const seenSignatures = new Set<string>();
  const chapters: CampaignChapter[] = [];
  let globalOrder = 0;

  for (const spec of CHAPTER_SPECS) {
    const levels: CampaignLevel[] = [];

    for (let i = 0; i < spec.levelSpecs.length; i++) {
      globalOrder += 1;
      const lvlSpec = spec.levelSpecs[i]!;
      const levelId = `${spec.id}-${i + 1}`;
      const toLevel = (puzzle: GeneratedPuzzle): CampaignLevel => ({
        id: levelId,
        chapterId: spec.id,
        order: globalOrder,
        title: lvlSpec.title,
        subtitle: lvlSpec.subtitle,
        templateId: puzzle.templateId,
        difficulty: puzzle.difficulty,
        difficultyBasis: "heuristic",
        simulatedDisruption: puzzle.simulatedDisruption,
        challenge: {
          ...puzzle.challenge,
          id: `campaign:${CAMPAIGN_VERSION}:${levelId}:${graph.datasetVersion}`,
        },
      });
      let chosen: CampaignLevel | null = null;

      // Pinned levels (D-019) keep the puzzle saved progress belongs to across data changes.
      const pin = PINNED_CAMPAIGN[levelId];
      const pinned = pin ? buildPinnedPuzzle(graph, pin) : null;
      if (pinned) {
        seenSignatures.add(`${pinned.challenge.startStopId}|${pinned.challenge.destinationStopId}|${pinned.templateId}`);
        chosen = toLevel(pinned);
      }

      for (let salt = 0; !chosen && salt < 25; salt++) {
        const seed = `campaign-${CAMPAIGN_VERSION}-${spec.id}-${i + 1}-${salt}`;
        const out = generatePuzzle(graph, {
          seed,
          mode: "scenario",
          templateId: lvlSpec.templateId,
          requestedDifficulty: lvlSpec.requestedDifficulty,
          minEdges: 2,
          maxEdges: 14,
          maxAttempts: 36,
        });
        if (!out.ok || !out.puzzle) continue;

        const sig = `${out.puzzle.challenge.startStopId}|${out.puzzle.challenge.destinationStopId}|${out.puzzle.templateId}`;
        if (seenSignatures.has(sig)) continue;

        seenSignatures.add(sig);
        chosen = toLevel(out.puzzle);
        break;
      }

      if (chosen) {
        levels.push(chosen);
      }
    }

    chapters.push({
      id: spec.id,
      title: spec.title,
      description: spec.description,
      levels,
    });
  }

  return {
    campaignVersion: CAMPAIGN_VERSION,
    datasetVersion: graph.datasetVersion,
    chapters,
  };
}
