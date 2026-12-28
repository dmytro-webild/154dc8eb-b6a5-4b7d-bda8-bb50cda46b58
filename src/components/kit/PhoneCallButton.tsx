"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Copy } from "lucide-react";

type PhoneCallButtonProps = {
  text: string;
  href: string;
  displayPhone: string;
  variant?: "primary" | "secondary" | "small";
  className?: string;
};

const isMobileDevice = () => {
  if (typeof window === "undefined") return false;
  return (
    !window.matchMedia("(min-width: 55rem)").matches ||
    window.matchMedia("(pointer: coarse)").matches
  );
};

export default function PhoneCallButton({
  text,
  href,
  displayPhone,
  variant = "secondary",
  className,
}: PhoneCallButtonProps) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!revealed) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setRevealed(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [revealed]);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (isMobileDevice()) return;
    event.preventDefault();
    setRevealed((prev) => !prev);
  };

  const handleCopy = async () => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(displayPhone);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      const textarea = document.createElement("textarea");
      textarea.value = displayPhone;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      document.body.removeChild(textarea);
    }

    if (ok) {
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const base = variant === "small" ? "btn-primary btn-small" : variant === "secondary" ? "btn-secondary" : "btn-primary";

  return (
    <div className="flex w-full flex-wrap items-center gap-3 lg:w-auto lg:flex-nowrap">
      <a href={href} onClick={handleClick} className={`${base} ${className ?? ""}`}>
        <p className="btn-label">{text}</p>
      </a>
      <AnimatePresence initial={false}>
        {revealed && (
          <motion.div
            role="region"
            aria-label="Broj telefona"
            initial={reduce ? false : { opacity: 0, x: -8, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, x: -8, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex h-[3.125rem] items-center gap-3 rounded-full bg-[color-mix(in_srgb,var(--glass-ink)_10%,transparent)] px-4 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--glass-ink)_18%,transparent)] backdrop-blur-[14px]"
          >
            <span className="select-all whitespace-nowrap text-[length:var(--text-body)] tabular-nums text-foreground">
              {displayPhone}
            </span>
            <span aria-hidden="true" className="h-4 w-px bg-[color-mix(in_srgb,var(--glass-ink)_22%,transparent)]" />
            <button
              type="button"
              onClick={handleCopy}
              aria-live="polite"
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-[length:var(--text-small)] text-foreground/85 transition-colors duration-300 hover:text-foreground focus-visible:text-foreground focus-visible:outline-none"
            >
              {copied ? (
                <>
                  <Check aria-hidden="true" className="size-3.5 text-accent" />
                  <span>Kopirano</span>
                </>
              ) : (
                <>
                  <Copy aria-hidden="true" className="size-3.5" />
                  <span>Kopiraj broj</span>
                </>
              )}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
