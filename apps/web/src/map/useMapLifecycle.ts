import maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import type { GraphEdge, TransportGraph } from "../domain.js";
import { IZMIR_DISTRICTS_GEOJSON } from "../data/izmirCoastline.js";
import { networkFeatures, rideEnd } from "./geojson.js";
import { addGameLayers, BASE_STYLE, INITIAL_VIEW, MAP_LOCALE, SOURCES } from "./style.js";

interface Interaction {
  nextRides: readonly (readonly GraphEdge[])[];
  onSelectEdge: (edgeId: string) => void;
  onHoverStop: (stopId: string | null) => void;
}

const NON_BUS_MODES = new Set(["metro", "rail", "tram", "ferry"] as const);

/**
 * Owns the MapLibre instance: creation, WebGL failure, layers, pointer
 * handlers, district labels and teardown. `map` is null until the style has
 * loaded, so data effects never write to a map that cannot take it.
 */
export function useMapLifecycle(graph: TransportGraph, interaction: Interaction) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [map, setMap] = useState<maplibregl.Map | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const latest = useRef(interaction);
  useEffect(() => {
    latest.current = interaction;
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let instance: maplibregl.Map;
    try {
      instance = new maplibregl.Map({
        container,
        style: BASE_STYLE,
        ...INITIAL_VIEW,
        attributionControl: false,
        locale: MAP_LOCALE,
      });
    } catch {
      // WebGL unavailable (blocked, lost or unsupported): the panel still
      // lists every next stop, so the game stays playable without the board.
      // The external system reports this synchronously, so state is set here.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUnavailable(true);
      return;
    }

    instance.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    const districtLabels: maplibregl.Marker[] = [];

    instance.on("load", () => {
      addGameLayers(instance);
      // Rail, tram, metro and ferry are drawn on the first frame, before any task.
      (instance.getSource(SOURCES.network) as maplibregl.GeoJSONSource | undefined)?.setData(
        networkFeatures(graph, NON_BUS_MODES, new Set()),
      );

      const stopIdAt = (e: maplibregl.MapLayerMouseEvent) => e.features?.[0]?.properties?.id as string | undefined;
      instance.on("click", "stops-circle", (e) => {
        const stopId = stopIdAt(e);
        const ride = stopId ? latest.current.nextRides.find((r) => rideEnd(r) === stopId) : undefined;
        if (ride) latest.current.onSelectEdge(ride[0]!.id);
      });
      instance.on("mouseenter", "stops-circle", (e) => {
        const stopId = stopIdAt(e);
        if (!stopId) return;
        latest.current.onHoverStop(stopId);
        const isNext = latest.current.nextRides.some((r) => rideEnd(r) === stopId);
        instance.getCanvas().style.cursor = isNext ? "pointer" : "";
      });
      instance.on("mouseleave", "stops-circle", () => {
        latest.current.onHoverStop(null);
        instance.getCanvas().style.cursor = "";
      });

      // Subtle district names as DOM labels (no external glyph server required).
      for (const feat of IZMIR_DISTRICTS_GEOJSON.features) {
        const el = document.createElement("div");
        el.className = "map-district-label";
        decorative(el);
        el.textContent = feat.properties.name;
        districtLabels.push(
          new maplibregl.Marker({ element: el, anchor: "center" })
            .setLngLat(feat.geometry.coordinates as [number, number])
            .addTo(instance),
        );
      }
      setMap(instance);
    });

    return () => {
      setMap(null);
      for (const m of districtLabels) m.remove();
      instance.remove();
    };
  }, [graph]);

  return { containerRef, map, unavailable };
}

/**
 * Map labels duplicate the panel's stop list. Without an explicit role,
 * MapLibre marks every marker as a "Map marker" button, so hide them from
 * assistive technology and keep the accessible stop list in the panel.
 */
export function decorative(el: HTMLElement): void {
  el.setAttribute("role", "presentation");
  el.setAttribute("aria-hidden", "true");
}
