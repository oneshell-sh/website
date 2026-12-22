export async function copyText(text: string): Promise<boolean> {
  if (!text) return false;
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea selection copy.
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    const legacy = document as unknown as { execCommand?: (name: string) => boolean };
    ok = typeof legacy.execCommand === 'function' ? legacy.execCommand('copy') : false;
  } catch {
    ok = false;
  } finally {
    textarea.remove();
  }
  return ok;
}
