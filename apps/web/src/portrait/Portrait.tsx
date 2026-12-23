import { createElement, type ReactElement } from "react";
import type { Appearance } from "../domain";
import { buildPortrait, type Expression } from "./buildPortrait";
import type { SvgNode } from "./svg";

interface Props {
  appearance: Appearance;
  expression?: Expression;
  /** Rendered width in px; the height follows the 120 × 136 bust. */
  size?: number;
  /**
   * Text alternative. Omit it when the person's name is already written next to the portrait:
   * the picture is then decorative and screen readers skip it.
   */
  label?: string;
}

function toElement(node: SvgNode, key?: number): ReactElement {
  return createElement(node.tag, key === undefined ? node.attrs : { ...node.attrs, key }, node.children?.map((c, i) => toElement(c, i)));
}

/** A travel-pass portrait drawn from local SVG parts only (STORY-02, D-027). */
export function Portrait({ appearance, expression = "positive", size = 96, label }: Props) {
  const root = buildPortrait(appearance, expression);
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };
  return createElement(
    "svg",
    { ...root.attrs, ...a11y, width: size, height: Math.round((size * 136) / 120), focusable: "false", className: "portrait", xmlns: "http://www.w3.org/2000/svg" },
    root.children?.map((c, i) => toElement(c, i)),
  );
}
