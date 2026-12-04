import { getPageMetadata } from "@/lib/page-metadata";
import PageJsonLd from "@/components/common/PageJsonLd";
import CallbackSection from "@/components/site/CallbackSection";
import { ButtonLink, FaqList, PageHero, Section, SectionHeading, TextLink } from "@/components/site/primitives";
import BookingDialogButton from "@/components/site/homebuyer/BookingDialogButton";
import SampleReportsButton from "@/components/site/homebuyer/SampleReportsButton";
import TermsButton from "@/components/site/homebuyer/TermsButton";
import { SURVEY_FAQ, SurveyTrustStrip, Tick, faqItems } from "@/components/site/homebuyer/survey-sections";

// Wording on this page is from Rosecrest's staging review (Torera, 17 and 26 Nov 2026).
// Its FAQ answers differ from SURVEY_FAQ, which the survey level pages still use.
// lib/faqs.ts holds a plain-text copy of HOMEBUYER_FAQ for the FAQPage schema: change both together.

export const metadata = getPageMetadata("/homebuyer");

const STEPS = [
  {
    title: "Compare the survey levels",
    text: "Understand the differences between RICS Level 1, Level 2 and Level 3 surveys, including their scope, reporting timescales and pricing.",
  },
  {
    title: "Explore what’s included",
    text: "Review the features and limitations of each survey to understand which option may be appropriate for your property.",
  },
  {
    title: "Check availability and get your quotation",
    text: "Select your preferred survey, enter your property details and receive a quotation before proceeding with your booking.",
  },
];

const LEVELS = [
  {
    level: 1,
    badge: "Best for newer homes",
    title: "Level 1: Home Conditions Survey",
    subtitle: "A straightforward condition report for conventional properties in apparently good condition.",
    features: [
      "Ideal for new builds and standardised properties built within the last 5-10 years",
      "Perfect for obtaining a brief insight of the property condition",
      "Appropriate for unaltered and non-extended property",
      "Not suitable for older, larger or non-traditional properties",
    ],
    price: "from £280.99",
    meta: "VAT included · Report within 2 working days",
    href: "/homebuyer/survey-level-1",
  },
  {
    level: 2,
    badge: "Most common choice",
    title: "Level 2: Homebuyer Survey",
    subtitle: "A more detailed survey for conventional properties, with advice on defects, repairs and maintenance.",
    features: ["Modern / conventional properties", "Generally visual and non-invasive", "Detailed condition ratings", "Ideal for low-risk purchases"],
    price: "from £330.99",
    meta: "VAT included · Report within 3–5 working days",
    href: "/homebuyer/survey-level-2",
  },
  {
    level: 3,
    badge: "Most comprehensive",
    title: "Level 3: Building Survey",
    subtitle: "Our most comprehensive home survey, particularly suited to older, altered or more complex properties.",
    features: [
      "Older, altered or non-standard buildings",
      "More detailed assessment of construction, condition and defects",
      "More extensive advice on repairs and maintenance",
      "Repair cost estimates where applicable",
    ],
    price: "from £550.99",
    meta: "VAT included · Report within 5–7 working days",
    href: "/homebuyer/survey-level-3",
  },
];

const COMPARE: [string, string, string, string][] = [
  ["Visual property inspection", "Yes", "Yes", "More extensive"],
  ["Traffic-light condition ratings", "Yes", "Yes", "Yes"],
  ["Identification of visible defects", "Yes", "Yes", "More detailed"],
  ["Explanation of defect causes", "Limited", "Where appropriate", "In-depth"],
  ["Advice on repairs and maintenance", "Limited", "Yes", "Comprehensive"],
  ["Repair cost estimates", "No", "No", "Yes, where applicable"],
  ["Matters flagged for your legal adviser", "Yes", "Yes", "Yes"],
  ["Suitable for newer, conventional properties", "Yes", "Yes", "Yes"],
  ["Suitable for older, altered or non-standard properties", "Generally no", "Depends on condition", "Yes"],
  ["Typical inspection time", "1–2 hours", "2–3 hours", "2–3 hours"],
  ["Standard report turnaround", "2 working days", "3–5 working days", "5–7 working days"],
  ["Express 48-Hour Report", "Available", "Available", "Available"],
  ["Starting price (studio), VAT included", "£280.99", "£330.99", "£550.99"],
];

