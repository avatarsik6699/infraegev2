export async function copyText(text: string): Promise<boolean> {
  if (!navigator.clipboard) return false;

  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export type ShareLinkResult = "shared" | "copied" | "cancelled" | "failed";

/**
 * Change 254: shares a canonical URL via the Web Share API when supported on
 * the device, falling back to copying the URL to the clipboard.
 */
export async function shareLink(options: {
  title: string;
  url: string;
}): Promise<ShareLinkResult> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title: options.title, url: options.url });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled";
      }
    }
  }
  return (await copyText(options.url)) ? "copied" : "failed";
}
