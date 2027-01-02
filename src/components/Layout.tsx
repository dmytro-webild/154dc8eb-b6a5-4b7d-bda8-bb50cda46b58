import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import NavbarGlidePill from "@/components/navbars/NavbarGlidePill";
import FooterRingHorizon from "@/components/sections/footer/FooterRingHorizon";
import { CallConfirmProvider } from "@/components/kit/CallConfirmModal";
import { CALL_CONFIRM_HREF, CALL_CONFIRM_NUMBER } from "@/components/kit/callConfirmContext";

export default function Layout() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const timer = window.setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
      }, 60);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname, hash]);

  return (
    <CallConfirmProvider>
      <div className="relative isolate flex min-h-svh flex-col bg-background text-foreground" data-button="default" data-card="glass" data-pattern="none">
        <header data-webild-section="Header">
          <NavbarGlidePill
            brand="Mirta"
            navItems={[
              {
                name: "Usluge",
                href: "#features",
              },
              {
                name: "Poklon vaučer",
                href: "#voucher",
              },
              {
                name: "O nama",
                href: "#about",
              },
              {
                name: "Utisci",
                href: "#testimonial",
              },
              {
                name: "Česta pitanja",
                href: "#faq",
              },
            ]}
          />
        </header>
        <main className="flex-grow" data-button="default" data-card="glass" data-pattern="none">
          <Outlet />
        </main>
        <footer data-webild-section="Footer" data-section="footer">
          <FooterRingHorizon
            brand="Mirta"
            titleMuted="Salon za masažu u centru"
            title="Novog Sada"
            note="Relaks, sportska, masaža leđa i vrata, masaža toplim kamenjem i masaža za parove u centru Novog Sada. Zakažite termin putem telefona ili našeg formulara."
            primaryButton={{
              text: "Zakažite termin",
              href: "#contact",
            }}
            columns={[
              {
                title: "Navigacija",
                links: [
                  {
                    text: "Usluge i cene",
                    href: "#features",
                  },
                  {
                    text: "Poklon vaučer",
                    href: "#voucher",
                  },
                  {
                    text: "O nama",
                    href: "#about",
                  },
                  {
                    text: "Često postavljena pitanja",
                    href: "#faq",
                  },
                ],
              },
              {
                title: "Kontakt",
                links: [
                  {
                    text: "Primer ulice 1, Novi Sad",
                    href: "#contact",
                  },
                  {
                    text: CALL_CONFIRM_NUMBER,
                    href: CALL_CONFIRM_HREF,
                  },
                  {
                    text: "Ponedeljak–subota 10–21 h, nedelja zatvoreno",
                    href: "#contact",
                  },
                ],
              },
              {
                title: "Društvene mreže",
                links: [
                  {
                    text: "[DOPUNITI: Instagram link]",
                    href: "#",
                  },
                  {
                    text: "[DOPUNITI: Facebook link]",
                    href: "#",
                  },
                ],
              },
            ]}
            copyright="© 2026 Mirta. [DOPUNITI: naziv firme, PIB i matični broj]. Sva prava zadržana."
            legal={[
              {
                text: "Politika privatnosti",
                href: "/politika-privatnosti",
              },
              {
                text: "[DOPUNITI: Podaci o firmi, PIB i matični broj]",
                href: "#",
              },
            ]}
          />
        </footer>
      </div>
    </CallConfirmProvider>
  );
}
