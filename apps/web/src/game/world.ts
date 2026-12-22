import {
  buildIzmirCampaign,
  buildTransportGraph,
  type CampaignChapter,
  type CampaignLevel,
  type GraphEdge,
  type TransitSnapshot,
  type TransportGraph,
} from "../domain.js";

/** Everything derived once from the dataset: immutable for the life of the app. */
export interface World {
  snapshot: TransitSnapshot;
  graph: TransportGraph;
  edgeById: ReadonlyMap<string, GraphEdge>;
  chapters: readonly CampaignChapter[];
  levels: readonly CampaignLevel[];
  levelIds: readonly string[];
  levelById: ReadonlyMap<string, CampaignLevel>;
  /** Player-facing line names ("72", "M1"), by route id. */
  routeShortNames: ReadonlyMap<string, string>;
}

export function createWorld(snapshot: TransitSnapshot): World {
  const graph = buildTransportGraph(snapshot);
  const chapters = buildIzmirCampaign(graph).chapters;
  const levels = chapters.flatMap((c) => c.levels);
  return {
    snapshot,
    graph,
    edgeById: new Map(graph.edges.map((e) => [e.id, e])),
    chapters,
    levels,
    levelIds: levels.map((l) => l.id),
    levelById: new Map(levels.map((l) => [l.id, l])),
    routeShortNames: new Map(snapshot.routes.map((r) => [r.id, r.shortName])),
  };
}

export function stopName(world: World, stopId: string): string {
  return world.graph.nodes.get(stopId)?.stop.name ?? stopId;
}

export function lineLabel(world: World, routeId: string): string {
  return `Hat ${world.routeShortNames.get(routeId) ?? routeId}`;
}