const HOMEBUYER_FAQ = [
  {
    q: "What is the difference between a Level 2 and a Level 3 survey?",
    a: (
      <>
        <p>
          A Level 2 Home Survey is generally suitable for conventional properties in reasonable condition. It identifies
          visible defects, provides condition ratings and includes advice on repairs and maintenance.
        </p>
        <p>
          A Level 3 Home Survey is more comprehensive and particularly suitable for older, extended, altered or
          non-standard properties. It provides more detailed information about the property’s construction, defects,
          potential causes, repair requirements and estimated repair costs where applicable.
        </p>
        <p>
          Both surveys are generally visual and non-invasive. Your surveyor inspects accessible areas without opening up
          the building or carrying out destructive investigations.
        </p>
      </>
    ),
  },
  {
    q: "How long does a survey take?",
    a: (
      <>
        <p>Our typical inspection times are:</p>
        <ul className="list-disc pl-5">
          <li>Level 1 Home Survey: 1–2 hours</li>
          <li>Level 2 Home Survey: 2–3 hours</li>
          <li>Level 3 Home Survey: 2–3 hours</li>
        </ul>
        <p>
          Inspection times vary depending on the property’s size, age, condition and complexity. Larger or more complex
          properties may take longer.
        </p>
      </>
    ),
  },
  {
    q: "When will I receive my report?",
    a: (
      <>
        <p>Our standard report turnaround times are:</p>
        <ul className="list-disc pl-5">
          <li>Level 1 Home Survey: 2 working days</li>
          <li>Level 2 Home Survey: 3–5 working days</li>
          <li>Level 3 Home Survey: 5–7 working days</li>
        </ul>
        <p>
          Turnaround times are calculated from the working day following your inspection, excluding weekends and bank
          holidays.
        </p>
        <p>
          Need your report sooner? Our Express 48-Hour Report option is available across all three survey levels. Simply
          select this option when checking availability and getting your fixed quote.
        </p>
      </>
    ),
  },
  SURVEY_FAQ.photos,
  {
    q: SURVEY_FAQ.vacant.q,
    a: "Yes. We survey vacant, occupied and tenanted properties. Once your booking is confirmed, our team will coordinate access with the estate agent, seller, managing agent or relevant party, subject to the necessary permissions.",
  },
  {
    q: SURVEY_FAQ.bedrooms.q,
    a: (
      <>
        <p>
          The number of bedrooms helps us determine the size of the property and calculate your survey fee, alongside its
          type, location and complexity.
        </p>
        <p>
          You’ll receive a fixed, VAT-inclusive quote before you book, so you know exactly what you’re paying. No hidden
          costs.
        </p>
      </>
    ),
  },
  {
    q: SURVEY_FAQ.advise.q,
    a: (
      <>
        <p>
          Our surveyors provide independent and impartial advice about the property’s condition, defects and potential
          repair requirements within the scope of your chosen survey.
        </p>
        <p>
          Your report will help you understand what you’re buying and what you may need to consider before committing to
          the purchase.
        </p>
        <p>
          As outlined in section 8 of our Terms of Engagement, the final decision to proceed, renegotiate or withdraw from
          the purchase remains yours.
        </p>
      </>
    ),
  },
  {
    q: "Which areas do you cover?",
    a: (
      <>
        <p>
          We carry out home surveys across all 32 London boroughs, the City of London and surrounding areas.
        </p>
        <p>
          Check your postcode on our <TextLink href="/areas-we-cover">Areas We Cover</TextLink> page or{" "}
          <TextLink href="#callback">contact our team</TextLink> to confirm availability in your area.
        </p>
      </>
    ),
  },
];

const infoCardClass = "flex flex-col gap-3 rounded-[18px] border border-line bg-white p-[26px]";
const infoLinkClass = "mt-auto self-start text-[15px] font-bold text-teal no-underline hover:text-teal-dark";

