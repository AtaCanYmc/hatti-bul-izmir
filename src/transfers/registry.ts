import {
  parseServiceDate,
  validateTransitSnapshot,
  type QuarantinedRecord,
  type TransitSnapshot,
  type TransitTransfer,
} from "../transit-schema/index.js";
import type {
  ApplyTransfersResult,
  CuratedTransferEntry,
  CuratedTransferRegistry,
  DirectedTransferEdge,
  TransferRegistryIssue,
} from "./types.js";

const ISO_UTC_TS_RE = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?Z$/;

export function isValidIsoDateOrTimestamp(value: string): boolean {
  if (parseServiceDate(value) !== null) {
    return true;
  }
  const match = ISO_UTC_TS_RE.exec(value);
  if (!match) {
    return false;
  }
  return parseServiceDate(match[1]!) !== null;
}

/**
 * Expands canonical TransitTransfer records into explicit directed transfer edges.
 * Bidirectional transfers emit both (from -> to) and (to -> from); directed transfers emit only (from -> to).
 */
export function expandDirectedTransfers(transfers: readonly TransitTransfer[]): DirectedTransferEdge[] {
  const edges: DirectedTransferEdge[] = [];

  for (const tr of transfers) {
    const base = {
      transferId: tr.id,
      transferType: tr.transferType,
      walkDistanceMeters: tr.walkDistanceMeters,
      walkTimeSec: tr.walkTimeSec,
      verificationStatus: tr.verificationStatus,
      source: tr.source,
      confidence: tr.confidence,
      origin: tr.origin,
      ...(tr.provenanceId !== undefined ? { provenanceId: tr.provenanceId } : {}),
    };

    edges.push({ ...base, fromStopId: tr.fromStopId, toStopId: tr.toStopId });
    if (tr.bidirectional) {
      edges.push({ ...base, fromStopId: tr.toStopId, toStopId: tr.fromStopId });
    }
  }

  edges.sort(
    (a, b) =>
      a.fromStopId.localeCompare(b.fromStopId) ||
      a.toStopId.localeCompare(b.toStopId) ||
      a.transferId.localeCompare(b.transferId),
  );
  return edges;
}

/**
 * Validates a curated transfer registry against a TransitSnapshot and applies ONLY verified transfers.
 * Fails closed: invalid entries are quarantined; unverified entries are separated into excludedUnverified.
 */
