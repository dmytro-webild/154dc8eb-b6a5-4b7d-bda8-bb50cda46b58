import HeroZenWater from "@/components/sections/hero/HeroZenWater";
import FeaturesGlassSheen from "@/components/sections/features/FeaturesGlassSheen";
import AboutRingStatement from "@/components/sections/about/AboutRingStatement";
import TestimonialRingQuotes from "@/components/sections/testimonial/TestimonialRingQuotes";
import FaqRippleAccordion from "@/components/sections/faq/FaqRippleAccordion";
import ContactRingForm from "@/components/sections/contact/ContactRingForm";
import LoaderRingCounter from "@/components/loaders/LoaderRingCounter";

export default function HomePage() {
  return (
    <>
      <LoaderRingCounter
        brand="Mirta"
      />

      <div id="home" data-webild-section="HeroZenWater" data-webild-section-id="HeroFloatingCard-1" data-section="home">
        <HeroZenWater
          title="Masaža u centru Novog Sada"
          description=""
          primaryButton={{
            text: "Zakažite termin",
            href: "#contact"
          }}
          secondaryButton={{
            text: "Pozovite nas",
            href: "tel:+38121000000"
          }}
        />
      </div>

      <div id="features" data-webild-section="FeaturesGlassSheen" data-webild-section-id="FeaturesGlassSheen-1" data-section="features">
        <FeaturesGlassSheen
          tag="Usluge"
          title="Masažni tretmani prilagođeni vašem telu"
          titleDim=""
          description="Izaberite neku od pet specijalizovanih tehnika masaže, osmišljenih za opuštanje, rasterećenje mišića i oporavak."
          items={[
            {
              title: "Opuštajuća masaža",
              description: "60 minuta blagih pokreta po celom telu, osmišljenih da ublaže napetost i uvedu vas u svet profesionalnih tretmana.",
              href: "#contact",
              linkText: "Rezerviši odmah ",
              imageSrc: "https://img.b2bpic.net/free-photo/physiotherapist-giving-massage-her-patient-clinic_23-2149115649.jpg",
              imageAlt: "Physiotherapist giving a massage to her patient at the clinic"
            },
            {
              title: "Masaža leđa i vrata",
              description: "30 minuta posvećenih ublažavanju napetosti nastale usled sedenja za radnim stolom ili vožnje.",
              href: "#contact",
              linkText: "Rezerviši odmah  ",
              imageSrc: "https://img.b2bpic.net/free-photo/female-osteopathist-treating-patient-indoors_23-2148776271.jpg",
              imageAlt: "Female osteopathist treating a patient indoors"
            },
            {
              title: "Sportska masaža",
              description: "60 minuta snažnog, dubinskog pritiska, prilagođenog aktivnim pojedincima i onima koji redovno vežbaju.",
              href: "#contact",
              linkText: "Rezerviši odmah ",
              imageSrc: "https://img.b2bpic.net/free-photo/top-view-man-massaging-patient_23-2150649805.jpg",
              imageAlt: "Top view man massaging patient"
            },
            {
              title: "Masaža vrućim kamenjem",
              description: "75 minuta tretmana glatkim, zagrejanim kamenjem u kombinaciji sa sporim pokretima, za duboku, umirujuću toplotu.",
              href: "#contact",
              linkText: "Rezerviši odmah ",
              imageSrc: "https://img.b2bpic.net/free-photo/female-with-massage-stones-her-back_329181-18798.jpg",
              imageAlt: "Female with massage stones on her back"
            },
            {
              title: "Masaža za parove",
              description: "60-minutni tretman za dvoje, koji se izvodi uporedo, u okviru zajedničke, mirne seanse.",
              href: "#contact",
              linkText: "Rezerviši odmah ",
              imageSrc: "https://img.b2bpic.net/free-photo/person-enjoying-spa-session_23-2151916532.jpg",
              imageAlt: "Person enjoying a spa session"
            }
          ]}
        />
      </div>

      <div id="about" data-webild-section="AboutRingStatement" data-webild-section-id="AboutRingStatement-1" data-section="about">
        <AboutRingStatement
          tag="O nama"
          title="„Mirta” je salon za masažu u centru Novog Sada. Od ponedeljka do subote nudimo pet vrsta masaža. "
          items={[
            {
              title: "Profil terapeuta",
              description: "[DOPUNITI: ime, titula i fotografija terapeuta]",
              imageSrc: "https://img.b2bpic.net/free-photo/black-female-doctor-doing-her-job_52683-100397.jpg",
              imageAlt: "Black female doctor doing her job"
            },
            {
              title: "Centralna lokacija",
              description: "Nalazi se na adresi Primer ulice 1, u centru Novog Sada.",
              imageSrc: "https://img.b2bpic.net/free-photo/tranquil-pool-oasis-meditation-space_23-2151935119.jpg",
              imageAlt: "Tranquil pool oasis meditation space"
            },
            {
              title: "Radno vreme",
              description: "Otvoreno od ponedeljka do subote, od 10 do 21 čas; nedeljom zatvoreno.",
              imageSrc: "https://img.b2bpic.net/free-photo/happy-man-wearing-bathrobe-talking-his-wife-while-enjoying-spa_637285-7456.jpg",
              imageAlt: "Happy man wearing bathrobe and talking to his wife while enjoying at the spa"
            }
          ]}
        />
      </div>

      <div id="testimonial" data-webild-section="TestimonialRingQuotes" data-webild-section-id="TestimonialRingQuotes-1" data-section="testimonial">
        <TestimonialRingQuotes
          tag="Utisci"
          title="Šta klijenti kažu"
          titleDim="o salonu za masažu „Mirta”"
          items={[
            {
              quote: "Mesto za stvaran utisak klijenta.",
              name: "Dijana Novković",
              role: "Regularni klijent",
              imageSrc: "https://img.b2bpic.net/free-photo/expressive-young-lady-posing-studio_176474-80340.jpg"
            },
            {
              quote: "Mesto za stvaran utisak klijenta.",
              name: "Sofija Popović",
              role: "Klijent",
              imageSrc: "https://img.b2bpic.net/free-photo/young-woman-relaxing-spa-salon_176420-7564.jpg"
            },
            {
              quote: "Mesto za stvaran utisak klijenta.",
              name: "Sandra Lešić",
              role: "Regularni posetilac",
              imageSrc: "https://img.b2bpic.net/free-photo/herbal-spa-treatment-equipments-put-wooden-floor_1150-34507.jpg"
            }
          ]}
        />
      </div>

      <div id="faq" data-webild-section="FaqRippleAccordion" data-webild-section-id="FaqRippleAccordion-1" data-section="faq">
        <FaqRippleAccordion
          tag="Informacije"
          title="Često postavljana "
          titleDim=" pitanja"
          description="Sve što treba da znate pre posete."
          primaryButton={{
            text: "Kontaktirajte nas",
            href: "#contact"
          }}
          items={[
            {
              title: "Šta bih trebao da ponesem?",
              description: "Ništa posebno. Peškiri i ulje vas čekaju u salonu."
            },
            {
              title: "Kada bih trebao da dođem na termin?",
              description: "Deset minuta pre vašeg termina, kako bi se osiguralo da masaža počne na vreme."
            },
            {
              title: "Kako otkazati termin?",
              description: "Pozovite nas na 060/123-4567 čim saznate da nećete moći da dođete."
            },
            {
              title: "Šta bi trebalo da kažem terapeutu?",
              description: "Navedite ako ste trudni, ako ste nedavno imali povredu ili operaciju, ili ako imate neki zdravstveni problem. Ako niste sigurni da li je masaža prava stvar za vas, prvo se posavetujte sa svojim lekarom."
            }
          ]}
        />
      </div>

      <div id="contact" data-webild-section="ContactRingForm" data-webild-section-id="ContactRingForm-1" data-section="contact">
        <ContactRingForm
          ariaLabel="Kontakt i zakazivanje termina"
          title="Zakažite termin"
          titleDim="Potvrda pozivom ili porukom"
          subject="Novi zahtev za termin – Mirta"
          bookingStatus="Čeka potvrdu vlasnika salona"
          phone={{
            display: "060/123-4567",
            href: "tel:+38121000000"
          }}
          fields={[
            {
              name: "ime_i_prezime",
              label: "Ime i prezime",
              type: "text",
              placeholder: "Vaše ime i prezime",
              required: true
            },
            {
              name: "broj_telefona",
              label: "Broj telefona",
              type: "tel",
              placeholder: "060/123-4567",
              required: true
            },
            {
              name: "vrsta_masaze",
              label: "Vrsta masaže",
              type: "text",
              placeholder: "Relaks, sportska ili poklon vaučer",
              required: true
            },
            {
              name: "zeljeni_dan",
              label: "Željeni dan",
              type: "text",
              placeholder: "npr. ponedeljak",
              required: true
            },
            {
              name: "zeljeno_vreme",
              label: "Željeno vreme",
              type: "text",
              placeholder: "npr. 14:00",
              required: true
            }
          ]}
          buttonText="Pošaljite upit"
          sentButtonText="Upit poslat"
          retryButtonText="Pokušajte ponovo"
          requiredMessage="Molimo Vas popunite ovo polje."
          imageSrc="https://img.b2bpic.net/free-photo/exfoliating-massage-spa-tools_23-2149871230.jpg"
          imageAlt="Exfoliating massage at the spa tools"
          successText="Hvala Vam na upitu! Kontaktiraćemo Vas telefonom ili porukom kako bismo potvrdili termin."
          sendingText="Slanje upita..."
          errorText="Slanje upita nije uspelo. Molimo Vas pokušajte ponovo ili nas pozovite na 060/123-4567."
        />
      </div>
    </>
  );
}
