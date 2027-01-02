import { useState } from "react";
import HeroZenWater from "@/components/sections/hero/HeroZenWater";
import FeaturesGlassSheen from "@/components/sections/features/FeaturesGlassSheen";
import GiftVoucherSection from "@/components/sections/voucher/GiftVoucherSection";
import AboutRingStatement from "@/components/sections/about/AboutRingStatement";
import TestimonialRingQuotes from "@/components/sections/testimonial/TestimonialRingQuotes";
import FaqRippleAccordion from "@/components/sections/faq/FaqRippleAccordion";
import ContactRingForm from "@/components/sections/contact/ContactRingForm";
import LoaderRingCounter from "@/components/loaders/LoaderRingCounter";
import { CALL_CONFIRM_HREF, CALL_CONFIRM_NUMBER } from "@/components/kit/callConfirmContext";

const MASSAGE_OPTIONS = [
  {
    value: "Relaks masaža (60 min — 3.500 RSD)",
    label: "Relaks masaža — 60 min · 3.500 RSD",
  },
  {
    value: "Masaža leđa i vrata (30 min — 2.200 RSD)",
    label: "Masaža leđa i vrata — 30 min · 2.200 RSD",
  },
  {
    value: "Sportska masaža (60 min — 4.000 RSD)",
    label: "Sportska masaža — 60 min · 4.000 RSD",
  },
  {
    value: "Masaža toplim kamenjem (75 min — 4.800 RSD)",
    label: "Masaža toplim kamenjem — 75 min · 4.800 RSD",
  },
  {
    value: "Masaža za parove (60 min — 7.000 RSD)",
    label: "Masaža za parove — 60 min · 7.000 RSD",
  },
  {
    value: "Poklon vaučer",
    label: "Poklon vaučer",
  },
];

