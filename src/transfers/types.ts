import type {
  QuarantinedRecord,
  SnapshotValidationResult,
  SourceProvenance,
  TransferConfidence,
  TransferSource,
  TransferVerificationStatus,
  TransitSnapshot,
  TransitTransfer,
} from "../transit-schema/index.js";

export type TransferEvidenceType = "official_source" | "field_survey" | "none";

export interface TransferEvidence {
  evidenceType: TransferEvidenceType;
  references: string[];
  /** Valid ISO-8601 date ("YYYY-MM-DD") or UTC timestamp, or null when unverified. */
  verifiedAt: string | null;
  notes: string;
}

export interface CuratedTransferEntry {
  id: string;
  hub: string;
  fromStopId: string;
  toStopId: string;
  transferType: TransitTransfer["transferType"];
  bidirectional: boolean;
  /** Must remain null unless supported by explicit evidence. */
  walkDistanceMeters: number | null;
  /** Must remain null unless supported by explicit evidence. */
  walkTimeSec: number | null;
  verificationStatus: TransferVerificationStatus;
  source: TransferSource;
  confidence: TransferConfidence;
  origin: "official" | "manual_curated";
  evidence: TransferEvidence;
}

export interface CuratedTransferRegistry {
  registryVersion: "1.0.0";
  city: "izmir";
  provenance: SourceProvenance;
  entries: CuratedTransferEntry[];
}

export interface DirectedTransferEdge {
  transferId: string;
  fromStopId: string;
  toStopId: string;
  transferType: TransitTransfer["transferType"];
  walkDistanceMeters: number | null;
  walkTimeSec: number | null;
  verificationStatus: TransferVerificationStatus;
  source: TransferSource;
  confidence: TransferConfidence;
  origin: "official" | "manual_curated";
  provenanceId?: string;
}

export interface TransferRegistryIssue {
  code: string;
  entryId: string;
  message: string;
}

export interface ApplyTransfersResult {
  snapshot: TransitSnapshot;
  validation: SnapshotValidationResult;
  promotedTransfers: TransitTransfer[];
  excludedUnverified: CuratedTransferEntry[];
  quarantine: QuarantinedRecord[];
  issues: TransferRegistryIssue[];
}