export function applyCuratedTransfers(
  snapshot: TransitSnapshot,
  registry: CuratedTransferRegistry,
): ApplyTransfersResult {
  const issues: TransferRegistryIssue[] = [];
  const quarantine: QuarantinedRecord[] = [];
  const promotedTransfers: TransitTransfer[] = [];
  const excludedUnverified: CuratedTransferEntry[] = [];

  const provId = registry.provenance?.sourceId?.trim() ?? "";
  const licenseId = registry.provenance?.licenseId?.trim() ?? "";
  if (!provId || !licenseId) {
    const msg = "Transfer registry provenance must include non-empty sourceId and licenseId";
    issues.push({ code: "INVALID_REGISTRY_PROVENANCE", entryId: "<registry>", message: msg });
    for (const entry of registry.entries) {
      quarantine.push({
        sourceId: provId || "curated-transfers",
        entityType: "transfer",
        rawRecord: entry,
        code: "INVALID_REGISTRY_PROVENANCE",
        reason: msg,
      });
    }
    const validation = validateTransitSnapshot(snapshot);
    return { snapshot, validation, promotedTransfers, excludedUnverified, quarantine, issues };
  }

  const stopIds = new Set(snapshot.stops.map((s) => s.id));
  const seenIds = new Set<string>(snapshot.transfers.map((t) => t.id));
  const claimedDirectedEdges = new Map<string, string>();

  // Seed directed edges from any existing snapshot transfers
  for (const existing of expandDirectedTransfers(snapshot.transfers)) {
    claimedDirectedEdges.set(`${existing.fromStopId}->${existing.toStopId}`, existing.transferId);
  }

  // Deterministic input ordering
  const sortedEntries = [...registry.entries].sort((a, b) => a.id.localeCompare(b.id));

  for (const entry of sortedEntries) {
    const entryErrors: TransferRegistryIssue[] = [];
    const addErr = (code: string, message: string) => {
      entryErrors.push({ code, entryId: entry.id || "<missing-id>", message });
    };

    if (!entry.id.trim()) {
      addErr("MISSING_TRANSFER_ID", "Transfer entry must have a non-empty id");
    } else if (seenIds.has(entry.id)) {
      addErr("DUPLICATE_TRANSFER_ID", `Duplicate transfer ID "${entry.id}"`);
    }

    if (entry.fromStopId === entry.toStopId) {
      addErr("SELF_TRANSFER", `Transfer "${entry.id}" cannot connect "${entry.fromStopId}" to itself`);
    }
    if (!stopIds.has(entry.fromStopId)) {
      addErr("DANGLING_STOP_REF", `Transfer "${entry.id}" references unknown fromStopId "${entry.fromStopId}"`);
    }
    if (!stopIds.has(entry.toStopId)) {
      addErr("DANGLING_STOP_REF", `Transfer "${entry.id}" references unknown toStopId "${entry.toStopId}"`);
    }

    if (
      entry.walkDistanceMeters !== null &&
      (!Number.isFinite(entry.walkDistanceMeters) || entry.walkDistanceMeters < 0)
    ) {
      addErr("INVALID_WALK_METRIC", `Transfer "${entry.id}" has invalid walkDistanceMeters`);
    }
    if (entry.walkTimeSec !== null && (!Number.isFinite(entry.walkTimeSec) || entry.walkTimeSec < 0)) {
      addErr("INVALID_WALK_METRIC", `Transfer "${entry.id}" has invalid walkTimeSec`);
    }

    if (entry.origin !== "official" && entry.origin !== "manual_curated") {
      addErr("PROXIMITY_OR_INVALID_TRANSFER_ORIGIN", `Transfer "${entry.id}" has disallowed origin`);
    }

    // Directed-pair conflict detection (expanding bidirectional entries first)
    const candidateEdges = entry.bidirectional
      ? [`${entry.fromStopId}->${entry.toStopId}`, `${entry.toStopId}->${entry.fromStopId}`]
      : [`${entry.fromStopId}->${entry.toStopId}`];

    for (const edgeKey of candidateEdges) {
      const existingOwner = claimedDirectedEdges.get(edgeKey);
      if (existingOwner) {
        addErr(
          "CONFLICTING_DIRECTED_TRANSFER",
          `Transfer "${entry.id}" conflicts with existing transfer "${existingOwner}" on directed edge ${edgeKey}`,
        );
      }
    }

    // Evidence & confidence consistency validation
    const ev = entry.evidence;
    if (ev.verifiedAt !== null && !isValidIsoDateOrTimestamp(ev.verifiedAt)) {
      addErr("INVALID_VERIFIED_AT", `Transfer "${entry.id}" has invalid ISO verifiedAt "${ev.verifiedAt}"`);
    }

    if (entry.verificationStatus === "official_verified") {
      if (entry.source === "manual_curation" || entry.origin !== "official") {
        addErr(
          "INVALID_TRANSFER_VERIFICATION_CLAIM",
          `Transfer "${entry.id}" claiming official_verified must have official origin and non-manual source`,
        );
      }
      if (ev.evidenceType !== "official_source" || ev.references.length === 0 || ev.verifiedAt === null) {
        addErr(
          "MISSING_OFFICIAL_EVIDENCE",
          `Transfer "${entry.id}" with official_verified requires official_source evidence, references, and verifiedAt`,
        );
      }
      if (entry.confidence === "low") {
        addErr(
          "INCONSISTENT_CONFIDENCE_VERIFICATION",
          `Transfer "${entry.id}" with official_verified cannot have low confidence`,
        );
      }
    } else if (entry.verificationStatus === "field_verified") {
      if (ev.evidenceType !== "field_survey" || ev.references.length === 0 || ev.verifiedAt === null) {
        addErr(
          "MISSING_FIELD_EVIDENCE",
          `Transfer "${entry.id}" with field_verified requires field_survey evidence, references, and verifiedAt`,
        );
      }
      if (entry.confidence === "low") {
        addErr(
          "INCONSISTENT_CONFIDENCE_VERIFICATION",
          `Transfer "${entry.id}" with field_verified cannot have low confidence`,
        );
      }
    } else if (entry.verificationStatus === "unverified_manual") {
      if (entry.confidence === "high") {
        addErr(
          "INCONSISTENT_CONFIDENCE_VERIFICATION",
          `Unverified transfer "${entry.id}" cannot claim high confidence`,
        );
      }
    }

    if (entryErrors.length > 0) {
      issues.push(...entryErrors);
      quarantine.push({
        sourceId: provId,
        entityType: "transfer",
        rawRecord: entry,
        code: entryErrors[0]!.code,
        reason: entryErrors.map((e) => e.message).join("; "),
      });
      continue;
    }

    seenIds.add(entry.id);
    for (const edgeKey of candidateEdges) {
      claimedDirectedEdges.set(edgeKey, entry.id);
    }

    if (entry.verificationStatus === "unverified_manual") {
      excludedUnverified.push(entry);
      continue;
    }

    promotedTransfers.push({
      id: entry.id,
      fromStopId: entry.fromStopId,
      toStopId: entry.toStopId,
      transferType: entry.transferType,
      walkDistanceMeters: entry.walkDistanceMeters,
      walkTimeSec: entry.walkTimeSec,
      bidirectional: entry.bidirectional,
      verificationStatus: entry.verificationStatus,
      source: entry.source,
      confidence: entry.confidence,
      origin: entry.origin,
      provenanceId: provId,
      ...(ev.notes ? { notes: ev.notes } : {}),
    });
  }

  const nextProvenance = [...snapshot.provenance];
  if (promotedTransfers.length > 0 && !nextProvenance.some((p) => p.sourceId === provId)) {
    nextProvenance.push(registry.provenance);
    nextProvenance.sort((a, b) => a.sourceId.localeCompare(b.sourceId));
  }

  const nextTransfers = [...snapshot.transfers, ...promotedTransfers].sort((a, b) => a.id.localeCompare(b.id));
  const nextSnapshot: TransitSnapshot = {
    ...snapshot,
    provenance: nextProvenance,
    transfers: nextTransfers,
    quarantine: [...snapshot.quarantine, ...quarantine],
  };

  const validation = validateTransitSnapshot(nextSnapshot);
  return {
    snapshot: nextSnapshot,
    validation,
    promotedTransfers,
    excludedUnverified,
    quarantine,
    issues,
  };
}
