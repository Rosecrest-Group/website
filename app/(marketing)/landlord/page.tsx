import {
  BadgeCheck,
  ClipboardCheck,
  Droplets,
  FileText,
  Gauge,
  Headset,
  House,
  PaintRoller,
  Scale,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { getPageMetadata } from "@/lib/page-metadata";
import { ARTICLE_LINKS } from "@/lib/articles";
import PageJsonLd from "@/components/common/PageJsonLd";
import CallbackSection from "@/components/site/CallbackSection";
import {
  ButtonLink,
  CheckList,
  Eyebrow,
  FaqList,
  IconTile,
  NoteStrip,
  PageHero,
  Section,
  SectionHeading,
  TextLink,
  type FaqItem,
} from "@/components/site/primitives";
import { BandPhone, FramedImage, NavyBand, TintNote } from "@/components/site/landlord-services/blocks";
import { PHONE, PHONE_HREF } from "@/lib/constants";

export const metadata = getPageMetadata("/landlord");

type LandlordService = {
  icon: LucideIcon;
  title: string;
  badge?: string;
  text: string;
  points: string[];
  /** need: the call-back option to tick when this opens the form. */
  /** Starting price line, shown under the points. */
  price?: string;
  priceNote?: string;
  primary: { label: string; href: string; filled?: boolean; need?: string };
  link?: { label: string; href: string };
};

// Wording on this page is from Rosecrest's staging review (Torera, 26 and 30 Nov 2026).
// Damp and mould survey and mould treatment come first for the January mould campaign.
const SERVICES: LandlordService[] = [
  {
    icon: Droplets,
    title: "Damp, Mould & Condensation Surveys",
    badge: "Clear Pricing",
    text: "Independent, non-invasive inspections to investigate damp, mould and condensation, identify likely causes and recommend appropriate next steps.",
    points: [
      "Suitable for tenant complaints and property condition concerns.",
      "Photographs and moisture readings where appropriate.",
      "Clear findings and recommendations.",
      "Online booking and cost calculator available.",
    ],
    price: "From £540, including VAT, subject to scope.",
    primary: { label: "Book a Damp & Mould Survey", href: "/services/damp-mould", filled: true },
    link: { label: "Find out more →", href: "/services/damp-mould" },
  },
  {
    icon: PaintRoller,
    title: "Mould Treatment & Redecoration",
    badge: "Calculate Your Treatment Cost",
    text: "Professional mould treatment for affected walls, ceilings and other suitable surfaces, with additional services available to restore damaged finishes.",
    points: ["Mould treatment.", "Stain-blocking.", "Surface preparation.", "Redecoration of affected areas."],
    price: "Mould treatment: £25 per m² + VAT (£30 per m² including VAT).",
    priceNote: "Additional works are quoted separately.",
    primary: { label: "Calculate Your Mould Treatment Cost", href: "/services/damp-mould#treatment", filled: true },
    link: { label: "Find out more →", href: "/services/damp-mould#treatment" },
  },
  {
    icon: ClipboardCheck,
    title: "Housing Health & Safety Rating System (HHSRS) Assessment",
    text: "Independent assessments to help landlords identify housing hazards, understand their severity and determine what action may be required.",
    points: [
      "Assessment of housing health and safety hazards.",
      "Identification and assessment of relevant risks.",
      "Recommendations for remedial action.",
      "Reporting to support housing compliance responsibilities.",
    ],
    primary: { label: "Discuss Your Requirements", href: "#callback", need: "HHSRS inspection" },
    link: ARTICLE_LINKS.hhsrs ? { label: "Read Our HHSRS Guide →", href: ARTICLE_LINKS.hhsrs } : undefined,
  },
  {
    icon: House,
    title: "Housing Disrepair & Property Condition Surveys",
    text: "Independent inspections to establish the condition of a property, investigate reported defects and identify necessary remedial works.",
    points: [
      "Investigation of reported defects and disrepair.",
      "Photographic evidence and professional findings.",
      "Recommendations and schedules of remedial works.",
      "Reporting to support complaint resolution and property disputes.",
    ],
    primary: { label: "Discuss Your Requirements", href: "#callback", need: "Housing disrepair survey" },
    link: { label: "Explore Housing Disrepair Surveys →", href: "/services/housing-disrepair" },
  },
  {
    icon: Scale,
    title: "Expert Witness & CPR Part 35 Reports",
    text: "Independent expert inspections and reports for landlords involved in housing disrepair claims, building defect disputes and other property-related legal matters.",
    points: [
      "CPR Part 35-compliant expert witness reports.",
      "Independent and impartial expert assessments.",
      "Single joint expert appointments.",
      "Instructions accepted from landlords and their legal representatives.",
    ],
    primary: { label: "Discuss an Expert Witness Instruction", href: "#callback", need: "CPR 35 expert witness report" },
    link: { label: "Explore Expert Witness Services →", href: "/services/cpr-35-reports" },
  },
  {
    icon: Gauge,
    title: "Energy Performance Certificates (EPCs)",
    text: "Arrange an EPC for your rental property to understand its energy performance and help meet your responsibilities as a landlord.",
    points: [
      "Assessment of the property’s energy efficiency.",
      "Recommendations for energy-saving improvements.",
      "Certificates valid for up to 10 years.",
      "Fast turnaround available.",
    ],
    // Whether £33 includes VAT is not confirmed yet (review question 2 in docs/reviews/launch-review.md).
    price: "From £33",
    primary: { label: "Request an EPC", href: "#callback", need: "Energy Performance Certificate (EPC)" },
    link: { label: "Find Out More →", href: "/services/epc" },
  },
];

const SELLING_POINTS = [
  { title: "RICS-Regulated Firm", text: "Suitably qualified and experienced professionals." },
  { title: "Clear Pricing", text: "Know the cost and scope of your service before instructing us." },
  { title: "Fast Responses", text: "Speak directly with our team, without going through a call centre." },
  {
    title: "Flexible Property Support",
    text: "One-off instructions and ongoing arrangements for landlords and property managers.",
  },
];

const FAQS: FaqItem[] = [
  {
    q: "What does a damp and mould survey involve?",
    a: (
      <>
        <p>
          Our damp, mould and condensation survey involves a visual, non-invasive inspection of accessible affected
          areas.
        </p>
        <p>
          The inspection includes photographs and, where appropriate, indicative moisture readings and thermal imaging
          where available.
        </p>
        <p>
          Your report explains the findings, identifies likely causes where supported by the evidence and recommends
          appropriate remedial action or further specialist investigation where necessary.
        </p>
        <p>
          <TextLink href="/services/damp-mould">Explore Damp, Mould &amp; Condensation Surveys →</TextLink>
        </p>
      </>
    ),
  },
  {
    q: "Does Awaab’s Law apply to private landlords?",
    a: (
      <>
        <p>As of November 2026, the specific requirements under Awaab’s Law apply to social housing in England.</p>
        <p>
          The government is preparing to extend these requirements to private rented tenancies, with a consultation
          running until 18 December 2026.
        </p>
        <p>
          In the meantime, private landlords remain responsible for meeting existing legal duties relating to repairs,
          fitness for human habitation and housing health and safety.
        </p>
        {ARTICLE_LINKS.awaabsLaw && (
          <p>
            <TextLink href={ARTICLE_LINKS.awaabsLaw}>Read Our Guide to Awaab’s Law →</TextLink>
          </p>
        )}
      </>
    ),
  },
  {
    q: "What is an HHSRS assessment?",
    a: (
      <>
        <p>
          The Housing Health and Safety Rating System (HHSRS) is a risk-based system used to assess potential health and
          safety hazards in residential properties.
        </p>
        <p>
          Our independent assessments identify relevant hazards, assess the associated risks and provide recommendations
          for addressing the issues identified.
        </p>
        <p>Landlords can use the findings to help prioritise repairs and manage their housing responsibilities.</p>
        {ARTICLE_LINKS.hhsrs && (
          <p>
            <TextLink href={ARTICLE_LINKS.hhsrs}>Read Our HHSRS Guide →</TextLink>
          </p>
        )}
      </>
    ),
  },
  {
    q: "A tenant has sent a letter of claim. What now?",
    a: (
      <>
        <p>If you’ve received a letter of claim concerning housing disrepair, seek legal advice promptly.</p>
        <p>
          Under the Pre-Action Protocol for Housing Conditions Claims in England, landlords should normally respond
          within 20 working days of receiving the letter. Urgent circumstances and other statutory obligations may
          require earlier action.
        </p>
        <p>
          An independent housing disrepair inspection can help establish the property’s condition, assess reported
          defects and identify necessary remedial works.
        </p>
        <p>Where expert evidence is required, we also provide CPR Part 35-compliant expert witness reports.</p>
        <p>
          <TextLink href="/services/housing-disrepair">Explore Housing Disrepair &amp; Expert Witness Services →</TextLink>
        </p>
      </>
    ),
  },
  {
    q: "Do I need an EPC to let a property?",
    a: (
      <>
        <p>
          Most residential properties require a valid Energy Performance Certificate (EPC) when being marketed for rent,
          unless an applicable exemption applies.
        </p>
        <p>
          An EPC is generally valid for 10 years and provides information about the property’s energy efficiency, along
          with recommendations for improvements.
        </p>
        <p>We provide EPCs from £33, with fast turnaround available.</p>
        <p>
          <TextLink href="/services/epc">Arrange an Energy Performance Certificate →</TextLink>
        </p>
      </>
    ),
  },
  {
    q: "Can you treat mould and arrange repairs as well as report?",
    a: (
      <>
        <p>
          Yes. Alongside our surveying services, we provide mould treatment and can arrange additional remedial works
          through our trusted trade network.
        </p>
        <p>
          Mould treatment costs £25 per m² + VAT (£30 per m² including VAT). Additional services, including
          stain-blocking, decorating and repairs, can be quoted separately.
        </p>
        <p>
          Where we are instructed as an expert witness, we do not quote for or carry out repairs or mould treatment at
          the property as part of, or alongside, that instruction.
        </p>
        <p className="flex flex-wrap gap-x-5 gap-y-1">
          <TextLink href="/services/damp-mould#treatment">Calculate Your Mould Treatment Cost →</TextLink>
          <TextLink href="/services#trade-services">Explore Property Maintenance &amp; Remedial Services →</TextLink>
        </p>
      </>
    ),
  },
  {
    q: "Can I book mould treatment without a survey?",
    a: (
      <>
        <p>Yes. Mould treatment is available as a separate service.</p>
        <p>
          However, if the cause of the mould is unknown, the problem keeps returning or there are signs of an underlying
          building defect, we may recommend a damp, mould and condensation survey before treatment.
        </p>
        <p>Treating visible mould alone may not prevent it from returning if the underlying cause remains unresolved.</p>
      </>
    ),
  },
  {
    q: "How long does a damp and mould survey take?",
    a: (
      <>
        <p>
          A damp, mould and condensation survey typically takes 3–4 hours, depending on the size of the property, the
          affected areas and the complexity of the issues being investigated.
        </p>
        <p>Larger or more complex properties may require additional time.</p>
      </>
    ),
  },
  {
    q: "When will I receive my damp and mould report?",
    a: (
      <>
        <p>Our standard report turnaround is 10 working days following the inspection.</p>
        <p>
          If you’re working towards a particular deadline, please let our team know before booking so we can discuss
          your requirements.
        </p>
      </>
    ),
  },
  {
    q: "Can landlords instruct you as an expert witness?",
    a: (
      <>
        <p>
          Yes. We accept instructions from landlords, tenants, solicitors and other relevant parties, subject to
          appropriate conflict-of-interest checks.
        </p>
        <p>
          Our expert witness reports comply with CPR Part 35. All expert assessments are independent and impartial,
          regardless of who instructs us.
        </p>
        <p>We also accept single joint expert appointments.</p>
      </>
    ),
  },
  {
    q: "How much does a damp and mould survey cost?",
    a: (
      <>
        <p>Our damp, mould and condensation surveys start from £540, including VAT.</p>
        <p>
          Your quotation will depend on the property and the agreed scope of the inspection. You’ll know the cost of your
          chosen service before instructing us.
        </p>
        <p>Any additional services or investigations are quoted and agreed separately. No hidden costs.</p>
      </>
    ),
  },
  {
    q: "Do you work with landlords who manage multiple properties?",
    a: (
      <>
        <p>
          Yes. We work with individual landlords, portfolio landlords, managing agents and property management
          companies.
        </p>
        <p>
          If you require regular inspections, compliance reporting, mould treatment, cleaning or property maintenance,
          contact our team to discuss an ongoing service arrangement.
        </p>
      </>
    ),
  },
  {
    q: "Which areas do you cover?",
    a: (
      <>
        <p>We provide surveying and property services across London and surrounding areas.</p>
        <p>
          Coverage may vary depending on the service you require. Check your postcode on our{" "}
          <TextLink href="/areas-we-cover">Areas We Cover</TextLink> page or{" "}
          <TextLink href="#callback">contact our team</TextLink> for further information.
        </p>
      </>
    ),
  },
];

export default function LandlordPage() {
  return (
    <>
      <PageJsonLd path="/landlord" />

      <PageHero
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Landlords and property owners" }]}
        eyebrow="Property surveys, compliance and maintenance services"
        title="Supporting Landlords & Property Owners"
        intro={
          <>
            <p>
              From damp and mould investigations to housing disrepair reports, compliance assessments and property
              maintenance, we help you identify problems, understand your responsibilities and keep your properties in
              good condition.
            </p>
            <p className="text-[17px]">
              Rosecrest Group Ltd is a RICS-regulated firm providing suitably qualified professionals across London and
              surrounding areas.
            </p>
            <p className="text-[17px]">
              Whether you’re dealing with a tenant complaint, investigating damp and mould, preparing a property for new
              tenants or responding to a housing disrepair claim, we can help.
            </p>
            <p className="text-[17px]">
              We work with private landlords, property owners, managing agents and housing providers, offering
              independent inspections, clear reports and practical property services.
            </p>
          </>
        }
        actions={
          <>
            <ButtonLink href="#callback">Discuss Your Property Requirements</ButtonLink>
            <a href={PHONE_HREF} className="text-base font-bold text-ink no-underline hover:text-teal">
              or speak directly with our team on {PHONE}
            </a>
          </>
        }
        media={
          <FramedImage
            src="/assets/images/landlord.png"
            alt="Surveyor taking moisture readings on a mouldy wall in a rented flat"
            width={1211}
            height={962}
            priority
          />
        }
      />

      {/* Four selling points under the hero */}
      <section className="border-y border-line bg-mist">
        <ul className="mx-auto m-0 grid w-full max-w-[1440px] list-none gap-6 px-gutter py-8 sm:grid-cols-2 lg:grid-cols-4">
          {SELLING_POINTS.map((point) => (
            <li key={point.title} className="flex flex-col gap-1">
              <b className="text-[17px]">{point.title}</b>
              <span className="text-[15px] text-body">{point.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <Section>
        <SectionHeading
          eyebrow="Landlord compliance, condition and disrepair reports"
          title="Services for Landlords & Property Owners"
          intro="Whether you own a single property or manage a portfolio, explore our surveying, compliance, treatment and property maintenance services below."
        />
        <div className="grid gap-[18px] md:grid-cols-2">
          {SERVICES.map((service) => (
            <div
              key={service.title}
              className="flex flex-col gap-3 rounded-[18px] border border-line bg-white p-[26px]"
            >
              <div className="flex items-start justify-between gap-3">
                <IconTile>
                  <service.icon className="h-6 w-6" strokeWidth={2} />
                </IconTile>
                {service.badge && (
                  <span className="rounded-full border border-line bg-white px-3 py-1.5 text-center text-[13px] font-bold">
                    {service.badge}
                  </span>
                )}
              </div>
              <h3 className="text-[21px] font-bold leading-[1.25]">{service.title}</h3>
              <p className="text-[15px] text-body">{service.text}</p>
              <CheckList items={service.points} size="sm" className="gap-2" />
              {service.price && (
                <div className="flex flex-col gap-0.5">
                  <b className="text-[17px]">{service.price}</b>
                  {service.priceNote && <span className="text-[14px] text-muted-ink">{service.priceNote}</span>}
                </div>
              )}
              <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-1.5">
                <ButtonLink
                  href={service.primary.href}
                  data-need={service.primary.need}
                  variant={service.primary.filled ? "primary" : "outline"}
                  size="sm"
                  className={service.primary.filled ? undefined : "border-2 border-line-strong"}
                >
                  {service.primary.label}
                </ButtonLink>
                {service.link && (
                  <TextLink href={service.link.href} className="text-[15px]">
                    {service.link.label}
                  </TextLink>
                )}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section tone="mist">
        <div className="flex max-w-[820px] flex-col gap-[18px]">
          <Eyebrow>Repairs and trade services for landlords</Eyebrow>
          <h2 className="text-[30px] font-extrabold leading-[1.08] md:text-[40px]">
            Property Maintenance, Cleaning &amp; Remedial Works
          </h2>
          <p className="text-lg text-body">
            Whether you’re preparing a property for new tenants, addressing maintenance issues or arranging remedial
            works, Rosecrest can help.
          </p>
          <p className="text-[17px] text-body">Our property support services include:</p>
          <CheckList
            items={[
              "Mould treatment.",
              "Stain-blocking and decorating.",
              "Property and end-of-tenancy cleaning.",
              "Property preparation.",
              "General repairs and maintenance.",
            ]}
            size="sm"
            className="gap-2"
          />
          <p className="text-[17px] text-body">
            We can assist with one-off requirements and discuss ongoing arrangements for landlords and property
            managers.
          </p>
          <div>
            <ButtonLink href="/services#trade-services">Explore Cleaning &amp; Trade Services</ButtonLink>
          </div>
        </div>
      </Section>

      <Section>
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="flex flex-col gap-[14px]">
            <h2 className="text-[26px] font-extrabold leading-[1.1] md:text-[32px]">Independent Advice, Clear Boundaries</h2>
            <p className="text-[17px] text-body">Our inspections and reports are carried out independently and impartially.</p>
            <p className="text-[17px] text-body">
              Where we are instructed as an expert witness, we do not quote for or undertake repairs or mould treatment
              at the property as part of, or alongside, that instruction.
            </p>
            <p className="text-[17px] text-body">
              Other surveying and remedial services are separately scoped and instructed, with any potential conflicts of
              interest considered before work is accepted.
            </p>
            <TextLink href="/services/cpr-35-reports#independence">Read Our Independence Policy →</TextLink>
          </div>
          <div className="flex flex-col gap-[14px] rounded-[18px] border border-line bg-mist p-[26px]">
            <h2 className="text-[26px] font-extrabold leading-[1.1] md:text-[32px]">Manage Multiple Properties?</h2>
            <p className="text-[17px] text-body">
              If you’re a landlord with a property portfolio, a managing agent or a property management company, speak to
              us about ongoing support.
            </p>
            <p className="text-[17px] text-body">
              We can discuss arrangements for regular inspections, damp and mould investigations, housing disrepair
              reports, EPCs, cleaning and property maintenance.
            </p>
            <p className="text-[17px] text-body">
              Whether you need occasional support or a reliable point of contact for recurring instructions, we’ll work
              with you to understand your requirements.
            </p>
            {/* The review suggests a form asking how many properties and which services (review question 6). */}
            <div>
              <ButtonLink href="#callback">Discuss an Ongoing Service Arrangement</ButtonLink>
            </div>
          </div>
        </div>
      </Section>

      {/* Review again after the consultation closes on 18 December 2026 (review reminder 9). */}
      <Section tone="mist">
        <TintNote title="Awaab’s Law: What Landlords Need to Know">
          <p>
            <em>Updated November 2026</em>
          </p>
          <p>
            Awaab’s Law currently places specific requirements on social landlords in England when investigating and
            addressing housing hazards.
          </p>
          <p>
            The government is preparing to extend these requirements to the private rented sector under the Renters’
            Rights Act 2025. A consultation opened on 9 October 2026 and closes on 18 December 2026. Implementation
            dates for private landlords are yet to be confirmed.
          </p>
          <p>
            Private landlords must continue to meet their existing responsibilities relating to repairs, fitness for
            human habitation and housing health and safety standards.
          </p>
          <p>
            Our independent inspections and reports can help you identify property condition issues and understand what
            action may be required.
          </p>
          {ARTICLE_LINKS.awaabsLaw && (
            <p>
              <TextLink href={ARTICLE_LINKS.awaabsLaw}>Read Our Guide to Awaab’s Law →</TextLink>
            </p>
          )}
          <p className="text-[14px] text-muted-ink">
            This information is provided as general guidance and does not constitute legal advice.
          </p>
        </TintNote>
      </Section>

      <Section>
        <SectionHeading
          title="Frequently Asked Questions"
          intro="Common questions about property inspections, landlord responsibilities, mould treatment and remedial services."
        />
        <FaqList items={FAQS} />
      </Section>

      <NavyBand
        title="How Can We Help With Your Property?"
        text="Whether you need an inspection, independent report, mould treatment or ongoing property support, speak directly with our team. We’re here to answer your questions, explain the available services and help you get things arranged quickly."
        actions={
          <>
            <ButtonLink href="#callback" variant="light">
              Discuss Your Requirements
            </ButtonLink>
            <BandPhone />
          </>
        }
        pills={[
          { icon: BadgeCheck, label: "RICS-Regulated Firm" },
          { icon: FileText, label: "Independent & Impartial Reporting" },
          { icon: Zap, label: "Fast Responses" },
          { icon: Headset, label: "No Call Centres" },
        ]}
      />

      <NoteStrip>
        Looking for a different service? <TextLink href="/services">View all property services</TextLink>
      </NoteStrip>

      <CallbackSection
        formName="Landlords page call back"
        detailsLabel="Tell us what you need help with"
        detailsPlaceholder="For example: A tenant has reported recurring mould, I’ve received a housing disrepair claim, or I need ongoing maintenance support for my rental properties."
      />
    </>
  );
}
