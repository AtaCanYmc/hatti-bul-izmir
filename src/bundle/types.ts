import type { GraphValidationReport } from "../graph/index.js";
import type {
  SnapshotValidationResult,
  SourceProvenance,
  TransitMode,
  TransitSnapshot,
} from "../transit-schema/index.js";

export const BUNDLE_SCHEMA_VERSION = "1.0.0" as const;

export interface DatasetBundleCounts {
  stops: number;
  routes: number;
  patterns: number;
  routeEdges: number;
  transferEdges: number;
  quarantined: number;
}

export interface DatasetBundleManifest {
  bundleSchemaVersion: typeof BUNDLE_SCHEMA_VERSION;
  dataSchemaVersion: TransitSnapshot["schemaVersion"];
  datasetVersion: string;
  transformationVersion: string;
  generatedAt: string;
  city: "izmir";
  activeModes: TransitMode[];
  sources: SourceProvenance[];
  counts: DatasetBundleCounts;
  snapshotSha256: string;
  snapshotValid: boolean;
  graphValid: boolean;
}

export interface DatasetBundle {
  manifest: DatasetBundleManifest;
  snapshot: TransitSnapshot;
  snapshotValidation: SnapshotValidationResult;
  graphValidation: GraphValidationReport;
}

export interface BuildDatasetBundleOptions {
  datasetVersion: string;
  generatedAt: string;
  transformationVersion?: string;
  includeUnverifiedTransfers?: boolean;
  includeInactiveStops?: boolean;
}

export interface BundleVerificationResult {
  valid: boolean;
  errors: string[];
}
