import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

const FOCUSABLE = 'button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal behaviour: move focus into the dialog, keep Tab inside it,
 * close on Escape and return focus to the element that opened it.
 */
export function useModalFocus(ref: RefObject<HTMLDivElement | null>, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Layout effect: the opener is read in the same commit that makes the
  // background inert, before the browser moves focus off the inert opener.
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const opener = document.activeElement as HTMLElement | null;
    root.querySelector<HTMLElement>(FOCUSABLE)?.focus();

    // Listen on the document, not the dialog: Escape and Tab must work even
    // when focus was lost to <body> (F04), and Tab pulls focus back inside.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const inside = root.contains(document.activeElement);
      if (!inside) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      // After the commit, once the background is no longer inert.
      // If the opener is gone (dialog opened from another dialog, or by Escape), use the view heading.
      queueMicrotask(() => {
        if (opener && opener !== document.body && opener.isConnected) opener.focus();
        else document.querySelector<HTMLElement>("[data-view-focus]")?.focus({ preventScroll: true });
      });
    };
  }, [ref]);
}
