import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Clock } from "lucide-react";
import BlurReveal from "@/components/kit/BlurReveal";
import CardShine, { CardReveal, HaloRings } from "@/components/kit/CardShine";
import DepthTiltCard from "@/components/library/effects/DepthTiltCard";
import Media from "@/components/kit/Media";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

const pad = (n: number) => String(n).padStart(2, "0");

export type Feature = {
  title: string;
  duration?: string;
  price?: string;
  serviceValue?: string;
  description?: string;
  href?: string;
  linkText?: string;
  imageSrc?: string;
  imageAlt?: string;
};

type FeaturesGlassSheenProps = {
  tag?: string;
  title?: string;
  titleDim?: string;
  description?: string;
  items?: Feature[];
  onSelectService?: (serviceValue: string) => void;
  ariaLabel?: string;
  className?: string;
};

const SheenCard = ({
  item,
  index,
  onSelectService,
}: {
  item: Feature;
  index: number;
  onSelectService?: (serviceValue: string) => void;
}) => (
  <DepthTiltCard maxTilt={6} className="h-full">
    <CardReveal index={index % 3} className="h-full">
      <div className={cn("kit-card relative flex h-full flex-col gap-6 overflow-hidden p-6 lg:gap-7 lg:p-8", item.imageSrc && "pt-1.5 lg:pt-1.5")}>
        <CardShine />
        {item.imageSrc && (
          <div className="relative -mx-[calc(1.5rem-0.375rem)] aspect-[16/10] overflow-hidden rounded-[calc(var(--radius-card)-0.375rem)] bg-deep lg:-mx-[calc(2rem-0.375rem)]">
            <Media src={item.imageSrc} alt={item.imageAlt ?? ""} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover opacity-75 saturate-[0.85]" />
          </div>
        )}
        <div className="flex items-center justify-between gap-4">
          <div className="relative grid size-12 shrink-0 place-items-center">
            <HaloRings
              breathe={false}
              delay={(index % 3) * 0.09 + 0.3}
              rings={[
                { inset: "0" },
                { inset: "-0.4375rem", className: "text-border opacity-50" },
              ]}
              className="absolute inset-0"
            />
            <p aria-hidden="true" className="text-[length:var(--text-small)] tabular-nums text-muted-foreground">{pad(index + 1)}</p>
          </div>
          {(item.duration || item.price) && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {item.duration && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1 text-[length:var(--text-label)] tabular-nums text-muted-foreground">
                  <Clock aria-hidden="true" className="size-3.5 text-accent" />
                  {item.duration}
                </span>
              )}
              {item.price && (
                <span className="inline-flex items-center rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-[length:var(--text-label)] font-medium tabular-nums text-foreground">
                  {item.price}
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3">
          <h3 className="text-balance text-[length:var(--text-h3)] [overflow-wrap:anywhere]">{item.title}</h3>
          {item.description && <p className="max-w-[24rem] text-balance text-[length:var(--text-body)] leading-[1.45] text-muted-foreground">{item.description}</p>}
        </div>
        {item.href && (
          <a
            href={item.href}
            onClick={() => {
              if (onSelectService && (item.serviceValue || item.title)) {
                onSelectService(item.serviceValue ?? item.title);
              }
            }}
            className="btn-link mt-auto self-start"
          >
            {item.linkText ?? "Rezervišite"}
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-none stroke-current">
              <path d="M2 8h12M9 3l5 5-5 5" strokeWidth="1.5" />
            </svg>
          </a>
        )}
      </div>
    </CardReveal>
  </DepthTiltCard>
);

const FeaturesGlassSheen = ({
  tag = "Usluge i cene",
  title = "Masažni tretmani prilagođeni vašem telu",
  titleDim = "",
  description = "",
  items = [],
  onSelectService,
  ariaLabel,
  className,
}: FeaturesGlassSheenProps) => (
  <section aria-label={ariaLabel ?? title} className={cn("relative py-[var(--section-space)] text-foreground", className)}>
    <div className="mx-auto w-[var(--container)]">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-[var(--gap)]">
        <div className="flex flex-col gap-4">
          {tag && (
            <BlurReveal as="p" className="text-[length:var(--text-small)] text-muted-foreground">
              {tag}
            </BlurReveal>
          )}
          <BlurReveal as="h2" delay={0.05} className="max-w-[18ch] text-balance text-[length:var(--text-h1)]">
            <div>{title}</div>
            {titleDim && <div className="text-foreground/50">{titleDim}</div>}
          </BlurReveal>
        </div>
        {description && (
          <BlurReveal as="p" delay={0.15} className="max-w-[30rem] text-balance text-[length:var(--text-body)] leading-[1.4] text-muted-foreground">
            {description}
          </BlurReveal>
        )}
      </div>
      <div className="mt-[clamp(2rem,4vw,3.5rem)] grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {items.map((item, index) => (
          <SheenCard key={item.title} item={item} index={index} onSelectService={onSelectService} />
        ))}
      </div>
    </div>
  </section>
);

export default FeaturesGlassSheen;
