/**
 * Copies text; resolves false instead of rejecting when the clipboard is
 * missing (insecure context) or denied, so callers never leak a rejection.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
