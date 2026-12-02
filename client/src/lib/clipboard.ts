/**
 * Copies text to the clipboard. Resolves false instead of throwing when the browser refuses
 * (insecure origin, no permission, or too long after the click in some browsers).
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
