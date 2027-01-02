import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import BlurReveal from "@/components/kit/BlurReveal";
import CardShine, { CardReveal, HaloRings } from "@/components/kit/CardShine";
import { introSignal } from "@/components/kit/introSignal";
import { CALL_CONFIRM_HREF, CALL_CONFIRM_NUMBER } from "@/components/kit/callConfirmContext";

type PolicySection = {
  title: string;
  body: { key: string; content: ReactNode }[];
};

const SECTIONS: PolicySection[] = [
  {
    title: "1. Rukovalac podacima",
    body: [
      {
        key: "address",
        content: "Ovaj sajt predstavlja salon za masažu „Mirta” na adresi Primer ulice 1, Novi Sad.",
      },
      {
        key: "entity",
        content: "Naziv privrednog subjekta / preduzetnika: [DOPUNITI: naziv firme].",
      },
      {
        key: "tax-ids",
        content: "PIB: [DOPUNITI: PIB] · Matični broj: [DOPUNITI: matični broj].",
      },
      {
        key: "contact",
        content: (
          <>
            Kontakt za pitanja o zaštiti podataka: [DOPUNITI: email adresa vlasnika] ·{" "}
            <a
              href={CALL_CONFIRM_HREF}
              className="btn-link pb-0 tabular-nums text-foreground/90 hover:text-foreground"
            >
              {CALL_CONFIRM_NUMBER}
            </a>
            .
          </>
        ),
      },
    ],
  },
  {
    title: "2. Koje podatke prikupljamo",
    body: [
      {
        key: "form-data",
        content:
          "Prilikom slanja upita putem forme za rezervacije ili poručivanje poklon vaučera, mogu se prikupljati sledeći podaci koje dobrovoljno unesete: ime i prezime, broj telefona, izabrana vrsta masaže ili poklon vaučer, željeni datum i vreme termina.",
      },
      {
        key: "technical-data",
        content:
          "Tehnički podaci potrebni za zaštitu forme od neželjene pošte (vreme popunjavanja i stranica sa koje je upit poslat) obrađuju se isključivo radi bezbednog rada sajta.",
      },
    ],
  },
  {
    title: "3. Svrha obrade podataka",
    body: [
      {
        key: "purpose-booking",
        content:
          "Vaši podaci koriste se isključivo radi obrade Vašeg zahteva za rezervaciju termina ili poručivanje poklon vaučera, kao i radi povratnog kontakta telefonom ili porukom radi potvrde termina.",
      },
      {
        key: "purpose-no-sharing",
        content: "Podatke ne prodajemo niti ustupamo trećim licima u marketinške svrhe.",
      },
    ],
  },
  {
    title: "4. Čuvanje podataka",
    body: [
      {
        key: "retention",
        content:
          "Podaci se čuvaju onoliko dugo koliko je potrebno da bi se obradila rezervacija, izvršila usluga ili ispunile zakonske obaveze. [DOPUNITI: tačan rok čuvanja podataka ukoliko je definisan internim pravilnikom].",
      },
    ],
  },
  {
    title: "5. Vaša prava",
    body: [
      {
        key: "rights-law",
        content:
          "U skladu sa Zakonom o zaštiti podataka o ličnosti, imate pravo da zatražite pristup svojim podacima, ispravku netačnih podataka, brisanje podataka ili ograničenje obrade.",
      },
      {
        key: "rights-contact",
        content:
          "Za ostvarivanje ovih prava obratite nam se putem kontakt podataka navedenih na početku ove stranice.",
      },
    ],
  },
  {
    title: "6. Google mapa i eksterni sadržaji",
    body: [
      {
        key: "google-maps",
        content:
          "Na sajtu je ugrađena Google mapa radi lakšeg pronalaženja adrese salona. Prilikom učitavanja ugrađene mape mogu se primeniti uslovi i politika privatnosti servisa Google.",
      },
    ],
  },
  {
    title: "7. Izmene politike privatnosti",
    body: [
      {
        key: "changes",
        content:
          "Ova politika privatnosti može biti povremeno ažurirana kada se promene uslovi rada sajta ili dopune podaci o salonu. Poslednje ažuriranje: [DOPUNITI: datum poslednje izmene].",
      },
    ],
  },
];

export default function PrivacyPolicyPage() {
  useEffect(() => {
    introSignal.markReady();
    introSignal.reveal();
  }, []);

  return (
    <section
      aria-label="Politika privatnosti"
      className="relative isolate overflow-hidden pb-[var(--section-space)] pt-[clamp(7.5rem,12vw,10.5rem)] text-foreground"
    >
      <div
        aria-hidden="true"
        className="halo-fade pointer-events-none absolute inset-x-0 top-0 -z-10 h-[40rem]"
      >
        <HaloRings
          rings={[
            { inset: "0", className: "text-border opacity-50" },
            { inset: "16%", className: "text-border opacity-30" },
          ]}
          className="absolute left-1/2 top-0 aspect-square w-[min(120vw,64rem)] -translate-x-1/2 -translate-y-1/2"
        />
      </div>

      <div className="mx-auto flex w-[var(--container)] flex-col gap-10 lg:gap-12">
        <div className="flex flex-col items-start gap-6">
          <Link
            to="/"
            className="btn-secondary btn-small gap-2"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            <span className="btn-label">Nazad na početnu</span>
          </Link>

          <BlurReveal as="p" className="text-[length:var(--text-small)] text-muted-foreground">
            Pravne informacije
          </BlurReveal>
          <BlurReveal
            as="h1"
            delay={0.05}
            className="max-w-[16ch] text-balance text-[length:var(--text-display)] leading-[1.02]"
          >
            Politika privatnosti
          </BlurReveal>
          <BlurReveal
            as="p"
            delay={0.1}
            className="max-w-[44rem] text-balance text-[length:var(--text-body)] leading-[1.55] text-muted-foreground"
          >
            Ova stranica objašnjava kako salon za masažu „Mirta” obrađuje podatke koje pošaljete putem sajta. Polja označena sa [DOPUNITI: …] popunjavaju se stvarnim podacima vlasnika pre konačnog objavljivanja.
          </BlurReveal>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
          {SECTIONS.map((section, index) => (
            <CardReveal key={section.title} index={index % 4} className="kit-card relative overflow-hidden p-6 lg:p-8">
              <CardShine />
              <div className="relative z-[2] flex flex-col gap-4">
                <h2 className="text-[length:var(--text-h3)] text-foreground">
                  {section.title}
                </h2>
                <div className="flex flex-col gap-3 text-[length:var(--text-body)] leading-[1.55] text-muted-foreground">
                  {section.body.map((paragraph) => (
                    <p key={paragraph.key}>{paragraph.content}</p>
                  ))}
                </div>
              </div>
            </CardReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
