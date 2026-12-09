import { Check, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "~/shared/components/button";
import { siteConfig } from "~/shared/config/site";
import { shareLink } from "~/shared/lib/clipboard";
import { cssUtils } from "~/shared/lib/css-utils";
import styles from "./share-link.module.css";

type Props = {
  /** Canonical path starting with `/` (e.g. `/practice/task-10-pub-01`). */
  path: string;
  /** Title passed to the native share sheet. */
  title: string;
  /** Visible button label (defaults to «Поделиться»). */
  label?: string;
  className?: string;
};

type ShareState = "idle" | "copied" | "failed";

export const ShareLink: React.FC<Props> = (props) => {
  const [status, setStatus] = useState<ShareState>("idle");
  const idleLabel = props.label ?? "Поделиться";

  useEffect(
    function resetShareStatusFx() {
      if (status === "idle") return;
      const timer = setTimeout(() => setStatus("idle"), 2400);
      return () => clearTimeout(timer);
    },
    [status],
  );

  const handleShare = async () => {
    const url = new URL(props.path, siteConfig.origin).toString();
    const outcome = await shareLink({ title: props.title, url });
    if (outcome === "copied") setStatus("copied");
    else if (outcome === "failed") setStatus("failed");
  };

  let visibleLabel = idleLabel;
  if (status === "copied") visibleLabel = "Ссылка скопирована";
  else if (status === "failed") visibleLabel = "Не удалось скопировать";

  return (
    <span className={cssUtils.cx(styles.root, props.className)} data-share-link>
      <Button
        hierarchy="quiet"
        className={styles.button}
        iconStart={
          status === "copied" ? (
            <Check size={15} aria-hidden="true" />
          ) : (
            <Share2 size={15} aria-hidden="true" />
          )
        }
        onClick={() => {
          void handleShare();
        }}
        aria-label={`${idleLabel}: ${props.title}`}
      >
        {visibleLabel}
      </Button>
      <span className={styles.live} aria-live="polite">
        {status === "copied" ? "Ссылка скопирована в буфер обмена" : ""}
      </span>
    </span>
  );
};
