import type { TransitSnapshot } from "../domain.js";
import izmirBundleRaw from "./izmirBundle.json";

/** The bundled, versioned İzmir dataset the game ships with. */
export const IZMIR_SNAPSHOT = (izmirBundleRaw as { snapshot: TransitSnapshot }).snapshot;
