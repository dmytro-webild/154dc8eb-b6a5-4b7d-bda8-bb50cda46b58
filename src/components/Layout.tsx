import { Outlet } from "react-router-dom";
import NavbarGlidePill from "@/components/navbars/NavbarGlidePill";
import FooterRingHorizon from "@/components/sections/footer/FooterRingHorizon";
import { CallConfirmProvider } from "@/components/kit/CallConfirmModal";

export default function Layout() {
  return (
    <CallConfirmProvider>
      <div className="relative isolate min-h-svh flex flex-col bg-background text-foreground" data-button="default" data-card="glass" data-pattern="none">
      <header data-webild-section="Header">
        <NavbarGlidePill
          brand="Mirta"
          navItems={[
            {
              name: "Usluge",
              href: "#features"
            },
            {
              name: "O nama",
              href: "#about"
            },
            {
              name: "Utisci",
              href: "#testimonial"
            },
            {
              name: "Česta pitanja",
              href: "#faq"
            }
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
          note="Opuštajuća, sportska i masaža leđa u centru Novog Sada. Zakažite svoj termin putem telefona ili putem našeg formulara."
          primaryButton={{
            text: "Zakažite termin",
            href: "#contact"
          }}
          columns={[
            {
              title: "Navigacije",
              links: [
                {
                  text: "Usluge i cene ",
                  href: "#features"
                },
                {
                  text: "O nama",
                  href: "#about"
                },
                {
                  text: "Poklon kartice",
                  href: "#contact"
                },
                {
                  text: "Često postavljena pitanja",
                  href: "#faq"
                }
              ]
            },
            {
              title: "Kontakt",
              links: [
                {
                  text: "Primer ulice 1, Novi Sad",
                  href: "#contact"
                },
                {
                  text: "060/123-4567",
                  href: "tel:+38121000000"
                },
                {
                  text: "Ponedeljak - Petak: 07-21h",
                  href: "#contact"
                }
              ]
            },
            {
              title: "Društvene mreže",
              links: [
                {
                  text: "[DOPUNITI: Instagram link]",
                  href: "#"
                },
                {
                  text: "[DOPUNITI: Facebook link]",
                  href: "#"
                }
              ]
            }
          ]}
          copyright="© 2026 Mirta. [DOPUNITI: company name, PIB: 021000000 and registration number]. All rights reserved."
          legal={[
            {
              text: "Privacy Policy",
              href: "#"
            },
            {
              text: "[DOPUNITI: Company Info & PIB]",
              href: "#"
            }
          ]}
        />
      </footer>
      </div>
    </CallConfirmProvider>
  );
}
