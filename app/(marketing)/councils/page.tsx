import {
  Building,
  Droplet,
  FileText,
  Home as HomeIcon,
  Scale,
  Search,
  ShieldCheck,
  TriangleAlert,
  Users,
  Wrench,
} from "lucide-react";
import { getPageMetadata } from "@/lib/page-metadata";
import { ARTICLE_LINKS } from "@/lib/articles";
import { buildFAQPage } from "@/lib/schema";
import { EMAIL_HREF, PHONE, PHONE_HREF } from "@/lib/constants";
import JsonLd from "@/components/common/JsonLd";
import PageJsonLd from "@/components/common/PageJsonLd";
import CallbackSection from "@/components/site/CallbackSection";
import {
  BadgeTile,
  FeatureCard,
  FramedPhoto,
  HeroPills,
  NavyBand,
  type PageFaq,
  TintNote,
  toFaqList,
  toFaqSchema,
} from "@/components/site/professional/parts";
import {
  ButtonLink,
  buttonClass,
  CheckList,
  FaqList,
  NoteStrip,
  PageHero,
  Section,
  SectionHeading,
  SmartLink,
  TextLink,
} from "@/components/site/primitives";
import { cn } from "@/lib/utils";

export const metadata = getPageMetadata("/councils");

const CASE_STUDIES = [
  {
    title:
      "Delivering Complex Damp & Mould Remediation and Kitchen/Bathroom Upgrades Within Local Authority Basket Rates",
    rows: [
      ["Client", "Local Authority Housing Department"],
      ["Properties", "Multiple occupied residential dwellings"],
      ["Services Provided", "Damp & mould investigation, kitchen/bathroom replacement, ventilation upgrades"],
      ["Key Outcome", "Resolution of disrepair complaints and 99.9% tenant satisfaction"],
    ],
  },
  // The district council stock condition case study (1,200 council-owned homes) was removed
  // in November 2026: Rosecrest has not verified it. Reinstate only once Venesha confirms the
  // project and the client's permission to publish it.
  {
    title: "Fire Safety & Building Compliance Review Across High-Rise Portfolio",
    rows: [
      ["Client", "Social Housing Provider"],
      ["Properties", "28 high-rise residential blocks"],
      ["Services Provided", "Fire risk assessments, building safety evaluations, remediation prioritisation"],
      ["Key Outcome", "Full compliance with updated regulatory guidance and clear action plan for resident safety"],
    ],
  },
];

// Wording on this page is from Rosecrest's staging review (Torera, 30 Nov to 1 Dec 2026).
const EXPERTISE = [
  {
    icon: Droplet,
    title: "Damp, Mould & Condensation Investigations",
    text: "Independent inspections to assess damp, mould and condensation, identify likely causes where supported by the findings and recommend appropriate remedial action or further investigation.",
    link: { href: "/services/damp-mould", label: "Explore Damp, Mould & Condensation Surveys →" },
  },
  {
    icon: FileText,
    title: "Housing Condition Assessments",
    text: "Independent assessments of property condition, reported defects and repair requirements to support housing management, maintenance planning and property improvement programmes.",
  },
  {
    icon: TriangleAlert,
    title: "HHSRS & Housing Hazard Assessments",
    text: "Assessment of relevant housing health and safety hazards, with clear reporting on identified risks and recommendations for remedial action.",
    link: ARTICLE_LINKS.hhsrs ? { href: ARTICLE_LINKS.hhsrs, label: "Read Our HHSRS Guide →" } : undefined,
  },
  {
    icon: Users,
    title: "Tenant Complaints & Housing Disrepair",
    text: "Independent inspections and evidence-based reporting to help housing providers investigate tenant complaints, assess reported defects and identify necessary remedial works.",
    link: { href: "/services/housing-disrepair", label: "Explore Housing Disrepair Services →" },
  },
];

const COMPLIANCE_POINTS = [
  "Photographic evidence and documented observations.",
  "Clear assessment of identified defects and hazards.",
  "Recommendations for repairs and further investigation.",
  "Consistent reporting across agreed inspection programmes.",
  "Defined inspection scopes and reporting requirements.",
];

