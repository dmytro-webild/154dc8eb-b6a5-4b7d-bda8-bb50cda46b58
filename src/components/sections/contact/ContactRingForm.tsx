import { useRef, type FormEvent } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Phone } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import CardShine, { CardReveal } from "@/components/kit/CardShine";
import { MotionMedia } from "@/components/kit/Media";
import { useSiteForm } from "@/components/kit/submitForm";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "textarea";
  placeholder?: string;
  required?: boolean;
};

type ContactRingFormProps = {
  title?: string;
  titleDim?: string;
  phone?: { display: string; href: string };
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
  imageSrc?: string;
  imageAlt?: string;
  ariaLabel?: string;
  className?: string;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const pad = (n: number) => String(n).padStart(2, "0");

const formatTimestamp = (date: Date) =>
  `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}. ${pad(date.getHours())}:${pad(date.getMinutes())}`;

const ContactRingForm = ({
  title = "Talk to us",
  titleDim = "we reply within a day",
  phone,
  fields = [
    { name: "name", label: "Name", placeholder: "Your name" },
    { name: "email", label: "Email", type: "email", placeholder: "you@email.com" },
    { name: "message", label: "Message", type: "textarea", placeholder: "How can we help?" },
  ],
  subject,
  bookingStatus,
  buttonText = "Send message",
  sentButtonText,
  retryButtonText,
  successText = "Sent, we reply within a day",
  sendingText = "Sending...",
  errorText = "Not sent, please try again",
  requiredMessage = "Molimo Vas popunite ovo polje.",
  imageSrc = "https://img.b2bpic.net/free-photo/young-friendly-operator-woman-agent-with-headsets-beautiful-business-woman-wearing-microphone-headset-working-office-as-telemarketing-customer-service-agent-call-center-job-concept_657921-1733.jpg",
  imageAlt = "Young friendly operator woman agent with headsets Beautiful business woman wearing microphone headset working in the off",
  ariaLabel,
  className,
}: ContactRingFormProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const submittedAtRef = useRef<HTMLInputElement>(null);
  const form = useSiteForm(() => {
    formRef.current?.reset();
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
      if (!field.required) continue;
      const control = formEl.elements.namedItem(field.name);
      if (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement) {
        if (!control.value.trim()) {
          event.preventDefault();
          control.setCustomValidity(requiredMessage);
          control.reportValidity();
          return;
        }
        control.setCustomValidity("");
      }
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
      <div className="mx-auto grid w-[var(--container)] grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
        <CardReveal className="kit-card relative flex flex-col overflow-hidden p-6 lg:p-8">
          <CardShine />
          <h2 className="max-w-[18ch] text-balance text-[length:var(--text-h1)]">
            <div>{title}</div>
            {titleDim && <div className="text-foreground/50">{titleDim}</div>}
          </h2>
          {phone && (
            <div className="mt-4 flex items-center">
              <a
                href={phone.href}
                className="btn-link gap-2 text-[length:var(--text-body)] text-foreground/90 hover:text-foreground"
              >
                <Phone aria-hidden="true" className="size-4 text-accent" />
                <span className="tabular-nums">{phone.display}</span>
              </a>
            </div>
          )}
          <form ref={formRef} onSubmit={handleSubmit} className="mt-[clamp(2rem,4vw,3.5rem)] flex flex-col gap-4">
            {form.honeypot}
            {subject && <input type="hidden" name="subject" value={subject} />}
            {bookingStatus && <input type="hidden" name="status_termina" value={bookingStatus} />}
            <input ref={submittedAtRef} type="hidden" name="datum_i_vreme_slanja" defaultValue="" />
            {fields.map((field) => (
              <label key={field.name} className="flex flex-col gap-2">
                <p className="text-[length:var(--text-small)] text-foreground/70">{field.label}</p>
                {field.type === "textarea" ? (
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
                ) : (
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
                    className="h-[3.125rem] rounded-[var(--radius-button)] border border-border bg-background px-4 text-[length:var(--text-body)] text-foreground outline-none transition-colors duration-300 placeholder:text-muted-foreground focus:border-foreground/60"
                  />
                )}
              </label>
            ))}
            <button type="submit" disabled={form.sent || form.sending} aria-live="polite" className="btn-primary mt-2 w-full sm:w-auto sm:self-start disabled:cursor-not-allowed disabled:opacity-75">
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
    </section>
  );
};

export default ContactRingForm;
