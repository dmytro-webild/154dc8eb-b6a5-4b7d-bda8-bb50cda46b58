"use client";

import {
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Phone, X } from "lucide-react";
import CardShine, { HaloRings } from "@/components/kit/CardShine";
import { useKitMotion } from "@/components/kit/kitMotion";
import useMenuDialog from "@/components/kit/useMenuDialog";
import {
  CALL_CONFIRM_HREF,
  CALL_CONFIRM_IS_CONFIGURED,
  CALL_CONFIRM_NUMBER,
  CallConfirmContext,
} from "@/components/kit/callConfirmContext";

type CallConfirmModalProps = {
  open: boolean;
  onClose: () => void;
  onConfirmClick: (e: MouseEvent<HTMLAnchorElement>) => void;
};

function CallConfirmModal({ open, onClose, onConfirmClick }: CallConfirmModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  const reduce = useReducedMotion();
  const kit = useKitMotion();

  useMenuDialog(open, panelRef, onClose);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="call-confirm-overlay"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: "none" }}
          transition={{ duration: reduce ? 0.01 : kit.fast, ease: kit.ease }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
          role="presentation"
        >
          <motion.div
            aria-hidden="true"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0.01 : kit.fast, ease: kit.ease }}
            onClick={onClose}
            className="absolute inset-0 bg-[color-mix(in_srgb,var(--deep)_78%,transparent)] backdrop-blur-md"
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            initial={reduce ? false : { opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: reduce ? 0.01 : kit.base, ease: kit.ease }}
            className="kit-card relative z-[1] w-full max-w-[28rem] overflow-hidden border-[color-mix(in_srgb,var(--foreground)_12%,transparent)] p-6 shadow-[0_24px_80px_-20px_color-mix(in_srgb,var(--deep)_92%,transparent)] sm:p-8"
          >
            <CardShine />

            <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-64 opacity-40">
              <HaloRings
                breathe={false}
                rings={[
                  { inset: "0", className: "text-border" },
                  { inset: "18%", className: "text-border opacity-60" },
                ]}
                className="absolute inset-0"
              />
            </div>

            <div className="relative z-[2] flex flex-col gap-6">
              <div className="flex items-start justify-between gap-4">
                <div className="relative grid size-14 shrink-0 place-items-center">
                  <HaloRings
                    breathe={false}
                    rings={[
                      { inset: "0" },
                      { inset: "-0.4375rem", className: "text-border opacity-55" },
                    ]}
                    className="absolute inset-0"
                  />
                  <Phone aria-hidden="true" className="size-5 text-accent" />
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Zatvori"
                  className="grid size-10 shrink-0 place-items-center rounded-full border border-[color-mix(in_srgb,var(--foreground)_12%,transparent)] bg-[color-mix(in_srgb,var(--glass-ink)_6%,transparent)] text-foreground/75 transition-colors duration-300 hover:bg-[color-mix(in_srgb,var(--glass-ink)_12%,transparent)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>

              <div className="flex flex-col gap-3">
                <h2
                  id={titleId}
                  className="text-balance text-[length:var(--text-h2)] leading-[1.05] text-foreground"
                >
                  Pozvati salon Mirta?
                </h2>
                <p
                  id={descId}
                  className="text-balance text-[length:var(--text-body)] leading-[1.45] text-muted-foreground"
                >
                  Pozovite nas i zakažite termin za masažu.
                </p>
              </div>

              <div className="flex items-center justify-center rounded-[var(--radius-button)] border border-border bg-background/70 px-5 py-4 text-center">
                <p className="font-sans text-[length:var(--text-body-lg)] font-medium leading-snug tracking-[-0.01em] tabular-nums text-foreground">
                  {CALL_CONFIRM_NUMBER}
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-secondary w-full flex-1 px-4"
                >
                  <span className="btn-label">Otkaži</span>
                </button>
                {CALL_CONFIRM_IS_CONFIGURED ? (
                  <a
                    href={CALL_CONFIRM_HREF}
                    onClick={onConfirmClick}
                    className="btn-primary w-full flex-1 px-4"
                  >
                    <Phone aria-hidden="true" className="size-4 shrink-0" />
                    <span className="btn-label">Pozovi salon</span>
                  </a>
                ) : (
                  <a
                    href="/#contact"
                    onClick={onClose}
                    className="btn-primary w-full flex-1 px-4"
                  >
                    <span className="btn-label">Pošaljite upit</span>
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function CallConfirmProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const confirmedRef = useRef(false);

  const openCallConfirm = useCallback(() => {
    confirmedRef.current = false;
    setOpen(true);
  }, []);

  const closeCallConfirm = useCallback(() => {
    setOpen(false);
  }, []);

  const handleConfirmClick = useCallback((e: MouseEvent<HTMLAnchorElement>) => {
    if (confirmedRef.current) {
      e.preventDefault();
      return;
    }
    confirmedRef.current = true;
    setOpen(false);
  }, []);

  const value = useMemo(() => ({ openCallConfirm }), [openCallConfirm]);

  return (
    <CallConfirmContext.Provider value={value}>
      {children}
      <CallConfirmModal
        open={open}
        onClose={closeCallConfirm}
        onConfirmClick={handleConfirmClick}
      />
    </CallConfirmContext.Provider>
  );
}
