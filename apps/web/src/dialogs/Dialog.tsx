import { useRef, type ReactNode } from "react";
import { useModalFocus } from "../hooks/useModalFocus.js";

interface Props {
  label: string;
  onClose: () => void;
  panelClassName?: string;
  children: ReactNode;
}

/** Modal shell: backdrop, dialog semantics, focus trap, Escape and focus return. */
export function Dialog({ label, onClose, panelClassName = "modal-panel", children }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  useModalFocus(ref, onClose);
  return (
    <div ref={ref} className="modal-backdrop" role="dialog" aria-modal="true" aria-label={label}>
      <div className={panelClassName}>{children}</div>
    </div>
  );
}