const COMPLIANCE_PACK: { title: string; text: React.ReactNode }[] = [
  {
    title: "RICS-Regulated Firm",
    text: "Rosecrest Group Ltd is regulated by RICS and operates in accordance with its applicable professional requirements.",
  },
  {
    title: "Constructionline Gold Member",
    text: "Verified supplier information supporting procurement and pre-qualification assessments.",
  },
  { title: "SafeContractor approved", text: "Health and safety accreditation through Alcumus." },
  { title: "Professional indemnity", text: "Professional indemnity insurance in place." },
  {
    title: "Public and employer’s liability",
    text: "Public liability and employer’s liability insurance in place.",
  },
  {
    title: "Risk Assessments & Method Statements (RAMS)",
    text: "Relevant risk assessments and method statements are prepared and issued before attendance, in accordance with the agreed scope of work and site requirements.",
  },
  {
    title: "Company Policies",
    text: "Company policies covering health and safety, data protection, environmental responsibilities, equality and diversity are available as part of our supplier compliance documentation.",
  },
  {
    title: "Professional Memberships",
    text: "Our professionals hold relevant industry memberships, including the Institute of Party Wall Surveyors (IPWS), Chartered Association of Building Engineers (CABE) and Residential Property Surveyors Association (RPSA).",
  },
  {
    title: "Complaints Handling & Independent Redress",
    text: (
      <>
        We maintain a published <TextLink href="/complaints-procedure">complaints handling procedure</TextLink>, with
        access to independent redress through CEDR where applicable.
      </>
    ),
  },
];

const ASSET_SUPPORT = [
  {
    icon: Building,
    title: "Portfolio Inspections",
    text: "Coordinated inspection programmes across multiple properties, with agreed inspection requirements, consistent assessment methods and reporting formats to support housing management and maintenance planning.",
  },
  {
    icon: HomeIcon,
    title: "Stock Condition Surveys",
    text: "Systematic assessments of housing stock to identify property condition, component condition, repair requirements and future maintenance needs within the agreed survey scope. Our reporting supports asset management, planned maintenance and investment decisions.",
    link: { href: "/services/stock-condition", label: "Explore Stock Condition Surveys →" },
  },
  {
    icon: Wrench,
    title: "Housing Improvement & Programme Support",
    text: "Technical consultancy to support housing improvement programmes, remedial works, planned maintenance and capital investment planning.",
  },
];

const LEGAL_SUPPORT = [
  {
    icon: Scale,
    title: "Housing Disrepair Expert Reports",
    text: "Independent assessments of reported defects, property condition, likely causes and necessary remedial works to support housing disrepair matters and property-related proceedings.",
  },
  {
    icon: FileText,
    title: "CPR Part 35 Expert Witness Reports",
    text: "Independent and impartial expert reports prepared in accordance with CPR Part 35 and applicable professional requirements. Single joint expert appointments are also considered.",
    link: { href: "/services/cpr-35-reports", label: "Explore CPR Part 35 Expert Witness Services →" },
  },
  {
    icon: Search,
    title: "Independent expert advice",
    text: "Professional opinion and technical consultancy on building condition and defects.",
  },
];

const MOULD_SERVICES = [
  "Mould treatment.",
  "Stain-blocking.",
  "Surface preparation and redecoration.",
  "Associated repairs and maintenance through our trade network.",
];

const RIGHT_TO_BUY_POINTS = [
  "Individual Right to Buy valuation instructions.",
  "Multiple-property valuation requirements.",
  "External valuer and supplier panel opportunities.",
  "Agreed reporting requirements and turnaround times.",
  "Ongoing valuation service arrangements.",
];

// The review asks for this list to be matched against what Rosecrest delivers (review question 13).
const PROPERTY_SUPPORT = [
  "Property cleaning.",
  "End-of-tenancy and void property preparation.",
  "Mould treatment.",
  "Stain-blocking and decorating.",
  "General repairs and maintenance.",
  "Associated specialist trade services through our trade network.",
];

const SUPPLIER_POINTS = [
  "Approved supplier appointments.",
  "Surveyor and valuer panel opportunities.",
  "Tender and framework opportunities.",
  "Individual and recurring instructions.",
  "Multi-property inspection programmes.",
  "Ongoing service agreements.",
];

