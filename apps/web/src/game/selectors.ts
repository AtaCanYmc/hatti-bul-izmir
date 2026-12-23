import { countTransfers, listMoveOptions, type Challenge, type GraphEdge, type MoveOption } from "../domain.js";
import { MODE_LABELS } from "../ui/copy.js";
import type { Attempt, GameState, Screen, Task } from "./types.js";
import { stopName, type World } from "./world.js";

/** Everything the planning screen and the map need to know about the route so far. */
export interface RouteView {
  selectedEdgeIds: readonly string[];
  selectedEdges: readonly GraphEdge[];
  currentStopId: string;
  routeStopIds: readonly string[];
  /** Line the player is riding now, or null before the first ride. */
  lastRouteId: string | null;
  cost: number;
  transfers: number;
  moveOptions: readonly MoveOption[];
  atDestination: boolean;
  maxTransfers: number | undefined;
  transfersBroken: boolean;
  closedStopIds: ReadonlySet<string>;
}

export function selectRoute(world: World, challenge: Challenge, moves: Attempt["moves"]): RouteView {
  const selectedEdgeIds = moves.flat();
  const selectedEdges = selectedEdgeIds.flatMap((id) => {
    const edge = world.edgeById.get(id);
    return edge ? [edge] : [];
  });
  const currentStopId = selectedEdges.at(-1)?.to ?? challenge.startStopId;
  const routeStopIds = [challenge.startStopId, ...selectedEdges.map((e) => e.to)];
  const closedStopIds = new Set(challenge.constraints.forbiddenStopIds ?? []);
  let lastRouteId: string | null = null;
  for (const e of selectedEdges) if (e.kind === "route") lastRouteId = e.routeId;
  const transfers = countTransfers(selectedEdges);
  const maxTransfers = challenge.constraints.maxTransfers;
  // Choices at the current stop; runs without a real choice are ridden through in one move.
  const moveOptions = listMoveOptions(world.graph, currentStopId, {
    visitedStopIds: new Set(routeStopIds),
    haltStopIds: new Set([challenge.destinationStopId, ...(challenge.constraints.requiredStopIds ?? [])]),
    closedStopIds,
  });
  return {
    selectedEdgeIds,
    selectedEdges,
    currentStopId,
    routeStopIds,
    lastRouteId,
    cost: selectedEdges.reduce((sum, e) => sum + e.cost.value, 0),
    transfers,
    moveOptions,
    atDestination: currentStopId === challenge.destinationStopId,
    maxTransfers,
    transfersBroken: maxTransfers !== undefined && transfers > maxTransfers,
    closedStopIds,
  };
}

export function selectTask(screen: Screen): Task | null {
  return screen.name === "home" ? null : screen.task;
}

export function selectAttempt(screen: Screen): Attempt | null {
  return screen.name === "planning" || screen.name === "results" ? screen.attempt : null;
}

/** Edges the map draws as the player's route: all of them, or the replay prefix. */
export function selectDisplayedEdgeIds(screen: Screen): readonly string[] {
  const attempt = selectAttempt(screen);
  if (!attempt) return [];
  const all = attempt.moves.flat();
  return screen.name === "results" && screen.replayStep !== null ? all.slice(0, screen.replayStep) : all;
}

export function selectModeLabel(task: Task): string {
  switch (task.kind) {
    case "intro":
      return "Tanıtım";
    case "campaign":
      return "Seferberlik";
    case "daily":
      return MODE_LABELS.daily;
    case "generated":
      return MODE_LABELS[task.mode];
    case "story":
      return MODE_LABELS.story;
  }
}

export function selectTaskLabel(world: World, task: Task): string {
  switch (task.kind) {
    case "intro":
    case "story":
      return "";
    case "campaign":
      return world.levelById.get(task.levelId)?.title ?? "";
    case "daily":
      return task.dateKey;
    case "generated":
      return `Görev ${task.seedIndex + 1}`;
  }
}

/** The level after this campaign level, if there is one. */
export function selectNextLevel(world: World, task: Task) {
  if (task.kind !== "campaign") return undefined;
  const idx = world.levels.findIndex((l) => l.id === task.levelId);
  return idx >= 0 ? world.levels[idx + 1] : undefined;
}

export function isDailyTask(task: Task): task is Extract<Task, { kind: "daily" }> {
  return task.kind === "daily";
}

export function selectCanUseKeys(state: GameState): boolean {
  return state.screen.name === "planning" && state.overlay === "none";
}

export function moveAnnouncement(world: World, option: MoveOption): string {
  return `${stopName(world, option.edges.at(-1)!.to)} durağına geçildi.`;
}
