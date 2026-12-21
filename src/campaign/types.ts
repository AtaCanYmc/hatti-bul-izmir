import type { Challenge, DifficultyTier, PuzzleTemplateId } from "../challenges/index.js";

export const CAMPAIGN_VERSION = "1.0.0" as const;

export type CampaignChapterId = "konak" | "karsiyaka" | "bornova" | "balcova" | "korfez";

export interface CampaignLevel {
  id: string;
  chapterId: CampaignChapterId;
  order: number;
  title: string;
  subtitle: string;
  templateId: PuzzleTemplateId;
  difficulty: DifficultyTier;
  difficultyBasis: "heuristic";
  simulatedDisruption: boolean;
  challenge: Challenge;
}

export interface CampaignChapter {
  id: CampaignChapterId;
  title: string;
  description: string;
  levels: CampaignLevel[];
}

export interface CampaignDefinition {
  campaignVersion: typeof CAMPAIGN_VERSION;
  datasetVersion: string;
  chapters: CampaignChapter[];
}
