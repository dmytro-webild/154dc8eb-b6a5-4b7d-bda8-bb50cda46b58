import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Gift } from "lucide-react";
import BlurReveal from "@/components/kit/BlurReveal";
import CardShine, { CardReveal, HaloRings } from "@/components/kit/CardShine";
import DotArrowButton from "@/components/kit/DotArrowButton";
import Media from "@/components/kit/Media";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

type GiftVoucherSectionProps = {
  tag?: string;
  title?: string;
  titleDim?: string;
  description?: string;
  buttonText?: string;
  buttonHref?: string;
  imageSrc?: string;
  imageAlt?: string;
  onOrderVoucher?: () => void;
  className?: string;
};

export default function GiftVoucherSection({
  tag = "Poklon vaučer",
  title = "Poklonite trenutak potpunog opuštanja",
  titleDim = "",
  description = "Iznenadite dragu osobu vaučerom za masažu po izboru u salonu „Mirta”. Pošaljite upit putem forme za rezervacije, a mi ćemo Vas kontaktirati radi dogovora i preuzimanja.",
  buttonText = "Poručite poklon vaučer",
  buttonHref = "#contact",
  imageSrc = "https://img.b2bpic.net/free-photo/flat-lay-arrangement-beautiful-wrapped-gifts_23-2148343807.jpg",
  imageAlt = "minimal luxury spa gift voucher linen ribbon dark",
  onOrderVoucher,
  className,
}: GiftVoucherSectionProps) {
  return (
    <section
      aria-label={tag}
      className={cn("relative py-[var(--section-space)] text-foreground", className)}
    >
      <div className="mx-auto w-[var(--container)]">
        <CardReveal className="kit-card-accent relative overflow-hidden">
          <CardShine />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-32 -top-32 size-[32rem] opacity-40"
          >
            <HaloRings
              breathe={false}
              rings={[
                { inset: "0", className: "text-accent/30" },
                { inset: "16%", className: "text-border" },
                { inset: "32%", className: "text-border opacity-60" },
              ]}
              className="absolute inset-0"
            />
          </div>

          <div className="relative z-[2] grid grid-cols-1 gap-8 p-6 md:p-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-12 lg:p-12">
            <div className="flex flex-col items-start gap-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-background/40 px-3.5 py-1.5 text-[length:var(--text-small)] text-foreground/90">
                <Gift aria-hidden="true" className="size-4 text-accent" />
                <span>{tag}</span>
              </div>

              <BlurReveal
                as="h2"
                delay={0.05}
                className="max-w-[18ch] text-balance text-[length:var(--text-h1)]"
              >
                <div>{title}</div>
                {titleDim && <div className="text-foreground/50">{titleDim}</div>}
              </BlurReveal>

              <BlurReveal
                as="p"
                delay={0.12}
                className="max-w-[34rem] text-balance text-[length:var(--text-body)] leading-[1.55] text-muted-foreground"
              >
                {description}
              </BlurReveal>

              <BlurReveal delay={0.18} className="pt-2">
                <DotArrowButton
                  text={buttonText}
                  href={buttonHref}
                  onClick={onOrderVoucher}
                  className="w-full sm:w-auto"
                />
              </BlurReveal>
            </div>

            <div className="relative aspect-[4/3] overflow-hidden rounded-[calc(var(--radius-card)-0.25rem)] border border-border/80 bg-deep">
              <Media
                src={imageSrc}
                alt={imageAlt}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 size-full object-cover opacity-85 saturate-[0.9]"
              />
            </div>
          </div>
        </CardReveal>
      </div>
    </section>
  );
}
