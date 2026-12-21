import { createHash } from "node:crypto";
import { buildTransportGraph, validateTransportGraph } from "../graph/index.js";
import { combineSnapshotSlices, type SnapshotSlice } from "../snapshot/index.js";
import type { TransitMode, TransitSnapshot } from "../transit-schema/index.js";
import {
  BUNDLE_SCHEMA_VERSION,
  type BuildDatasetBundleOptions,
  type BundleVerificationResult,
  type DatasetBundle,
  type DatasetBundleManifest,
} from "./types.js";

const ALL_MODES: readonly TransitMode[] = ["bus", "ferry", "metro", "rail", "tram"];

export function computeSnapshotSha256(snapshot: TransitSnapshot): string {
  return createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
}

/**
 * Builds a reproducible, versioned İzmir dataset bundle from independent mode snapshot slices.
 * Combines slices, validates the snapshot, builds and validates the canonical transport graph,
 * and emits a manifest with provenance, active modes, counts, and a SHA-256 integrity hash.
 */
export function buildDatasetBundle(
  options: BuildDatasetBundleOptions,
  slices: readonly SnapshotSlice[],
): DatasetBundle {
  const { snapshot, validation: snapshotValidation } = combineSnapshotSlices(
    {
      datasetVersion: options.datasetVersion,
      generatedAt: options.generatedAt,
    },
    slices,
  );

  const graph = buildTransportGraph(snapshot, {
    includeUnverifiedTransfers: options.includeUnverifiedTransfers,
    includeInactiveStops: options.includeInactiveStops,
  });
  const graphValidation = validateTransportGraph(graph);

  const activeModes = ALL_MODES.filter((mode) => graphValidation.modeCounts[mode].routeEdges > 0);
  const snapshotSha256 = computeSnapshotSha256(snapshot);

  const manifest: DatasetBundleManifest = {
    bundleSchemaVersion: BUNDLE_SCHEMA_VERSION,
    dataSchemaVersion: snapshot.schemaVersion,
    datasetVersion: snapshot.datasetVersion,
    transformationVersion: options.transformationVersion ?? "1.0.0",
    generatedAt: snapshot.generatedAt,
    city: snapshot.city,
    activeModes,
    sources: snapshot.provenance,
    counts: {
      stops: graphValidation.nodeCount,
      routes: snapshot.routes.length,
      patterns: snapshot.patterns.length,
      routeEdges: graphValidation.routeEdgeCount,
      transferEdges: graphValidation.transferEdgeCount,
      quarantined: snapshot.quarantine.length,
    },
    snapshotSha256,
    snapshotValid: snapshotValidation.valid,
    graphValid: graphValidation.valid,
  };

  return {
    manifest,
    snapshot,
    snapshotValidation,
    graphValidation,
  };
}

/**
 * Verifies schema compatibility, metadata consistency, integrity hash, and validation state
 * of a loaded DatasetBundle before runtime use.
 */
export function verifyDatasetBundle(bundle: DatasetBundle): BundleVerificationResult {
  const errors: string[] = [];

  if (bundle.manifest.bundleSchemaVersion !== BUNDLE_SCHEMA_VERSION) {
    errors.push(`Unsupported bundleSchemaVersion: ${String(bundle.manifest.bundleSchemaVersion)}`);
  }
  if (bundle.manifest.dataSchemaVersion !== bundle.snapshot.schemaVersion) {
    errors.push(
      `Manifest dataSchemaVersion (${bundle.manifest.dataSchemaVersion}) does not match snapshot schemaVersion (${bundle.snapshot.schemaVersion})`,
    );
  }
  if (bundle.manifest.datasetVersion !== bundle.snapshot.datasetVersion) {
    errors.push(
      `Manifest datasetVersion (${bundle.manifest.datasetVersion}) does not match snapshot datasetVersion (${bundle.snapshot.datasetVersion})`,
    );
  }
  if (bundle.manifest.city !== "izmir" || bundle.snapshot.city !== "izmir") {
    errors.push(`Expected city "izmir" in bundle manifest and snapshot`);
  }

  const actualHash = computeSnapshotSha256(bundle.snapshot);
  if (bundle.manifest.snapshotSha256 !== actualHash) {
    errors.push(
      `Snapshot SHA-256 mismatch: manifest has ${bundle.manifest.snapshotSha256}, computed ${actualHash}`,
    );
  }

  if (!bundle.snapshotValidation.valid || !bundle.manifest.snapshotValid) {
    errors.push("Snapshot validation failed");
  }
  if (!bundle.graphValidation.valid || !bundle.manifest.graphValid) {
    errors.push("Transport graph validation failed");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
