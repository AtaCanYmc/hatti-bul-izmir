# UX and Visual Design

## 1. Visual direction

The identity and its rules are specified in [BRAND_IDENTITY.md](BRAND_IDENTITY.md), [VISUAL_DESIGN_SYSTEM.md](VISUAL_DESIGN_SYSTEM.md) and [UI_DESIGN_GUIDELINES.md](UI_DESIGN_GUIDELINES.md).

Recommended direction: **real İzmir geography with a clean schematic transit overlay**.

The base map preserves the coastline, districts and geographic shape that make İzmir recognizable. Transit lines are simplified and emphasized so the player can read the network as a puzzle. The design should not attempt to reproduce a full navigation product UI.

## 2. Visual hierarchy

1. Start and destination.
2. Active player route.
3. Available transport connections and transfer points.
4. Current challenge constraints.
5. Secondary geographic labels and context.

The player's route should be visually distinct from the underlying network. The map must remain understandable when several transport modes overlap.

## 3. Color and mode differentiation

Use a consistent palette for transport modes, but never rely on color alone. Add line labels, mode icons, patterns or text in the legend. Check contrast and color-vision accessibility.

Do not hard-code colors in domain packages. Keep map presentation tokens in the UI layer.

## 4. Main screens

### 4.1 Home / mode selection

- Primary action: Continue / Play.
- Daily Challenge card.
- Free Journey card.
- Scenario Missions entry, if scenarios exist.
- Small data-status/about link.

Avoid a complicated account/profile screen in MVP.

### 4.2 Challenge briefing

Show:

- start stop and destination;
- clear objective;
- hard and optional constraints;
- selected transport modes;
- start button.

Do not reveal the optimal solution before the player asks for a hint or completes the task.

### 4.3 Gameplay

Desktop layout proposal:

- Main map canvas occupies the majority of the screen.
- Left or right side panel shows task and constraints.
- Compact toolbar controls map layers and reset/undo.
- Bottom or side route strip shows chosen stop sequence.
- Result/submit action remains visible.

The panel should collapse at smaller widths. Map interactions must have an accessible non-map alternative where practical.

### 4.4 Results

Show:

- Completed / failed status.
- Player route on map.
- Mode and line sequence.
- Transfer count.
- Cost/time estimate with confidence label.
- Score breakdown.
- One clear next action: retry, compare or next challenge.

### 4.5 Data / about details

Provide a compact page explaining source providers, source date, dataset version, limitations and non-affiliation disclaimer.

## 5. Interaction rules

- Clicking a stop opens a compact stop panel or selects it as the next route step when valid.
- Valid next stops should be visually indicated; invalid choices should not look identical to valid ones.
- Undo should be obvious and reversible.
- Reset should ask for confirmation only if a meaningful route has already been built.
- Hover can preview a line/stop, but all essential information must be available on click/tap.
- Do not make the only way to inspect a route depend on hover.

## 6. Tutorial

A short guided first task should teach:

1. What the start and destination markers mean.
2. How to select the next connected stop.
3. How transfers are counted.
4. How to submit and understand the score.

The tutorial should be skippable and should not block repeat play.

## 7. Accessibility

- Keyboard focus visible.
- Controls have text labels or accessible names.
- Text contrast meets a reasonable accessibility target.
- Color is supplemented with labels/icons.
- Motion can be reduced.
- Map labels do not rely on tiny text.
- Important route information is also represented in a textual route list.

## 8. Responsive strategy

The initial target is desktop, but the layout should not break on tablet/mobile browsers. Do not claim a polished mobile-game experience until touch target sizes, gestures, route selection and map performance have been tested on actual devices.

## 9. UX copy principles

- Say “estimated” when values are estimated.
- Say “game cost” when a value is a balancing parameter.
- Avoid “live”, “real-time”, “official” or “fastest” unless the claim is supported.
- Explain why a route is invalid in human-readable language.
- Do not imply institutional affiliation.
