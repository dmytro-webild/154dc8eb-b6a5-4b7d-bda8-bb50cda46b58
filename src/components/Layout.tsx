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
          primaryButton={{
            text: "Zakažite termin",
            href: "#contact"
          }}
          secondaryButton={{
            text: "Pozovite nas",
            href: "tel:+38121000000"
          }}
        />
      </header>
      <main className="flex-grow" data-button="default" data-card="glass" data-pattern="none">
        <Outlet />
      </main>
      <footer data-webild-section="Footer" data-section="footer">
        <FooterRingHorizon
          brand="Mirta"
          titleMuted="Massage salon in the center"
          title="of Novi Sad"
          note="Relax, sports, and back massage in the center of Novi Sad. Schedule your appointment by phone or through our form."
          primaryButton={{
            text: "Book an appointment",
            href: "#contact"
          }}
          columns={[
            {
              title: "Navigation",
              links: [
                {
                  text: "Services & Prices",
                  href: "#features"
                },
                {
                  text: "About Us",
                  href: "#about"
                },
                {
                  text: "Gift Vouchers",
                  href: "#contact"
                },
                {
                  text: "FAQ",
                  href: "#faq"
                }
              ]
            },
            {
              title: "Contact",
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
                  text: "Monday–Saturday: 10–21 h",
                  href: "#contact"
                }
              ]
            },
            {
              title: "Social",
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