const FAQS: PageFaq[] = [
  {
    question: "Does Awaab’s Law apply to councils and housing associations?",
    answer:
      "Yes. It applies to social landlords, and has covered damp and mould and all emergency hazards since 27 October 2025. Phase 2 is due on 30 November 2026, subject to Parliament.",
    content: (
      <>
        Yes. It applies to social landlords, and has covered damp and mould and all emergency hazards since 27
        October 2025. Phase 2 is due on 30 November 2026, subject to Parliament.
        {ARTICLE_LINKS.awaabsLaw && (
          <>
            {" "}
            <TextLink href={ARTICLE_LINKS.awaabsLaw}>Awaab’s Law explained →</TextLink>
          </>
        )}
      </>
    ),
  },
  {
    question: "Do you carry out HHSRS inspections?",
    answer: "Yes. HHSRS and regulatory compliance inspections, with clear reporting on the hazards found.",
    content: (
      <>
        Yes. HHSRS and regulatory compliance inspections, with clear reporting on the hazards found.
        {ARTICLE_LINKS.hhsrs && (
          <>
            {" "}
            <TextLink href={ARTICLE_LINKS.hhsrs}>HHSRS guide →</TextLink>
          </>
        )}
      </>
    ),
  },
  {
    question: "Can you survey a whole housing portfolio?",
    answer:
      "Yes. Coordinated inspection programmes and stock condition surveys across multiple properties, using a consistent methodology and reporting standard.",
    content: (
      <>
        Yes. Coordinated inspection programmes and stock condition surveys across multiple properties, using a
        consistent methodology and reporting standard.{" "}
        <TextLink href="/services/stock-condition">Stock condition surveys →</TextLink>
      </>
    ),
  },
  {
    question: "Do you provide insurance and accreditation documents for procurement?",
    answer:
      "Yes. We hold RICS regulation, Constructionline Gold and SafeContractor approval, with professional indemnity insurance in place. Our compliance pack has copies of the certificates, insurance schedules, RAMS summary and policies in one PDF.",
    content: (
      <>
        Yes. We hold RICS regulation, Constructionline Gold and SafeContractor approval, with professional indemnity
        insurance in place. Our compliance pack has copies of the certificates, insurance schedules, RAMS summary and
        policies in one PDF. <TextLink href="#compliance">Compliance documents →</TextLink>
      </>
    ),
  },
  {
    question: "What does it mean to be a RICS-regulated firm?",
    answer:
      "A RICS-regulated firm is registered for regulation by RICS and must follow its rules of conduct for firms, which include having a complaints handling procedure and appropriate professional indemnity insurance.",
  },
  {
    question: "How do we raise a complaint?",
    answer:
      "Follow our published complaints procedure. If you are not satisfied with our final response, you can refer the matter to our independent redress provider, CEDR.",
    content: (
      <>
        Follow our <TextLink href="/complaints-procedure">published complaints procedure</TextLink>. If you are not
        satisfied with our final response, you can refer the matter to our independent redress provider, CEDR.
      </>
    ),
  },
];

