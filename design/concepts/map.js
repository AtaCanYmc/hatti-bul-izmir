// Concept-only renderer: draws the real İzmir network (exported from the game's dataset) as SVG.
// Each concept passes its own palette and treatment; nothing here ships in the game.
(function () {
  const N = window.NET;
  const S = N.stops;
  const LAT0 = 38.43;
  const K = Math.cos((LAT0 * Math.PI) / 180);
  const proj = (lat, lon) => [lon * K, -lat];

  function bbox(ids, pad) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const id of ids) {
      const s = S[id];
      if (!s) continue;
      const [x, y] = proj(s[2], s[3]);
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
  }

  /** Fit a lon/lat box into w×h px, keeping aspect; returns a projector to px. */
  function fitter(box, w, h, inset) {
    const [x0, y0, x1, y1] = box;
    const iw = w - inset.l - inset.r, ih = h - inset.t - inset.b;
    const sc = Math.min(iw / (x1 - x0), ih / (y1 - y0));
    const ox = inset.l + (iw - (x1 - x0) * sc) / 2 - x0 * sc;
    const oy = inset.t + (ih - (y1 - y0) * sc) / 2 - y0 * sc;
    return (lat, lon) => { const [x, y] = proj(lat, lon); return [x * sc + ox, y * sc + oy]; };
  }

  const P = (id, f) => f(S[id][2], S[id][3]);
  const ptsOf = (ids, f) => ids.map((id) => P(id, f).map((v) => v.toFixed(1)).join(",")).join(" ");

  function landPaths(f) {
    const out = [];
    for (const feat of N.land.features) {
      const g = feat.geometry;
      const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
      for (const poly of polys) {
        out.push(poly.map((ring) => "M" + ring.map(([lon, lat]) => f(lat, lon).map((v) => v.toFixed(1)).join(",")).join("L") + "Z").join(""));
      }
    }
    return out;
  }

  /**
   * opts: { w, h, focus: [stopIds] | null, pad, inset, pal: {sea, land, shore, district, stop, stopRing, label},
   *   modes: {metro:{c,w}, ...}, casing: {c, extra} | null, ferryDash, route: [ids], routeColor, routeW,
   *   options: [{to, n}], start, dest, labels: [{id, text, cls, dx, dy, anchor}], districtStyle, grid }
   */
  function render(o) {
    const box = o.view
      ? [o.view[1] * K, -o.view[2], o.view[3] * K, -o.view[0]]
      : o.focus ? bbox(o.focus, o.pad ?? 0.01) : bbox(Object.keys(S), o.pad ?? 0.004);
    const f = fitter(box, o.w, o.h, o.inset || { l: 0, r: 0, t: 0, b: 0 });
    window.CONCEPT.at = (id) => P(id, f);
    const parts = [];
    parts.push(`<rect width="${o.w}" height="${o.h}" fill="${o.pal.sea}"/>`);
    if (o.seaTexture) parts.push(o.seaTexture(o.w, o.h));
    for (const d of landPaths(f)) {
      if (o.pal.shore) parts.push(`<path d="${d}" fill="none" stroke="${o.pal.shore}" stroke-width="${o.pal.shoreW || 10}" stroke-linejoin="round"/>`);
      parts.push(`<path d="${d}" fill="${o.pal.land}" stroke="${o.pal.coast || "none"}" stroke-width="${o.pal.coastW || 1}"/>`);
    }
    if (o.landTexture) parts.push(o.landTexture(o.w, o.h));
    if (o.districtStyle) {
      for (const feat of N.districts.features) {
        const [lon, lat] = feat.geometry.coordinates;
        const [x, y] = f(lat, lon);
        if (x < 0 || y < 0 || x > o.w || y > o.h) continue;
        parts.push(`<text x="${x}" y="${y}" class="${o.districtStyle}">${o.districtCase ? o.districtCase(feat.properties.name) : feat.properties.name}</text>`);
      }
    }
    if (o.waterLabel) {
      const [x, y] = f(o.waterLabel.lat, o.waterLabel.lon);
      parts.push(`<text x="${x}" y="${y}" class="${o.waterLabel.cls}">${o.waterLabel.text}</text>`);
    }
    const order = ["bus", "ferry", "rail", "tram", "metro"];
    const segsBy = {};
    for (const [a, b, m] of N.segs) (segsBy[m] ||= []).push([a, b]);
    const dim = o.dimExcept;
    for (const m of order) {
      const st = o.modes[m];
      if (!st || !segsBy[m]) continue;
      const d = segsBy[m].map(([a, b]) => { const [x1, y1] = P(a, f); const [x2, y2] = P(b, f); return `M${x1.toFixed(1)},${y1.toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)}`; }).join("");
      if (o.casing && m !== "ferry") parts.push(`<path d="${d}" stroke="${o.casing.c}" stroke-width="${st.w + o.casing.extra}" fill="none" stroke-linecap="round" opacity="${dim && !dim.includes(m) ? 0.35 : 1}"/>`);
      parts.push(`<path d="${d}" stroke="${st.c}" stroke-width="${st.w}" fill="none" stroke-linecap="round" ${m === "ferry" && o.ferryDash ? `stroke-dasharray="${o.ferryDash}"` : ""} opacity="${dim && !dim.includes(m) ? (o.dimOpacity ?? 0.3) : 1}"/>`);
    }
    if (o.stopDots) {
      for (const [id, s] of Object.entries(S)) {
        if (s[1] === "bus" && !o.busDots) continue;
        const [x, y] = P(id, f);
        if (x < -5 || y < -5 || x > o.w + 5 || y > o.h + 5) continue;
        parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${o.stopDots.r}" fill="${o.stopDots.fill}" stroke="${o.stopDots.stroke}" stroke-width="${o.stopDots.sw}"/>`);
      }
    }
    if (o.route && o.route.length > 1) {
      if (o.routeCasing) parts.push(`<polyline points="${ptsOf(o.route, f)}" fill="none" stroke="${o.routeCasing}" stroke-width="${o.routeW + 6}" stroke-linecap="round" stroke-linejoin="round"/>`);
      parts.push(`<polyline points="${ptsOf(o.route, f)}" fill="none" stroke="${o.routeColor}" stroke-width="${o.routeW}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
    if (o.ghost && o.ghost.length > 1) {
      parts.push(`<polyline points="${ptsOf(o.ghost, f)}" fill="none" stroke="${o.ghostColor}" stroke-width="${o.ghostW || 3}" stroke-dasharray="${o.ghostDash || "2 6"}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
    for (const mk of o.markers || []) {
      const [x, y] = P(mk.id, f);
      parts.push(mk.svg(x, y));
    }
    for (const lb of o.labels || []) {
      const [x, y] = P(lb.id, f);
      parts.push(`<text x="${(x + (lb.dx || 0)).toFixed(1)}" y="${(y + (lb.dy || 0)).toFixed(1)}" text-anchor="${lb.anchor || "start"}" class="${lb.cls}">${lb.text}</text>`);
    }
    if (o.grid) parts.push(o.grid(o.w, o.h));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${o.w} ${o.h}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${o.aria || "İzmir toplu taşıma haritası"}">${o.defs || ""}${parts.join("")}</svg>`;
  }

  const T = N.task;
  const name = (id) => S[id][0];
  const fmtMin = (sec) => `${Math.max(1, Math.round(sec / 60))} dk`;
  const mid = T.midOpts.map((o) => {
    const last = o.edges[o.edges.length - 1];
    const to = last[1];
    const mode = o.edges[0][2] === "walk" ? S[to][1] : o.edges[0][2];
    return { to, name: name(to), mode, walk: o.edges[0][2] === "walk", line: o.edges[0][3], stops: o.edges.length, sec: o.edges.reduce((a, e) => a + e[4], 0) };
  });
  const best = T.best[0];
  window.CONCEPT = { render, name, fmtMin, task: T, mid, best, S, focusIds: [...new Set([...T.ride, ...best.stops, ...mid.map((m) => m.to)])] };
})();
