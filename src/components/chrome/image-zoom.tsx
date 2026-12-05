"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { focusRing } from "@/components/chrome/focus";
import { useRetryingImage } from "@/components/chrome/use-retrying-image";

let scrollLocks = 0;
function lockScroll() {
  scrollLocks += 1;
  document.documentElement.style.overflow = "hidden";
}
function unlockScroll() {
  scrollLocks = Math.max(0, scrollLocks - 1);
  if (scrollLocks === 0) document.documentElement.style.overflow = "";
}

type ImageZoomProps = {
  src: string;
  alt: string;
  /** Light team marks are stored as dark artwork; show them on a light card. */
  light?: boolean;
  /** Author / licence line shown under the enlarged image. */
  credit?: { text: string; pageUrl: string } | null;
  className?: string;
  children: ReactNode;
};

/**
 * Click-to-enlarge with a centred lightbox. It closes on Escape, on a click anywhere outside the
 * picture (or on the picture itself), or with the close button, and locks page scroll while open.
 */
export function ImageZoom({ src, alt, light = false, credit = null, className = "", children }: ImageZoomProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [visible, setVisible] = useState(false);
  // The dialog lives in <body> (portal), so a zoomable image may sit inside a paragraph or list
  // without nesting a <dialog> there. It is created on first open only.
  const [mounted, setMounted] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const { attempt, onError, reset, show } = useRetryingImage(src);
  const t = useTranslations("Common");
  const label = alt.trim() || t("photo");

  const lockedRef = useRef(false);
  const release = () => {
    if (!lockedRef.current) return;
    lockedRef.current = false;
    unlockScroll();
  };
  // Native listener: closing by Escape, backdrop click or close() always ends the lock,
  // and the page is never left locked if the component goes away while open.
  useEffect(() => {
    if (!mounted) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => {
      setVisible(false);
      release();
    };
    dialog.addEventListener("close", onClose);
    return () => {
      dialog.removeEventListener("close", onClose);
      release();
    };
  }, [mounted]);

  useEffect(() => {
    if (mounted && visible && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  }, [mounted, visible]);

  const open = () => {
    reset();
    setLoaded(false);
    setVisible(true);
    if (!lockedRef.current) {
      lockedRef.current = true;
      lockScroll();
    }
    setMounted(true);
    if (dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  };
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        className={`cursor-zoom-in border-0 bg-transparent p-0 text-inherit ${className} ${focusRing}`}
        aria-label={t("viewOriginal", { label })}
        onClick={open}
      >
        {children}
      </button>
      {mounted
        ? createPortal(
      <dialog
        ref={dialogRef}
        className="lightbox m-auto max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 text-fg-1"
        aria-label={t("original", { label })}
        onClick={(event) => {
          // A click on the dialog box itself (not its content) is a click on the backdrop area.
          if (event.target === event.currentTarget) close();
        }}
      >
        <button
          type="button"
          onClick={close}
          aria-label={t("close")}
          className={`fixed end-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full border border-line-strong bg-ink-2/90 text-fg-1 transition-colors duration-150 hover:bg-ink-4 ${focusRing}`}
        >
          <X size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
        {visible ? (
          <figure className="m-0 flex flex-col items-center gap-3" onClick={close}>
            <div
              className={`relative grid min-h-24 min-w-24 place-items-center overflow-hidden rounded-2xl ${
                light ? "bg-fg-1 p-8" : "bg-ink-2"
              } shadow-[0_32px_80px_rgb(0_0_0/0.6)]`}
            >
              {!loaded && show ? (
                <span aria-hidden="true" className="absolute inset-0 animate-pulse bg-ink-3" />
              ) : null}
              {show ? (
                // The stored file, without the thumbnail crop or the light-logo invert.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={attempt}
                  src={src}
                  alt={alt}
                  onLoad={() => setLoaded(true)}
                  onError={onError}
                  className={`relative block max-h-[80vh] max-w-[min(92vw,64rem)] object-contain transition-opacity duration-300 ${
                    loaded ? "opacity-100" : "opacity-0"
                  }`}
                />
              ) : (
                <span className="p-8 text-sm text-fg-2">{t("imageUnavailable")}</span>
              )}
            </div>
            <figcaption className="flex max-w-[min(92vw,64rem)] flex-col items-center gap-1 text-center">
              <span lang="en" className="text-sm text-fg-1">{label}</span>
              {credit ? (
                <a
                  href={credit.pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  lang="en"
                  dir="ltr"
                  onClick={(event) => event.stopPropagation()}
                  className="text-[11px] text-fg-3 underline decoration-line-strong underline-offset-2 hover:text-fg-1"
                >
                  {credit.text}
                </a>
              ) : null}
              <span className="text-[11px] text-fg-3">{t("lightboxHint")}</span>
            </figcaption>
          </figure>
        ) : null}
      </dialog>,
            document.body,
          )
        : null}
    </>
  );
}