export default function Page() {
  return (
    <>
      <PageJsonLd path="/homebuyer" />

      <PageHero
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "RICS surveys" }]}
        eyebrow="RICS surveys in London"
        title="Buying a Property? Find the Right Home Survey"
        intro={
          <>
            <p>
              Understand the condition of the property before you buy. Compare our RICS Level 1, Level 2 and Level 3
              surveys to find the most appropriate option for your property and requirements.
            </p>
            <p className="text-[17px]">
              A Home survey provides an independent assessment of a property’s condition, helping you identify visible
              defects, understand potential repair and maintenance requirements, and make informed decisions before
              purchasing.
            </p>
            <p className="text-[17px]">
              Surveys are primarily visual and non-invasive, with the extent of the inspection and reporting determined
              by the survey level selected. Surveyors assess accessible areas without carrying out destructive
              investigations or opening up concealed building elements.
            </p>
          </>
        }
        actions={
          <>
            <ButtonLink href="#levels">Let’s help you choose the right survey</ButtonLink>
            <ButtonLink href="#compare" variant="outline" className="border-2 border-line-strong">
              Compare the three levels
            </ButtonLink>
          </>
        }
        media={
          <div className="flex flex-col gap-4 rounded-[22px] bg-white p-6 shadow-[0_24px_50px_-30px_rgba(15,30,56,0.4)] sm:p-[30px]">
            <span className="text-[13px] font-bold uppercase tracking-[0.06em] text-muted-ink">Choosing Your Home Survey</span>
            <b className="font-display text-2xl">Three simple steps to booking your survey</b>
            <ol className="m-0 flex list-none flex-col gap-4 p-0">
              {STEPS.map((step, i) => (
                <li key={step.title} className="flex items-start gap-3.5 border-t border-line pt-4">
                  <span
                    aria-hidden="true"
                    className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-navy font-extrabold text-white"
                  >
                    {i + 1}
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <b className="text-[17px]">{step.title}</b>
                    <span className="text-[15px] text-body">{step.text}</span>
                  </span>
                </li>
              ))}
            </ol>
            <span className="flex flex-col gap-1 rounded-xl bg-mist px-3.5 py-3 text-sm text-muted-ink">
              <b className="text-ink">Not sure which survey you need?</b>
              Our team can explain the differences between the survey levels and help you understand which may be
              appropriate for your property. The final decision on which survey to instruct remains yours.
            </span>
          </div>
        }
      >
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-base text-body">
          <Tick>
            <b className="block text-ink">Fixed Prices. No Hidden Costs.</b> Get a clear, VAT-inclusive quote before you book.
            The price you agree is the price you pay for your chosen survey, with any optional extras quoted separately.
          </Tick>
          <Tick>
            <b className="block text-ink">Book in Minutes</b> Choose your survey, enter your property details and check
            availability. Our straightforward booking process helps you get everything arranged quickly.
          </Tick>
          <Tick>
            <b className="block text-ink">Real People, Ready to Help</b> No call centres or automated runarounds. Speak
            directly with our team, who are available to answer your questions and guide you through the process.
          </Tick>
          <Tick>
            <b className="block text-ink">Qualified Surveyors, Prompt Reporting</b> Experienced surveyors providing
            professional property assessments across London and the M25, with clear reporting timescales and responsive
            communication throughout.
          </Tick>
        </ul>
      </PageHero>

      <SurveyTrustStrip />

      <Section id="levels" tone="mist">
        <SectionHeading
          eyebrow="Let’s help you choose the right survey"
          title="Compare Our Home Surveys"
          intro="Every property is different. Compare the scope, benefits and pricing of our three RICS survey levels to help you choose the appropriate assessment for your purchase."
        />
        <div className="grid gap-[18px] md:grid-cols-2 lg:grid-cols-3">
          {LEVELS.map((item) => (
            <div key={item.level} className="flex flex-col gap-3 rounded-[18px] border border-line bg-white p-[26px]">
              <span className="self-start rounded-full bg-teal-tint px-2.5 py-[5px] text-xs font-extrabold uppercase tracking-[0.04em] text-teal">
                {item.badge}
              </span>
              <h3 className="text-[22px] font-bold leading-[1.25]">{item.title}</h3>
              <p className="text-[15px] font-semibold text-ink">{item.subtitle}</p>
              <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[15px] text-body">
                {item.features.map((feature) => (
                  <Tick key={feature}>{feature}</Tick>
                ))}
              </ul>
              <div className="mt-auto flex flex-col gap-0.5 pt-1.5">
                <span className="font-display text-[26px] font-extrabold">{item.price}</span>
                <span className="text-[13px] text-muted-ink">{item.meta}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <ButtonLink href={`${item.href}#price`} size="sm">
                  Select Level {item.level} Survey
                </ButtonLink>
                <TextLink href={item.href} className="text-[15px]">
                  Read more →
                </TextLink>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="compare">
        <SectionHeading
          title="RICS Home Survey Levels 1, 2 and 3 Compared"
          intro="Compare what’s included in each home survey to help you choose the right level for your property."
        />
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[680px] border-collapse text-left text-[15px]">
            <caption className="sr-only">RICS Level 1, 2 and 3 surveys compared</caption>
            <thead>
              <tr className="bg-navy text-white">
                {["What’s included", "Level 1", "Level 2", "Level 3"].map((col) => (
                  <th key={col} scope="col" className="px-5 py-3.5 font-bold">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARE.map(([label, ...cells], r) => (
                <tr key={label} className={r % 2 === 1 ? "bg-mist-soft" : "bg-white"}>
                  <th scope="row" className="w-[34%] border-t border-line px-5 py-3.5 font-bold text-ink">
                    {label}
                  </th>
                  {cells.map((cell, c) => (
                    <td key={c} className="border-t border-line px-5 py-3.5 text-body">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid gap-[18px] md:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <b className="text-[17px]">Fixed Prices. No Hidden Costs.</b>
            <p className="text-[15px] text-body">
              All prices include VAT. Your fixed quotation is calculated based on the property’s size, type, location
              and complexity. The price agreed before booking is the price you pay for your chosen survey, with any
              optional extras clearly quoted separately.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <b className="text-[17px]">Need Your Report Sooner?</b>
            <p className="text-[15px] text-body">
              Our Express 48-Hour Report option is available across all three survey levels. Select this option when
              booking to see the applicable fee.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <b className="text-[17px]">Not Sure Which Survey to Choose?</b>
            <p className="text-[15px] text-body">
              Speak directly with our team. We’ll explain the differences between the survey levels, answer your
              questions and help you understand which option may be most appropriate for your property.
            </p>
          </div>
        </div>
        <BookingDialogButton className="inline-flex min-h-11 items-center justify-center self-start whitespace-normal rounded-xl bg-teal px-[22px] py-3 text-[16px] font-bold text-white hover:bg-teal-dark">
          Compare Surveys &amp; Check Availability →
        </BookingDialogButton>
        <p className="text-sm text-muted-ink">
          Every survey is carried out under our <TermsButton>Terms of Engagement</TermsButton>, sent to you before the
          inspection. Both Level 2 and Level 3 surveys are generally visual and non-invasive. Surveyors inspect accessible areas without opening up the building or carrying out destructive investigations. A home survey isn’t a legal investigation, but the surveyor may flag matters for your legal adviser. If you ask, we’ll explain the difference between the survey
          options. The final choice of survey rests with you.
        </p>
      </Section>

      <Section tone="mist">
        <SectionHeading title="Need more information?" />
        <div className="grid gap-[18px] md:grid-cols-3">
          <div className={infoCardClass}>
            <h3 className="text-[21px] font-bold leading-[1.25]">Sample Report Preview</h3>
            <p className="text-[15px] text-body">View examples of our survey reports</p>
            <SampleReportsButton className={infoLinkClass}>View sample report →</SampleReportsButton>
          </div>
          <div className={infoCardClass}>
            <h3 className="text-[21px] font-bold leading-[1.25]">Terms Of Engagement</h3>
            <p className="text-[15px] text-body">View our terms of engagement</p>
            <TermsButton className="mt-auto self-start text-[15px]">View terms →</TermsButton>
          </div>
          <div className={infoCardClass}>
            <h3 className="text-[21px] font-bold leading-[1.25]">Speak with our team</h3>
            <p className="text-[15px] text-body">
              For more information, talk to our trusted advisors. Mon to Fri, 8am to 5pm.
            </p>
            <a href="#callback" className={infoLinkClass}>
              Request a call back →
            </a>
          </div>
        </div>
      </Section>

      <section className="bg-navy text-white">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-8 px-gutter py-14 md:py-16">
          <h2 className="max-w-[640px] text-[28px] font-extrabold leading-[1.1] text-white md:text-4xl">
            Ready to check availability and get a fixed price?
          </h2>
          <div className="flex flex-col items-center gap-2">
            <BookingDialogButton className="inline-flex min-h-11 items-center justify-center whitespace-normal rounded-xl bg-teal px-[26px] py-[17px] text-center text-[17px] font-bold text-white hover:bg-teal-dark sm:whitespace-nowrap">
              Check Availability &amp; Fixed Price
            </BookingDialogButton>
            <span className="text-sm text-navy-text">Takes less than 60 seconds.</span>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-white">
        <p className="mx-auto w-full max-w-[1440px] px-gutter py-8 text-center text-lg text-body">
          Looking for a different service?{" "}
          <TextLink href="/services" className="underline">
            View all property services
          </TextLink>
        </p>
      </section>

      <Section tone="mist">
        <SectionHeading
          title="Frequently Asked Questions"
          intro="Have questions about choosing, booking or receiving your home survey? Find answers to our most frequently asked questions below."
        />
        <FaqList items={faqItems(HOMEBUYER_FAQ)} />
      </Section>

      <CallbackSection formName="RICS surveys page call back" />
    </>
  );
}