export default function CouncilsPage() {
  return (
    <>
      <PageJsonLd path="/councils" />
      <JsonLd data={buildFAQPage(toFaqSchema(FAQS))} id="councils-faq" />

      <PageHero
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Councils and organisations" }]}
        eyebrow="Surveying, valuation and property services for the public and social housing sectors"
        title="Supporting Councils, Housing Associations & Organisations"
        intro={
          <>
            <p>
              Independent surveys, valuations, expert reporting and property services to support housing standards,
              asset management and the delivery of housing programmes.
            </p>
            <p className="text-[17px]">
              Rosecrest Group Ltd is a RICS-regulated firm providing suitably qualified and experienced professionals
              across London and surrounding areas.
            </p>
            <p className="text-[17px]">
              We support councils, housing associations and other organisations with property surveys, valuations,
              housing condition assessments, expert reporting and remedial services.
            </p>
            <p className="text-[17px]">
              From individual property instructions to coordinated inspection programmes and ongoing service
              arrangements, we work with housing, asset management and procurement teams to understand their
              requirements and deliver services within an agreed scope.
            </p>
          </>
        }
        media={
          <FramedPhoto
            src="/assets/images/storey.png"
            alt="Council-owned high-rise residential block"
            className="md:h-[460px]"
            crop={1.35}
            origin="50% 35%"
            priority
          />
        }
      >
        <HeroPills
          items={[
            "RICS-Regulated Firm",
            "Professional Indemnity Insured",
            "Constructionline Gold",
            "SafeContractor Approved",
            "Supplier Compliance Documents Available",
          ]}
        />
        <div className="flex flex-wrap items-center gap-3.5">
          <ButtonLink href="#callback">Discuss Your Organisation’s Requirements</ButtonLink>
          <ButtonLink href="#compliance-pack" variant="outline" className="border-2 border-line-strong">
            Request Our Compliance Pack →
          </ButtonLink>
        </div>
        <p className="text-[15px] text-body">
          Alternatively, contact our team on{" "}
          <a href={PHONE_HREF} className="whitespace-nowrap font-bold text-ink no-underline hover:text-teal">
            {PHONE}
          </a>
          .
        </p>
      </PageHero>

      <Section>
        <SectionHeading
          eyebrow="Case studies"
          title="Relevant Project Experience"
          intro="Explore examples of our experience supporting housing inspections, property improvements, remedial works and housing management programmes."
        />
        <div className="grid gap-[18px] md:grid-cols-2 lg:grid-cols-3">
          {CASE_STUDIES.map((study) => (
            <article
              key={study.title}
              className="flex flex-col gap-3 rounded-[18px] border border-line bg-white p-[26px]"
            >
              <h3 className="font-display text-xl font-bold leading-[1.3]">{study.title}</h3>
              <span className="text-[13px] font-extrabold uppercase tracking-[0.08em] text-teal">
                Project Snapshot
              </span>
              <dl className="m-0 flex flex-col gap-3">
                {study.rows.map(([label, value]) => (
                  <div key={label} className="flex flex-col gap-0.5 border-t border-line pt-2.5">
                    <dt className="text-[13px] font-bold uppercase tracking-[0.04em] text-muted-ink">{label}</dt>
                    <dd className="m-0 text-[15px] text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
        <p className="text-center text-[17px] font-bold text-body">
          Trusted by councils, housing associations and public sector organisations
        </p>
      </Section>

      <Section tone="mist">
        <SectionHeading
          eyebrow="Damp and mould surveys for social housing"
          title="Housing Standards, Damp & Mould Services"
          intro="We support councils and housing providers with independent investigations, housing condition assessments and reporting to help identify hazards, investigate tenant complaints and inform remedial action. Services are available for individual properties and coordinated inspection programmes."
        />
        <div className="grid gap-[18px] md:grid-cols-2 lg:grid-cols-4">
          {EXPERTISE.map((item) => (
            <FeatureCard key={item.title} icon={item.icon} title={item.title} text={item.text} link={item.link} />
          ))}
        </div>
        <TintNote title="Supporting Social Landlords With Awaab’s Law">
          <p>
            Awaab’s Law requires social landlords in England to investigate and address prescribed housing hazards
            within statutory timescales.
          </p>
          <p>
            Phase 1 came into force on 27 October 2025, covering significant damp and mould hazards and emergency hazards
            within the scope of the regulations.
          </p>
          <p>
            Phase 2 came into force on 30 November 2026, extending requirements to further significant hazards,
            including excess cold, excess heat, falls, structural collapse, electrical hazards, fire and explosions, and
            domestic hygiene.
          </p>
          <p>
            Rosecrest provides independent property inspections, documented findings, housing hazard assessments and
            recommendations for remedial action to support housing providers in managing their responsibilities.
          </p>
          <p>Inspection availability, reporting requirements and applicable deadlines should be agreed at the point of instruction.</p>
          <p className="flex flex-wrap gap-x-5 gap-y-1">
            {ARTICLE_LINKS.awaabsLaw && (
              <TextLink href={ARTICLE_LINKS.awaabsLaw}>Read Our Guide to Awaab’s Law →</TextLink>
            )}
            <TextLink href="#callback">Discuss Your Inspection Requirements →</TextLink>
          </p>
        </TintNote>
      </Section>

      <Section>
        <div className="flex max-w-[860px] flex-col gap-[18px]">
          <SectionHeading
            title="Mould Treatment & Remedial Services"
            intro="We support councils and housing providers with mould treatment and associated remedial works across individual properties and housing portfolios."
          />
          <p className="text-[17px] text-body">Our services include:</p>
          <CheckList items={MOULD_SERVICES} size="sm" className="gap-2" />
          <p className="text-[17px] text-body">
            We can discuss individual property requirements, coordinated treatment programmes and ongoing service
            arrangements.
          </p>
          <p className="text-[17px] text-body">
            Where the underlying cause of damp or mould remains unresolved, further investigation or remedial works may
            be recommended.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <ButtonLink href="#callback" data-need="Mould treatment">
              Discuss a Mould Treatment Programme
            </ButtonLink>
            <TextLink href="/services/damp-mould#treatment">Explore Mould Treatment Services →</TextLink>
          </div>
        </div>
      </Section>

      <Section id="compliance">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
          <div className="flex flex-col gap-6">
            <SectionHeading
              eyebrow="Compliance and risk"
              title="Supporting Housing Compliance & Risk Management"
              intro="We provide clear, independent reporting to help housing teams identify property risks, prioritise repairs and maintain appropriate records of inspections and findings."
            />
            <CheckList items={COMPLIANCE_POINTS} className="grid gap-x-8 gap-y-3.5 sm:grid-cols-2" />
          </div>
          <FramedPhoto
            src="/assets/images/terraces.png"
            alt="Social housing blocks on a city street"
            className="md:h-[380px]"
            crop={1.3}
            origin="50% 40%"
          />
        </div>
        <div className="grid items-start gap-8 rounded-[22px] border border-line bg-mist p-6 md:p-8 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)] lg:gap-10">
          <div className="flex flex-col gap-5">
            <h3 className="text-[24px] font-extrabold leading-[1.15] md:text-[26px]">
              Accreditations and compliance pack
            </h3>
            <dl className="m-0 grid gap-x-8 gap-y-[18px] sm:grid-cols-2">
              {COMPLIANCE_PACK.map((item) => (
                <div key={item.title} className="flex flex-col gap-1">
                  <dt className="text-base font-bold text-ink">{item.title}</dt>
                  <dd className="m-0 text-[15px] text-body">{item.text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div id="compliance-pack" className="flex scroll-mt-24 flex-col gap-3.5 rounded-[18px] bg-white p-[26px] shadow-pop">
            <b className="font-display text-[21px] leading-[1.25]">Request Our Supplier Compliance Pack</b>
            <p className="text-[15px] text-body">
              Our compliance pack brings together relevant documentation to support supplier onboarding, procurement
              assessments, tenders and framework applications.
            </p>
            <p className="text-[15px] text-body">The pack includes:</p>
            <CheckList
              items={[
                "Professional accreditation certificates.",
                "Insurance schedules.",
                "RAMS summary.",
                "Relevant company policies.",
              ]}
              size="sm"
              className="gap-1.5"
            />
            <p className="text-[15px] text-body">Available in one PDF, sent directly to your email.</p>
            {/* Still an email link. The review asks for a short request form feeding the CRM (review question 12). */}
            <SmartLink
              href={`${EMAIL_HREF}?subject=Compliance%20pack%20request`}
              className={cn(buttonClass("primary"), "whitespace-normal text-center")}
            >
              Request Our Compliance Pack
            </SmartLink>
          </div>
        </div>
      </Section>

      <Section tone="mist">
        <SectionHeading
          eyebrow="Stock condition surveys and asset management"
          title="Housing Stock & Asset Management Services"
          intro="We support housing providers with property inspections, stock condition surveys and technical consultancy to inform maintenance, investment and housing improvement programmes. From individual properties to coordinated portfolio inspections, we agree the survey requirements, reporting format and delivery arrangements with your team."
        />
        <div className="grid gap-[18px] md:grid-cols-3">
          {ASSET_SUPPORT.map((item) => (
            <FeatureCard key={item.title} icon={item.icon} title={item.title} text={item.text} link={item.link} />
          ))}
        </div>
      </Section>

      <Section id="right-to-buy">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
          <div className="flex flex-col gap-[14px]">
            <SectionHeading
              title="Right to Buy Valuations"
              intro="Independent residential property valuations to support local authorities administering Right to Buy applications."
            />
            <p className="text-[17px] text-body">
              We welcome enquiries from Home Ownership, Housing Sales, Leasehold and Right to Buy teams requiring
              external valuation support.
            </p>
            <p className="text-[17px] text-body">Right to Buy valuation services are available across London boroughs.</p>
            {/* The review's "Explore Right to Buy Valuations" link waits for a dedicated page (review question 5). */}
            <div>
              <ButtonLink href="#callback">Discuss Your Right to Buy Valuation Requirements</ButtonLink>
            </div>
          </div>
          <div className="flex flex-col gap-3 rounded-[18px] border border-line bg-mist p-[26px]">
            <b className="text-[17px]">We can discuss:</b>
            <CheckList items={RIGHT_TO_BUY_POINTS} size="sm" className="gap-2" />
          </div>
        </div>
      </Section>

      <Section>
        <SectionHeading
          eyebrow="Expert witness support"
          title="Housing Disrepair & Expert Witness Services"
          intro="We provide independent inspections, expert opinions and professional reports for councils and housing organisations dealing with housing disrepair claims, property disputes and legal proceedings. We accept individual and recurring instructions, subject to the agreed scope, expert suitability and conflict-of-interest checks."
        />
        <div className="grid gap-[18px] md:grid-cols-3">
          {LEGAL_SUPPORT.map((item) => (
            <FeatureCard key={item.title} icon={item.icon} title={item.title} text={item.text} link={item.link} />
          ))}
        </div>
        <TintNote title="Independent & Impartial Expert Evidence">
          <p>Our expert witnesses owe an overriding duty to the court, regardless of who instructs them.</p>
          <p>
            When instructed as an expert witness, we do not quote for or carry out repairs, mould treatment or associated
            remedial works at the property as part of, or alongside, that instruction.
          </p>
          <p>
            <TextLink href="/services/cpr-35-reports#independence">Read Our Independence Policy →</TextLink>
          </p>
        </TintNote>
      </Section>

      <Section tone="mist">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="flex flex-col gap-[14px]">
            <h2 className="text-[26px] font-extrabold leading-[1.1] md:text-[32px]">
              Cleaning, Maintenance &amp; Property Support Services
            </h2>
            <p className="text-[17px] text-body">
              We provide and coordinate practical property services to support housing providers with property
              preparation, maintenance and remedial requirements.
            </p>
            <p className="text-[17px] text-body">Our services include:</p>
            <CheckList items={PROPERTY_SUPPORT} size="sm" className="gap-2" />
            <p className="text-[17px] text-body">
              We welcome enquiries for individual properties, multi-property requirements and ongoing service
              arrangements.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <ButtonLink href="#callback" data-need="Trade services and repairs">
                Discuss Your Property Support Requirements
              </ButtonLink>
              <TextLink href="/services#trade-services">Explore Cleaning &amp; Trade Services →</TextLink>
            </div>
          </div>
          <div className="flex flex-col gap-[14px] rounded-[18px] border border-line bg-white p-[26px]">
            <h2 className="text-[26px] font-extrabold leading-[1.1] md:text-[32px]">Work With Rosecrest</h2>
            <p className="text-[17px] text-body">
              We welcome opportunities to work with councils, housing associations and public-sector organisations
              requiring external surveying, valuation and property services.
            </p>
            <p className="text-[17px] text-body">We are available to discuss:</p>
            <CheckList items={SUPPLIER_POINTS} size="sm" className="gap-2" />
            <p className="text-[17px] text-body">
              Our professional credentials, insurance documentation and relevant company policies are available to
              support your procurement and supplier onboarding requirements.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <ButtonLink href="#callback">Discuss a Supplier Opportunity</ButtonLink>
              <TextLink href="#compliance-pack">Request Our Compliance Pack →</TextLink>
            </div>
          </div>
        </div>
      </Section>

      <Section tone="mist">
        <SectionHeading eyebrow="Accreditations" title="Professional Standards & Accreditations" />
        <div className="grid grid-cols-2 gap-[18px] md:grid-cols-4">
          <BadgeTile
            label="RICS-Regulated Firm"
            logo={{ src: "/assets/brands/rics.svg", alt: "Regulated by RICS", width: 87, height: 34 }}
          />
          <BadgeTile
            label="Constructionline Gold Member"
            logo={{
              src: "/assets/brands/constructionline.svg",
              alt: "Constructionline Gold Member",
              width: 83,
              height: 44,
            }}
          />
          <BadgeTile
            label="SafeContractor Approved"
            logo={{
              src: "/assets/brands/safecontractor.svg",
              alt: "Alcumus SafeContractor",
              width: 200,
              height: 32,
              className: "h-9 max-w-full",
            }}
          />
          <BadgeTile label="Professional Indemnity Insured" icon={ShieldCheck} />
        </div>
        <TextLink href="#compliance-pack" className="self-start text-[15px]">
          Request Our Supplier Compliance Pack →
        </TextLink>
      </Section>

      <Section>
        <SectionHeading eyebrow="Questions" title="What procurement teams ask" />
        <FaqList items={toFaqList(FAQS)} />
      </Section>

      <NavyBand
        title="Discuss your requirements"
        text="We welcome the opportunity to discuss how our services can support your organisation’s property inspection and compliance requirements."
        actions={
          <>
            <ButtonLink href="#callback" variant="light">
              Submit an enquiry
            </ButtonLink>
            <a
              href={PHONE_HREF}
              className="whitespace-nowrap font-display text-2xl font-extrabold text-white no-underline hover:text-white"
            >
              {PHONE}
            </a>
          </>
        }
      />

      <NoteStrip>
        Looking for a different service? <TextLink href="/services">View all property services</TextLink>
      </NoteStrip>

      <CallbackSection formName="Councils page call back" />
    </>
  );
}
