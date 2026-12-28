import HeroFloatingCard from "@/components/sections/hero/HeroFloatingCard";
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

      <div id="home" data-webild-section="HeroFloatingCard" data-webild-section-id="HeroFloatingCard-1" data-section="home">
        <HeroFloatingCard
          shape="split"
          title="Massage in the center of Novi Sad"
          description="Five types of massage, 30-75 mins. Book by phone."
          primaryButton={{
            text: "Book appointment",
            href: "#contact"
          }}
          secondaryButton={{
            text: "Pozovite nas",
            href: "tel:+381601234567",
            displayPhone: "060/123-4567"
          }}
        />
      </div>

      <div id="features" data-webild-section="FeaturesGlassSheen" data-webild-section-id="FeaturesGlassSheen-1" data-section="features">
        <FeaturesGlassSheen
          tag="Services"
          title="Massage Treatments in Novi Sad"
          titleDim="tailored for your body"
          description="Choose from five dedicated massage techniques designed for relaxation, muscle relief, and recovery."
          items={[
            {
              title: "Relax Massage",
              description: "60 minutes of gentle full-body strokes designed to ease tension and introduce you to professional treatment.",
              href: "#contact",
              linkText: "Book now",
              imageSrc: "https://img.b2bpic.net/free-photo/very-relaxed-young-brunette-taking-nap-massage-bed-hotel_662251-1798.jpg",
              imageAlt: "Very relaxed young brunette taking a nap on a massage bed at a hotel"
            },
            {
              title: "Back and Neck Massage",
              description: "30 minutes focused on relieving tension built up from sitting at a desk or driving.",
              href: "#contact",
              linkText: "Book now",
              imageSrc: "https://img.b2bpic.net/free-photo/physiotherapist-doing-healing-treatment-womans-neckchiropractic-adjustment-pain-relief-conceptoffice-syndrome_657921-315.jpg",
              imageAlt: "Physiotherapist doing healing treatment on womans neckChiropractic adjustment pain relief conceptoffice syndrome"
            },
            {
              title: "Sports Massage",
              description: "60 minutes of firm deep pressure tailored for active individuals and regular workout routines.",
              href: "#contact",
              linkText: "Book now",
              imageSrc: "https://img.b2bpic.net/free-photo/physiotherapist-examining-back-patient_107420-65811.jpg",
              imageAlt: "Physiotherapist examining back of a patient"
            },
            {
              title: "Hot Stone Massage",
              description: "75 minutes of smooth heated stones combined with slow strokes for deep soothing warmth.",
              href: "#contact",
              linkText: "Book now",
              imageSrc: "https://img.b2bpic.net/free-photo/female-with-massage-stones-her-back_329181-18798.jpg",
              imageAlt: "Female with massage stones on her back"
            },
            {
              title: "Couples Massage",
              description: "60 minutes of side-by-side treatment for two people sharing the same peaceful session.",
              href: "#contact",
              linkText: "Book now",
              imageSrc: "https://img.b2bpic.net/free-photo/asian-beautiful-woman-lying-relax-white-bed-spa_1150-3115.jpg",
              imageAlt: "Asian beautiful woman lying relax on white bed in spa"
            }
          ]}
        />
      </div>

      <div id="about" data-webild-section="AboutRingStatement" data-webild-section-id="AboutRingStatement-1" data-section="about">
        <AboutRingStatement
          tag="About Us"
          title="Mirta is a massage salon in the center of Novi Sad. We offer five types of massage from Monday to Saturday. [DOPUNITI: story of the salon]"
          items={[
            {
              title: "Therapist Profile",
              description: "[DOPUNITI: name, title and therapist photo]",
              imageSrc: "https://img.b2bpic.net/free-photo/medium-shot-man-doing-yoga-mat_23-2150170723.jpg",
              imageAlt: "rose on towel with candles"
            },
            {
              title: "Central Location",
              description: "Located at Primer ulice 1 in the center of Novi Sad.",
              imageSrc: "https://img.b2bpic.net/free-photo/massage-table-with-white-sheets_23-2148531278.jpg",
              imageAlt: "Massage table with white sheets"
            },
            {
              title: "Working Hours",
              description: "Open Monday to Saturday 10 AM to 9 PM, Sunday closed.",
              imageSrc: "https://img.b2bpic.net/free-photo/spa-arrangement-with-stones-candle_23-2148290942.jpg",
              imageAlt: "Spa arrangement with stones and candle"
            }
          ]}
        />
      </div>

      <div id="testimonial" data-webild-section="TestimonialRingQuotes" data-webild-section-id="TestimonialRingQuotes-1" data-section="testimonial">
        <TestimonialRingQuotes
          tag="Utisci"
          title="What clients say"
          titleDim="about Mirta massage salon"
          items={[
            {
              quote: "Mesto za stvaran utisak klijenta.",
              name: "Leah Henderson",
              role: "Regular client",
              imageSrc: "https://img.b2bpic.net/free-photo/cute-young-cozy-woman-indoor-portrait_624325-2836.jpg"
            },
            {
              quote: "Mesto za stvaran utisak klijenta.",
              name: "Jordan Carter",
              role: "Client",
              imageSrc: "https://img.b2bpic.net/free-photo/outdoor-portrait-caucasian-woman-classic-jumpsuit-with-red-lipstick-by-hammock-vacation-outside-villa-hotel-sea-side_343596-468.jpg"
            },
            {
              quote: "Mesto za stvaran utisak klijenta.",
              name: "Olivia Turner",
              role: "Regular visitor",
              imageSrc: "https://img.b2bpic.net/free-photo/portrait-smiley-woman_23-2148504855.jpg"
            }
          ]}
        />
      </div>

      <div id="faq" data-webild-section="FaqRippleAccordion" data-webild-section-id="FaqRippleAccordion-1" data-section="faq">
        <FaqRippleAccordion
          tag="Info"
          title="Frequently Asked"
          titleDim="Questions"
          description="Everything you need to know before visiting."
          primaryButton={{
            text: "Contact us",
            href: "#contact"
          }}
          items={[
            {
              title: "What should I bring?",
              description: "Nothing special. Towels and oil await you in the salon."
            },
            {
              title: "When should I arrive?",
              description: "Ten minutes before your appointment, to ensure the massage starts on time."
            },
            {
              title: "How to cancel an appointment?",
              description: "Call us at 060/123-4567 as soon as you know you cannot make it."
            },
            {
              title: "What should I tell the therapist?",
              description: "Say if you are pregnant, had a recent injury or surgery, or have a health problem. If you are not sure if massage is right for you, consult your doctor first."
            }
          ]}
        />
      </div>

      <div id="contact" data-webild-section="ContactRingForm" data-webild-section-id="ContactRingForm-1" data-section="contact">
        <ContactRingForm
          title="Book Your Session"
          titleDim="Confirmed by call or message"
          phone={{
            display: "060/123-4567",
            href: "tel:+381601234567"
          }}
          fields={[
            {
              name: "name",
              label: "Your Name",
              type: "text",
              placeholder: "Your full name"
            },
            {
              name: "phone",
              label: "Phone Number",
              type: "tel",
              placeholder: "060/123-4567"
            },
            {
              name: "service",
              label: "Massage Type",
              type: "text",
              placeholder: "Relax, Sports or Voucher"
            },
            {
              name: "date",
              label: "Preferred Day",
              type: "text",
              placeholder: "e.g. Monday"
            },
            {
              name: "time",
              label: "Preferred Time",
              type: "text",
              placeholder: "e.g. 14:00"
            }
          ]}
          buttonText="Send Inquiry"
          imageSrc="https://img.b2bpic.net/free-photo/side-view-woman-working-spa_23-2150911772.jpg"
          imageAlt="Side view woman working at a spa"
          successText="Inquiry sent. Appointment valid once confirmed."
          sendingText="Sending inquiry..."
          errorText="Failed to send. Please call 060/123-4567."
        />
      </div>
    </>
  );
}