export default function HomePage() {
  const [selectedService, setSelectedService] = useState("");

  return (
    <>
      <LoaderRingCounter brand="Mirta" />

      <div
        id="home"
        data-webild-section="HeroZenWater"
        data-webild-section-id="HeroFloatingCard-1"
        data-section="home"
      >
        <HeroZenWater
          title="Masaža u centru Novog Sada"
          description=""
          primaryButton={{
            text: "Zakažite termin",
            href: "#contact",
          }}
          secondaryButton={{
            text: "Pozovite nas",
            href: CALL_CONFIRM_HREF,
          }}
        />
      </div>

      <div
        id="features"
        data-webild-section="FeaturesGlassSheen"
        data-webild-section-id="FeaturesGlassSheen-1"
        data-section="features"
      >
        <FeaturesGlassSheen
          tag="Usluge i cene"
          title="Masažni tretmani prilagođeni vašem telu"
          titleDim=""
          description="Izaberite jednu od pet masaža sa jasno istaknutim trajanjem i cenom."
          onSelectService={setSelectedService}
          items={[
            {
              title: "Relaks masaža",
              duration: "60 min",
              price: "3.500 RSD",
              serviceValue: MASSAGE_OPTIONS[0].value,
              description: "Lagani pokreti po celom telu; dobar izbor za prvi dolazak.",
              href: "#contact",
              linkText: "Zakažite termin",
              imageSrc: "https://img.b2bpic.net/free-photo/physiotherapist-giving-massage-her-patient-clinic_23-2149115649.jpg",
              imageAlt: "Relaks masaža u salonu Mirta",
            },
            {
              title: "Masaža leđa i vrata",
              duration: "30 min",
              price: "2.200 RSD",
              serviceValue: MASSAGE_OPTIONS[1].value,
              description: "Za one koji dugo sede za računarom ili volanom.",
              href: "#contact",
              linkText: "Zakažite termin",
              imageSrc: "https://img.b2bpic.net/free-photo/female-osteopathist-treating-patient-indoors_23-2148776271.jpg",
              imageAlt: "Masaža leđa i vrata u salonu Mirta",
            },
            {
              title: "Sportska masaža",
              duration: "60 min",
              price: "4.000 RSD",
              serviceValue: MASSAGE_OPTIONS[2].value,
              description: "Jači pritisak, za one koji redovno treniraju.",
              href: "#contact",
              linkText: "Zakažite termin",
              imageSrc: "https://img.b2bpic.net/free-photo/top-view-man-massaging-patient_23-2150649805.jpg",
              imageAlt: "Sportska masaža u salonu Mirta",
            },
            {
              title: "Masaža toplim kamenjem",
              duration: "75 min",
              price: "4.800 RSD",
              serviceValue: MASSAGE_OPTIONS[3].value,
              description: "Zagrejano kamenje i spori pokreti, za one kojima prija toplota.",
              href: "#contact",
              linkText: "Zakažite termin",
              imageSrc: "https://img.b2bpic.net/free-photo/female-with-massage-stones-her-back_329181-18798.jpg",
              imageAlt: "Masaža toplim kamenjem u salonu Mirta",
            },
            {
              title: "Masaža za parove",
              duration: "60 min",
              price: "7.000 RSD",
              serviceValue: MASSAGE_OPTIONS[4].value,
              description: "Za dve osobe u isto vreme.",
              href: "#contact",
              linkText: "Zakažite termin",
              imageSrc: "https://img.b2bpic.net/free-photo/person-enjoying-spa-session_23-2151916532.jpg",
              imageAlt: "Masaža za parove u salonu Mirta",
            },
          ]}
        />
      </div>

      <div
        id="voucher"
        data-webild-section="GiftVoucherSection"
        data-webild-section-id="GiftVoucherSection-1"
        data-section="voucher"
      >
        <GiftVoucherSection
          tag="Poklon vaučer"
          title="Poklonite trenutak potpunog opuštanja"
          description="Iznenadite dragu osobu vaučerom za masažu po izboru u salonu „Mirta”. Pošaljite upit putem forme za rezervacije, a mi ćemo Vas kontaktirati radi dogovora i potvrde."
          buttonText="Poručite poklon vaučer"
          buttonHref="#contact"
          onOrderVoucher={() => setSelectedService("Poklon vaučer")}
        />
      </div>

      <div
        id="about"
        data-webild-section="AboutRingStatement"
        data-webild-section-id="AboutRingStatement-1"
        data-section="about"
      >
        <AboutRingStatement
          tag="O nama"
          title="„Mirta” je salon za masažu u centru Novog Sada. Od ponedeljka do subote nudimo pet vrsta masaža."
          items={[
            {
              title: "Profil terapeuta",
              description: "[DOPUNITI: ime, titula i fotografija terapeuta]",
              imageSrc: "https://img.b2bpic.net/free-photo/black-female-doctor-doing-her-job_52683-100397.jpg",
              imageAlt: "Ilustracija — mesto za fotografiju terapeuta",
            },
            {
              title: "Centralna lokacija",
              description: "Nalazi se na adresi Primer ulice 1, u centru Novog Sada.",
              imageSrc: "https://img.b2bpic.net/free-photo/tranquil-pool-oasis-meditation-space_23-2151935119.jpg",
              imageAlt: "Miran ambijent za opuštanje",
            },
            {
              title: "Radno vreme",
              description: "Ponedeljak–subota 10–21 h, nedelja zatvoreno.",
              imageSrc: "https://img.b2bpic.net/free-photo/happy-man-wearing-bathrobe-talking-his-wife-while-enjoying-spa_637285-7456.jpg",
              imageAlt: "Gosti u spa ambijentu",
            },
          ]}
        />
      </div>

      <div
        id="testimonial"
        data-webild-section="TestimonialRingQuotes"
        data-webild-section-id="TestimonialRingQuotes-1"
        data-section="testimonial"
      >
        <TestimonialRingQuotes
          tag="Utisci"
          title="Šta klijenti kažu"
          titleDim="o salonu za masažu „Mirta”"
          items={[
            {
              quote: "Mesto za stvaran utisak klijenta",
            },
          ]}
        />
      </div>

      <div
        id="faq"
        data-webild-section="FaqRippleAccordion"
        data-webild-section-id="FaqRippleAccordion-1"
        data-section="faq"
      >
        <FaqRippleAccordion
          tag="Informacije"
          title="Često postavljana"
          titleDim="pitanja"
          description="Sve što treba da znate pre posete."
          primaryButton={{
            text: "Kontaktirajte nas",
            href: "#contact",
          }}
          items={[
            {
              title: "Šta treba da ponesem?",
              description: "Ništa posebno. Peškiri i ulje vas čekaju u salonu.",
            },
            {
              title: "Kada treba da dođem na termin?",
              description: "Deset minuta pre vašeg termina, kako bi masaža počela na vreme.",
            },
            {
              title: "Kako otkazati termin?",
              description: `Pozovite nas na ${CALL_CONFIRM_NUMBER} čim saznate da nećete moći da dođete.`,
            },
            {
              title: "Šta bi trebalo da kažem terapeutu?",
              description: "Navedite ako ste trudni, ako ste nedavno imali povredu ili operaciju, ili ako imate neki zdravstveni problem. Ako niste sigurni da li je masaža prava stvar za vas, prvo se posavetujte sa svojim lekarom.",
            },
          ]}
        />
      </div>

      <div
        id="contact"
        data-webild-section="ContactRingForm"
        data-webild-section-id="ContactRingForm-1"
        data-section="contact"
      >
        <ContactRingForm
          ariaLabel="Kontakt i zakazivanje termina"
          title="Zakažite termin"
          titleDim="Potvrda pozivom ili porukom"
          subject="Novi zahtev za termin – Mirta"
          bookingStatus="Čeka potvrdu vlasnika salona"
          phone={{
            display: CALL_CONFIRM_NUMBER,
            href: CALL_CONFIRM_HREF,
          }}
          address="Primer ulice 1, Novi Sad"
          workingHours="Ponedeljak–subota 10–21 h, nedelja zatvoreno"
          note="Napomena: termin važi tek nakon potvrde vlasnika salona telefonom ili porukom."
          mapEmbedUrl="https://maps.google.com/maps?q=Primer%20ulice%201%2C%20Novi%20Sad%2C%20Serbia&t=&z=14&ie=UTF8&iwloc=&output=embed"
          mapLinkUrl="https://www.google.com/maps/search/?api=1&query=Primer+ulice+1,+Novi+Sad,+Serbia"
          selectedService={selectedService}
          onServiceChange={setSelectedService}
          fields={[
            {
              name: "ime_i_prezime",
              label: "Ime i prezime",
              type: "text",
              placeholder: "Vaše ime i prezime",
              required: true,
            },
            {
              name: "telefon",
              label: "Telefon",
              type: "tel",
              placeholder: "Unesite broj telefona",
              required: true,
            },
            {
              name: "vrsta_masaze",
              label: "Vrsta masaže",
              type: "select",
              placeholder: "Izaberite uslugu ili poklon vaučer",
              required: true,
              options: MASSAGE_OPTIONS,
            },
            {
              name: "zeljeni_dan",
              label: "Željeni dan",
              type: "date",
              required: true,
            },
            {
              name: "zeljeno_vreme",
              label: "Željeno vreme (pon–sub 10:00–21:00)",
              type: "time",
              min: "10:00",
              max: "21:00",
              required: true,
            },
          ]}
          buttonText="Pošaljite upit"
          sentButtonText="Upit poslat"
          retryButtonText="Pokušajte ponovo"
          requiredMessage="Molimo Vas popunite ovo polje."
          sundayClosedMessage="Nedeljom ne radimo. Molimo izaberite dan od ponedeljka do subote."
          hoursErrorMessage="Molimo izaberite vreme u okviru radnog vremena (10:00–21:00)."
          imageSrc="https://img.b2bpic.net/free-photo/exfoliating-massage-spa-tools_23-2149871230.jpg"
          imageAlt="Pribor za masažu i ulja u salonu Mirta"
          successText="Hvala Vam na upitu! Termin važi tek nakon naše potvrde telefonom ili porukom."
          sendingText="Slanje upita..."
          errorText={`Slanje upita nije uspelo. Molimo Vas pokušajte ponovo ili nas pozovite na ${CALL_CONFIRM_NUMBER}.`}
        />
      </div>
    </>
  );
}
