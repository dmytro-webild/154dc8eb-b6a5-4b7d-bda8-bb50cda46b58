import { useRef, useState, type FormEvent } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ChevronDown, Clock, ExternalLink, Info, MapPin, Phone } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import CardShine, { CardReveal } from "@/components/kit/CardShine";
import { MotionMedia } from "@/components/kit/Media";
import { useSiteForm } from "@/components/kit/submitForm";
import { CALL_CONFIRM_HREF, useCallConfirm } from "@/components/kit/callConfirmContext";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

type FieldOption = {
  value: string;
  label: string;
};

type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "textarea" | "select" | "date" | "time";
  placeholder?: string;
  required?: boolean;
  options?: FieldOption[];
  min?: string;
  max?: string;
  step?: string;
};

type ContactRingFormProps = {
  title?: string;
  titleDim?: string;
  phone?: { display: string; href: string };
  address?: string;
  workingHours?: string;
  note?: string;
  mapEmbedUrl?: string;
  mapLinkUrl?: string;
  selectedService?: string;
  onServiceChange?: (value: string) => void;
  fields?: Field[];
  subject?: string;
  bookingStatus?: string;
  buttonText?: string;
  sentButtonText?: string;
  retryButtonText?: string;
  successText?: string;
  sendingText?: string;
  errorText?: string;
  requiredMessage?: string;
  sundayClosedMessage?: string;
  hoursErrorMessage?: string;
  imageSrc?: string;
  imageAlt?: string;
  ariaLabel?: string;
  className?: string;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const pad = (n: number) => String(n).padStart(2, "0");

const formatTimestamp = (date: Date) =>
  `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}. ${pad(date.getHours())}:${pad(date.getMinutes())}`;

const getTodayISO = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const isSundayDate = (value: string) => {
  const parts = value.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return false;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.getDay() === 0;
};

const inputBaseClass =
  "h-[3.125rem] w-full rounded-[var(--radius-button)] border border-border bg-background px-4 text-[length:var(--text-body)] text-foreground outline-none transition-colors duration-300 placeholder:text-muted-foreground focus:border-foreground/60 [color-scheme:dark]";

const ContactRingForm = ({
  title = "Zakažite termin",
  titleDim = "Potvrda pozivom ili porukom",
  phone,
  address,
  workingHours,
  note,
  mapEmbedUrl,
  mapLinkUrl,
  selectedService,
  onServiceChange,
  fields = [],
  subject,
  bookingStatus,
  buttonText = "Pošaljite upit",
  sentButtonText,
  retryButtonText,
  successText = "Hvala Vam na upitu! Kontaktiraćemo Vas radi potvrde termina.",
  sendingText = "Slanje upita...",
  errorText = "Slanje upita nije uspelo. Molimo Vas pokušajte ponovo.",
  requiredMessage = "Molimo Vas popunite ovo polje.",
  sundayClosedMessage = "Nedeljom ne radimo. Molimo izaberite dan od ponedeljka do subote.",
  hoursErrorMessage = "Molimo izaberite vreme u okviru radnog vremena (10:00–21:00).",
  imageSrc = "https://img.b2bpic.net/free-photo/exfoliating-massage-spa-tools_23-2149871230.jpg",
  imageAlt = "Pribor za masažu i opuštanje u salonu Mirta",
  ariaLabel,
  className,
}: ContactRingFormProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const submittedAtRef = useRef<HTMLInputElement>(null);
  const callConfirm = useCallConfirm();
  const [dateWarning, setDateWarning] = useState("");
  const todayISO = getTodayISO();

  const form = useSiteForm(() => {
    formRef.current?.reset();
    onServiceChange?.("");
    setDateWarning("");
  });
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const clipPath = useTransform(scrollYProgress, (v) => `circle(${24 + 58 * clamp01(v / 0.5)}% at 50% 50%)`);
  const scale = useTransform(scrollYProgress, (v) => 1.18 - 0.18 * clamp01(v / 0.5));
  const ringScale = useTransform(scrollYProgress, (v) => 0.5 + 0.9 * clamp01(v / 0.5));
  const ringOpacity = useTransform(scrollYProgress, (v) => 1 - clamp01((v - 0.3) / 0.2));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    const formEl = event.currentTarget;
    for (const field of fields) {
      const control = formEl.elements.namedItem(field.name);
      if (
        !(
          control instanceof HTMLInputElement ||
          control instanceof HTMLTextAreaElement ||
          control instanceof HTMLSelectElement
        )
      ) {
        continue;
      }

      if (field.required && !control.value.trim()) {
        event.preventDefault();
        control.setCustomValidity(requiredMessage);
        control.reportValidity();
        return;
      }

      if (field.type === "date" && control.value && isSundayDate(control.value)) {
        event.preventDefault();
        setDateWarning(sundayClosedMessage);
        control.setCustomValidity(sundayClosedMessage);
        control.reportValidity();
        return;
      }

      if (field.type === "time" && control.value) {
        if ((field.min && control.value < field.min) || (field.max && control.value > field.max)) {
          event.preventDefault();
          control.setCustomValidity(hoursErrorMessage);
          control.reportValidity();
          return;
        }
      }

      control.setCustomValidity("");
    }

    if (submittedAtRef.current) {
      submittedAtRef.current.value = formatTimestamp(new Date());
    }
    form.onSubmit(event);
  };

  const buttonLabel = form.sent
    ? (sentButtonText ?? buttonText)
    : form.sending
      ? sendingText
      : form.failed
        ? (retryButtonText ?? buttonText)
        : buttonText;

  return (
    <section aria-label={ariaLabel ?? title} className={cn("relative py-[var(--section-space)] text-foreground", className)}>
      <div className="mx-auto flex w-[var(--container)] flex-col gap-4 lg:gap-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
          <CardReveal className="kit-card relative flex flex-col overflow-hidden p-6 lg:p-8">
            <CardShine />
            <h2 className="max-w-[18ch] text-balance text-[length:var(--text-h1)]">
              <div>{title}</div>
              {titleDim && <div className="text-foreground/50">{titleDim}</div>}
            </h2>

            {(phone || address || workingHours) && (
              <div className="mt-5 flex flex-col gap-2.5 text-[length:var(--text-small)] text-muted-foreground">
                {phone && (
                  <div className="flex items-center gap-2.5">
                    <Phone aria-hidden="true" className="size-4 shrink-0 text-accent" />
                    {phone.href === CALL_CONFIRM_HREF && callConfirm ? (
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        onClick={() => callConfirm.openCallConfirm()}
                        className="btn-link pb-0 text-left text-[length:var(--text-small)] tabular-nums text-foreground/90 hover:text-foreground"
                      >
                        {phone.display}
                      </button>
                    ) : (
                      <a
                        href={phone.href}
                        className="btn-link pb-0 text-[length:var(--text-small)] tabular-nums text-foreground/90 hover:text-foreground"
                      >
                        {phone.display}
                      </a>
                    )}
                  </div>
                )}
                {address && (
                  <div className="flex items-center gap-2.5">
                    <MapPin aria-hidden="true" className="size-4 shrink-0 text-accent" />
                    <span>{address}</span>
                  </div>
                )}
                {workingHours && (
                  <div className="flex items-center gap-2.5">
                    <Clock aria-hidden="true" className="size-4 shrink-0 text-accent" />
                    <span>{workingHours}</span>
                  </div>
                )}
              </div>
            )}

            <form ref={formRef} onSubmit={handleSubmit} className="mt-[clamp(1.75rem,3vw,2.75rem)] flex flex-col gap-4">
              {form.honeypot}
              {subject && <input type="hidden" name="subject" value={subject} />}
              {bookingStatus && <input type="hidden" name="status_termina" value={bookingStatus} />}
              <input ref={submittedAtRef} type="hidden" name="datum_i_vreme_slanja" defaultValue="" />

              {fields.map((field) => {
                if (field.type === "textarea") {
                  return (
                    <label key={field.name} className="flex flex-col gap-2">
                      <p className="text-[length:var(--text-small)] text-foreground/75">{field.label}</p>
                      <textarea
                        name={field.name}
                        placeholder={field.placeholder}
                        required={field.required}
                        rows={4}
                        onInput={(e) => e.currentTarget.setCustomValidity("")}
                        onInvalid={(e) => {
                          if (field.required && !e.currentTarget.value.trim()) {
                            e.currentTarget.setCustomValidity(requiredMessage);
                          }
                        }}
                        className="resize-none rounded-[var(--radius-button)] border border-border bg-background px-4 py-3.5 text-[length:var(--text-body)] text-foreground outline-none transition-colors duration-300 placeholder:text-muted-foreground focus:border-foreground/60"
                      />
                    </label>
                  );
                }

                if (field.type === "select") {
                  const isControlledService = field.name === "vrsta_masaze" && onServiceChange !== undefined;
                  return (
                    <label key={field.name} className="flex flex-col gap-2">
                      <p className="text-[length:var(--text-small)] text-foreground/75">{field.label}</p>
                      <div className="relative">
                        <select
                          name={field.name}
                          required={field.required}
                          value={isControlledService ? (selectedService ?? "") : undefined}
                          defaultValue={isControlledService ? undefined : ""}
                          onChange={(e) => {
                            e.currentTarget.setCustomValidity("");
                            if (isControlledService) {
                              onServiceChange(e.currentTarget.value);
                            }
                          }}
                          onInvalid={(e) => {
                            if (field.required && !e.currentTarget.value.trim()) {
                              e.currentTarget.setCustomValidity(requiredMessage);
                            }
                          }}
                          className={cn(inputBaseClass, "appearance-none pr-10")}
                        >
                          <option value="" disabled className="bg-background text-muted-foreground">
                            {field.placeholder ?? "Izaberite opciju"}
                          </option>
                          {field.options?.map((option) => (
                            <option key={option.value} value={option.value} className="bg-background text-foreground">
                              {option.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          aria-hidden="true"
                          className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                        />
                      </div>
                    </label>
                  );
                }

                if (field.type === "date") {
                  return (
                    <label key={field.name} className="flex flex-col gap-2">
                      <p className="text-[length:var(--text-small)] text-foreground/75">{field.label}</p>
                      <input
                        name={field.name}
                        type="date"
                        min={field.min ?? todayISO}
                        max={field.max}
                        required={field.required}
                        onChange={(e) => {
                          if (e.currentTarget.value && isSundayDate(e.currentTarget.value)) {
                            setDateWarning(sundayClosedMessage);
                            e.currentTarget.setCustomValidity(sundayClosedMessage);
                          } else {
                            setDateWarning("");
                            e.currentTarget.setCustomValidity("");
                          }
                        }}
                        onInvalid={(e) => {
                          if (field.required && !e.currentTarget.value.trim()) {
                            e.currentTarget.setCustomValidity(requiredMessage);
                          } else if (e.currentTarget.value && isSundayDate(e.currentTarget.value)) {
                            e.currentTarget.setCustomValidity(sundayClosedMessage);
                          }
                        }}
                        className={inputBaseClass}
                      />
                      {dateWarning && (
                        <p className="text-[length:var(--text-label)] text-destructive">{dateWarning}</p>
                      )}
                    </label>
                  );
                }

                if (field.type === "time") {
                  return (
                    <label key={field.name} className="flex flex-col gap-2">
                      <p className="text-[length:var(--text-small)] text-foreground/75">{field.label}</p>
                      <input
                        name={field.name}
                        type="time"
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        required={field.required}
                        onChange={(e) => e.currentTarget.setCustomValidity("")}
                        onInvalid={(e) => {
                          if (field.required && !e.currentTarget.value.trim()) {
                            e.currentTarget.setCustomValidity(requiredMessage);
                          } else {
                            e.currentTarget.setCustomValidity(hoursErrorMessage);
                          }
                        }}
                        className={inputBaseClass}
                      />
                    </label>
                  );
                }

                return (
                  <label key={field.name} className="flex flex-col gap-2">
                    <p className="text-[length:var(--text-small)] text-foreground/75">{field.label}</p>
                    <input
                      name={field.name}
                      type={field.type ?? "text"}
                      placeholder={field.placeholder}
                      required={field.required}
                      onInput={(e) => e.currentTarget.setCustomValidity("")}
                      onInvalid={(e) => {
                        if (field.required && !e.currentTarget.value.trim()) {
                          e.currentTarget.setCustomValidity(requiredMessage);
                        }
                      }}
                      className={inputBaseClass}
                    />
                  </label>
                );
              })}

              {note && (
                <div className="flex items-start gap-2.5 rounded-[var(--radius-button)] border border-border bg-background/50 px-4 py-3 text-[length:var(--text-small)] leading-[1.45] text-muted-foreground">
                  <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
                  <p>{note}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={form.sent || form.sending}
                aria-live="polite"
                className="btn-primary mt-1 w-full sm:w-auto sm:self-start disabled:cursor-not-allowed disabled:opacity-75"
              >
                <p className="btn-label">{buttonLabel}</p>
                <div aria-hidden="true" className="btn-dot">
                  <svg viewBox="0 0 10 10">
                    <path d="M2 5h6M5.5 2.5 8 5 5.5 7.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </button>

              {form.sent && (
                <p
                  role="status"
                  aria-live="polite"
                  className="rounded-[var(--radius-button)] border border-accent/35 bg-accent/10 px-4 py-3 text-[length:var(--text-small)] leading-[1.45] text-foreground"
                >
                  {successText}
                </p>
              )}
              {form.failed && (
                <p
                  role="alert"
                  aria-live="assertive"
                  className="rounded-[var(--radius-button)] border border-destructive/40 bg-destructive/10 px-4 py-3 text-[length:var(--text-small)] leading-[1.45] text-foreground"
                >
                  {errorText}
                </p>
              )}
            </form>
          </CardReveal>

          <div ref={ref} className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-image)] lg:aspect-auto">
            <motion.div style={reduce ? undefined : { clipPath }} className="absolute inset-0 overflow-hidden rounded-[var(--radius-image)]">
              <MotionMedia
                src={imageSrc}
                alt={imageAlt}
                loading="lazy"
                decoding="async"
                style={reduce ? undefined : { scale }}
                className="absolute inset-0 size-full object-cover will-change-transform"
              />
            </motion.div>
            {!reduce && (
              <motion.div
                aria-hidden="true"
                style={{ scale: ringScale, opacity: ringOpacity }}
                className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[90%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-foreground/40 will-change-transform"
              />
            )}
          </div>
        </div>

        {mapEmbedUrl && (
          <CardReveal index={1} className="kit-card relative overflow-hidden p-4 lg:p-6">
            <CardShine />
            <div className="relative z-[2] flex flex-col gap-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-1">
                  <h3 className="text-[length:var(--text-h3)] text-foreground">
                    Lokacija salona
                  </h3>
                  <p className="text-[length:var(--text-small)] text-muted-foreground">
                    {address ?? "Primer ulice 1, Novi Sad"}
                    {workingHours ? ` · ${workingHours}` : ""}
                  </p>
                </div>
                {mapLinkUrl && (
                  <a
                    href={mapLinkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-link self-start pb-0.5 text-[length:var(--text-small)] text-foreground/90 hover:text-foreground sm:self-auto"
                  >
                    Otvorite na Google mapi
                    <ExternalLink aria-hidden="true" className="size-3.5" />
                  </a>
                )}
              </div>
              <div className="relative aspect-[16/9] max-h-[24rem] w-full overflow-hidden rounded-[calc(var(--radius-card)-0.375rem)] border border-border bg-deep">
                <iframe
                  title={`Google mapa — ${address ?? "Primer ulice 1, Novi Sad"}`}
                  src={mapEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                  className="size-full border-0 grayscale-[0.25] contrast-[0.95] brightness-[0.88]"
                />
              </div>
            </div>
          </CardReveal>
        )}
      </div>
    </section>
  );
};

export default ContactRingForm;
