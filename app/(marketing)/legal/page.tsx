import { BadgeCheck, BrickWall, Check, Droplet, FileText, Home as HomeIcon, Scale, ShieldCheck, Users } from "lucide-react";
import { getPageMetadata } from "@/lib/page-metadata";
import { buildFAQPage } from "@/lib/schema";
import { EMAIL, EMAIL_HREF, PHONE, PHONE_HREF } from "@/lib/constants";
import JsonLd from "@/components/common/JsonLd";
import PageJsonLd from "@/components/common/PageJsonLd";
import CallbackSection from "@/components/site/CallbackSection";
import InstructionForm from "@/components/site/professional/InstructionForm";
import {
  FeatureCard,
  FramedPhoto,
  HeroPills,
  type PageFaq,
  Testimonial,
  TintNote,
  toFaqList,
  toFaqSchema,
} from "@/components/site/professional/parts";
import {
  ButtonLink,
  Eyebrow,
  FaqList,
  NoteStrip,
  PageHero,
  Section,
  SectionHeading,
  StepNumber,
  TextLink,
} from "@/components/site/primitives";

export const metadata = getPageMetadata("/legal");

// Wording on this page is from Rosecrest's staging review (Torera, 30 Nov 2026).
const MATTERS = [
  {
    icon: FileText,
    title: "Housing Disrepair Claims",
    text: "Independent inspections and expert reports assessing property condition, reported defects, likely causes and necessary remedial works. Reports may include relevant HHSRS commentary where appropriate to the instruction.",
    link: { href: "/services/housing-disrepair", label: "Housing Disrepair Surveys →" },
  },
  {
    icon: HomeIcon,
    title: "Building Defects & Structural Concerns",
    text: "Inspection of visible cracking, movement and other signs of potential structural defects, with professional observations and recommendations for further specialist investigation where required.",
  },
  {
    icon: Droplet,
    title: "Damp & Mould Investigations",
    text: "Assessment of damp, mould and condensation issues, including visible conditions, potential contributing factors and likely causes where the findings support them.",
    link: { href: "/services/damp-mould", label: "Damp and mould surveys →" },
  },
  {
    icon: BrickWall,
    title: "Water Ingress & Building Defects",
    text: "Investigation of water penetration, leaks and building defects, with assessment of visible damage, likely causes and recommendations for remedial works or further investigation where appropriate.",
  },
  {
    icon: Scale,
    title: "Property Condition & Litigation",
    text: "Independent property condition assessments and expert reports for existing or anticipated legal proceedings, prepared in accordance with the agreed instructions and applicable professional requirements.",
    link: { href: "/services/cpr-35-reports", label: "CPR Part 35 Expert Witness Reports →" },
  },
  {
    icon: Users,
    title: "Landlord & Tenant Disputes",
    text: "Independent assessments of property condition, reported defects and repair requirements where disputes have arisen between landlords and tenants. Instructions are accepted from either party, subject to conflict-of-interest checks.",
  },
];

const CREDENTIALS = [
  {
    icon: ShieldCheck,
    title: "RICS-Regulated Firm",
    text: "Rosecrest Group Ltd is regulated by RICS and provides suitably qualified and experienced surveyors for property-related expert instructions.",
  },
  {
    icon: FileText,
    title: "CPR Part 35 Expert Reporting",
    text: "Experienced in preparing expert witness reports in accordance with CPR Part 35, Practice Direction 35 and applicable professional standards.",
    link: { href: "/services/cpr-35-reports", label: "Explore CPR Part 35 Reports →" },
  },
  {
    icon: Scale,
    title: "Professional Indemnity Cover",
    text: "Appropriate professional indemnity insurance in place for expert reporting work.",
  },
  {
    icon: Check,
    title: "Independent & Impartial Opinion",
    text: "Professional opinions based on the evidence available, independent of the interests of the instructing party.",
    link: { href: "/services/cpr-35-reports#independence", label: "Read Our Independence Policy →" },
  },
  {
    icon: BadgeCheck,
    title: "Suitably Qualified Experts",
    text: "Experts are appointed according to the nature and requirements of each instruction. Relevant qualifications, professional experience and expert CVs are available upon request.",
  },
];

const STEPS = [
  {
    title: "Initial Instruction Discussion",
    text: "We review the nature of the matter, property details, proposed scope of instruction, reporting requirements and any applicable deadlines with the instructing party.",
  },
  {
    title: "Conflict Checks & Instruction Confirmation",
    text: "We carry out conflict-of-interest checks and confirm the expert’s suitability, agreed scope, professional fees and anticipated timescales in writing before accepting the instruction.",
  },
  {
    title: "Inspection & Evidence Gathering",
    text: "Our team coordinates the inspection arrangements. The appointed expert carries out the inspection in accordance with the agreed scope, records relevant findings and photographic evidence, and considers the documentation provided where included within the instruction.",
  },
  {
    title: "Report Preparation & Issue",
    text: "The expert prepares a clear, reasoned report setting out their findings, analysis and independent professional opinion. The report undergoes our internal quality assurance process before being issued within the agreed timescale.",
  },
  {
    title: "Post-Report Support",
    text: "We remain available to discuss clarification requests and any further expert requirements. Additional services, including supplementary reports, expert discussions, joint statements and court attendance, can be arranged where required, subject to availability and separately agreed fees.",
  },
];

const LAW_FIRM_POINTS = [
  "Regular housing disrepair instructions.",
  "Agreed professional fee structures.",
  "Inspection scheduling and access coordination.",
  "Reporting requirements and agreed timescales.",
  "Dedicated points of contact.",
  "Post-report support and additional expert services.",
];

// `answer` is the plain text for the FAQPage schema; `content` is what the page shows when it differs.
const FAQS: PageFaq[] = [
  {
    question: "What should a CPR Part 35 expert witness report include?",
    answer:
      "A CPR Part 35 expert witness report should set out the expert’s relevant qualifications, material instructions, evidence considered, findings, assumptions, reasoning and independent professional opinion. It should explain any limitations or qualifications to the opinion and include the required expert declarations and statement of truth. The specific content will depend on the nature and agreed scope of the instruction.",
    blocks: true,
    content: (
      <>
        <p>
          A CPR Part 35 expert witness report should set out the expert’s relevant qualifications, material
          instructions, evidence considered, findings, assumptions, reasoning and independent professional opinion.
        </p>
        <p>
          It should explain any limitations or qualifications to the opinion and include the required expert
          declarations and statement of truth.
        </p>
        <p>The specific content will depend on the nature and agreed scope of the instruction.</p>
        <p>
          <TextLink href="/services/cpr-35-reports">Explore CPR Part 35 Expert Witness Reports →</TextLink>
        </p>
      </>
    ),
  },
  {
    question: "Do you accept Legal Aid instructions?",
    answer:
      "We consider Legal Aid-funded instructions, subject to the agreed scope, professional fees and any necessary funding approvals. Please provide details of the proposed instruction and funding arrangements so we can confirm whether we are able to assist.",
  },
  {
    question: "How do you confirm independence?",
    answer:
      "We carry out conflict-of-interest checks before accepting an expert witness instruction. The appointed expert’s overriding duty is to the court, regardless of who instructs or pays them. Their findings and opinions are based on the available evidence and remain independent and impartial.",
    blocks: true,
    content: (
      <>
        <p>We carry out conflict-of-interest checks before accepting an expert witness instruction.</p>
        <p>
          The appointed expert’s overriding duty is to the court, regardless of who instructs or pays them. Their
          findings and opinions are based on the available evidence and remain independent and impartial.
        </p>
        <p>
          <TextLink href="/services/cpr-35-reports#independence">Read Our Independence Policy →</TextLink>
        </p>
      </>
    ),
  },
  {
    question: "Will you act as single joint expert?",
    answer:
      "Yes. We accept single joint expert appointments, including jointly agreed pre-action instructions and appointments under court directions. The expert provides an independent report addressing the agreed instructions from both parties, subject to the scope of their expertise and any applicable court requirements.",
  },
  {
    question: "How fast can you inspect and report?",
    answer:
      "Inspection availability and report turnaround times depend on the location, complexity and scope of the instruction. Our team responds promptly to new enquiries and coordinates inspection arrangements with the relevant parties. If you are working towards a court deadline or other time-sensitive requirement, please let us know at the outset so we can confirm whether we can accommodate it.",
  },
  {
    question: "Which property disputes do you report on?",
    answer:
      "We provide expert reporting for housing disrepair claims, damp and mould, water ingress, building defects, structural concerns, property condition disputes and landlord and tenant matters. All instructions are considered according to the nature of the matter, the agreed scope and the appointed expert’s competence.",
  },
  {
    question: "What are your expert witness fees?",
    answer:
      "Our professional fees depend on the nature of the matter, property location, agreed scope, reporting requirements and any additional expert services required. Fees are confirmed before an instruction is accepted. Any additional work is separately agreed. For law firms requiring recurring instructions, we are happy to discuss ongoing fee arrangements.",
  },
  {
    question: "Which areas do you cover?",
    answer:
      "We accept expert witness instructions across London and surrounding areas. Instructions outside our usual coverage area can also be considered, subject to availability, location and any applicable travel costs. Contact our team with the property postcode to confirm coverage.",
  },
  {
    question: "Do you accept instructions directly from landlords and tenants?",
    answer:
      "Yes. We accept instructions from solicitors, landlords, tenants and other relevant parties, subject to the nature of the matter and appropriate conflict-of-interest checks. Our expert findings remain independent and impartial, regardless of who instructs us.",
  },
  {
    question: "What does an expert witness inspection involve?",
    answer:
      "Our standard inspections are visual and non-invasive, covering accessible areas relevant to the agreed instruction. The expert records relevant defects, observations and photographic evidence. Where appropriate, indicative moisture readings and other suitable non-invasive assessment methods may be used. Specialist testing and intrusive investigations are not included as standard. Where necessary, further specialist investigations may be recommended.",
  },
  {
    question: "Can you review previous reports and repair records?",
    answer:
      "Yes. Where relevant, the expert can consider previous inspection reports, repair records, correspondence, photographs and other documentation provided as part of the instruction. Document review requirements and any associated fees should be agreed before the instruction proceeds.",
  },
  {
    question: "Can you provide schedules of remedial works and repair cost estimates?",
    answer:
      "Yes. Where included within the agreed scope, our expert reports can provide recommendations for remedial works, schedules of repairs and estimated repair costs where appropriate. Please identify any specific reporting or costing requirements when submitting your instruction.",
  },
  {
    question: "Can you attend court or participate in expert discussions?",
    answer:
      "Yes. Additional expert services can include supplementary reports, responses to written questions, expert discussions, joint statements and court attendance. These services are subject to the applicable procedural requirements, expert availability and separately agreed professional fees.",
  },
  {
    question: "Can we obtain the expert’s CV and qualifications before instructing?",
    answer:
      "Yes. Relevant expert CVs, qualifications, professional memberships and experience can be provided upon request. We can also provide details of our professional indemnity cover where required.",
  },
  {
    question: "Do you accept regular instructions from law firms?",
    answer:
      "Yes. We work with law firms requiring both individual and recurring expert witness instructions. We are happy to discuss agreed fee structures, geographical coverage, inspection arrangements, reporting requirements and ongoing administrative support.",
    blocks: true,
    content: (
      <>
        <p>Yes. We work with law firms requiring both individual and recurring expert witness instructions.</p>
        <p>
          We are happy to discuss agreed fee structures, geographical coverage, inspection arrangements, reporting
          requirements and ongoing administrative support.
        </p>
        <p>
          <TextLink href="#law-firms">Discuss Working With Rosecrest →</TextLink>
        </p>
      </>
    ),
  },
];

const TESTIMONIAL =
  "We have consistently found Rosecrest Group Ltd’s expert reports to be professional, detailed, and highly reliable. In particular, their CPR Part 35-compliant reports and damp and mould investigations are thorough and clearly presented, making them well-suited for litigation purposes. The staff have been consistently helpful, professional, and responsive throughout our dealings, which has made the instruction process straightforward and efficient. Their reports have greatly assisted our clients in pursuing claims against their landlords by clearly identifying defects, causation, and the extent of disrepair. The findings have been instrumental in evidencing issues such as damp, mould, and structural defects, as well as ensuring that appropriate remedial work is recommended.";

export default function LegalPage() {
  return (
    <>
      <PageJsonLd path="/legal" />
      <JsonLd data={buildFAQPage(toFaqSchema(FAQS))} id="legal-faq" />

      <PageHero
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Expert Witness & Legal Instructions" }]}
        eyebrow="Expert witness surveyors covering London and surrounding areas"
        title="Independent Expert Witness & CPR Part 35 Reports"
        intro={
          <>
            <p>
              Independent property inspections and expert reporting for housing disrepair claims, building defects,
              property disputes and legal proceedings.
            </p>
            <p>We accept instructions from solicitors, landlords, tenants and other relevant parties.</p>
            <p className="text-[17px]">
              Rosecrest Group Ltd is a RICS-regulated firm providing suitably qualified and experienced surveyors for
              property-related expert witness instructions.
            </p>
            <p className="text-[17px]">
              Our inspections and reports cover housing disrepair, damp and mould, water ingress, building defects and
              property condition disputes.
            </p>
            <p className="text-[17px]">
              We provide clear, evidence-based findings, supported by photographic evidence, professional analysis and an
              impartial opinion within the agreed scope of instruction.
            </p>
            <p className="text-[17px]">
              Whether you require a one-off expert report, a single joint expert appointment or ongoing support for your
              firm’s caseload, speak directly with our team to discuss your requirements.
            </p>
          </>
        }
        media={
          <FramedPhoto
            src="/assets/images/legal-disc.png"
            alt="Moisture meter, tape measure and defect notes beside a mould-damaged wall during an expert inspection"
            className="md:h-[460px]"
            priority
          />
        }
      >
        <div className="flex flex-wrap items-center gap-3.5">
          <ButtonLink href="#instruct">Discuss an instruction</ButtonLink>
          <TextLink href="/services/cpr-35-reports" className="text-[15px]">
            Explore CPR Part 35 Expert Witness Services →
          </TextLink>
        </div>
        <p className="text-[15px] text-body">
          Alternatively, speak directly with our team on{" "}
          <a href={PHONE_HREF} className="whitespace-nowrap font-bold text-ink no-underline hover:text-teal">
            {PHONE}
          </a>
          .
        </p>
        <HeroPills
          items={[
            "CPR Part 35-Compliant Reports",
            "Independent & Impartial Experts",
            "Single Joint Expert Appointments",
            "Responsive Instruction Management",
          ]}
        />
      </PageHero>

      <Section>
        <SectionHeading
          eyebrow="Expert witness surveys for housing and property disputes"
          title="Property-Related Legal Matters We Support"
          intro="We provide independent inspections, expert opinions and professional reports across a range of housing and property-related disputes, subject to the agreed scope of instruction and the appointed expert’s competence."
        />
        <div className="grid gap-[18px] md:grid-cols-2 lg:grid-cols-3">
          {MATTERS.map((item) => (
            <FeatureCard key={item.title} icon={item.icon} title={item.title} text={item.text} link={item.link} />
          ))}
        </div>
      </Section>

      <Section tone="mist">
        <SectionHeading
          eyebrow="Credentials"
          title="Professional Standards & Credentials"
          intro="The standards and professional safeguards behind our expert reporting services."
        />
        <div className="grid gap-[18px] md:grid-cols-2 lg:grid-cols-3">
          {CREDENTIALS.map((item) => (
            <FeatureCard key={item.title} icon={item.icon} title={item.title} text={item.text} link={item.link} />
          ))}
        </div>
        <div className="grid gap-[18px] md:grid-cols-2">
          <TintNote title="Our Duty Is to the Court">
            <p>
              An expert’s overriding duty is to help the court on matters within their expertise. This duty overrides any
              obligation to the party instructing or paying the expert.
            </p>
            <p>
              Every expert witness instruction is subject to a conflict-of-interest assessment before acceptance. Our
              findings and professional opinions remain independent and impartial, regardless of who instructs us.
            </p>
          </TintNote>
          <TintNote title="Independence of Expert Witness Services">
            <p>When instructed as an expert witness, our role is to provide independent expert evidence.</p>
            <p>
              We do not quote for or carry out repairs, mould treatment or associated remedial works at the property as
              part of, or alongside, that instruction.
            </p>
            <p>
              <TextLink href="/services/cpr-35-reports#independence">Read Our Independence Policy →</TextLink>
            </p>
          </TintNote>
        </div>
      </Section>

      <Section>
        <SectionHeading
          eyebrow="How to instruct an expert witness surveyor"
          title="Our Instruction Process"
          intro="A structured approach ensuring clarity, independence and professional standards throughout"
        />
        <ol className="m-0 grid list-none gap-7 p-0 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex flex-col gap-2.5">
              <StepNumber n={i + 1} />
              <b className="text-lg text-ink">{step.title}</b>
              <span className="text-[15px] text-body">{step.text}</span>
            </li>
          ))}
        </ol>
        <TextLink href="/services/cpr-35-reports" className="self-start">
          How our CPR Part 35 expert witness reports work →
        </TextLink>
      </Section>

      <Section tone="mist">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
          <SectionHeading
            eyebrow="Legal aid"
            title="Legal Aid Instructions"
            intro="We consider Legal Aid-funded expert witness instructions, subject to the nature of the matter, agreed scope, professional fees and any necessary funding approvals. Please contact our team with the proposed instruction and funding arrangements so we can confirm whether we are able to assist."
          />
          <div className="flex lg:justify-end">
            <ButtonLink href="#instruct">Discuss a Legal Aid Instruction</ButtonLink>
          </div>
        </div>
      </Section>

      <Section id="law-firms">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
          <div className="flex flex-col gap-[14px]">
            <Eyebrow>Law firms</Eyebrow>
            <h2 className="text-[30px] font-extrabold leading-[1.08] md:text-[40px]">
              Expert Witness Services for Law Firms
            </h2>
            <p className="text-lg text-body">
              Looking for a reliable expert witness provider to support your firm’s caseload?
            </p>
            <p className="text-[17px] text-body">
              We work with solicitors and legal teams requiring independent property inspections and expert reporting,
              from individual matters to recurring instructions.
            </p>
            <p className="text-[17px] text-body">
              Speak directly with our team to discuss your firm’s requirements and how we can support your ongoing
              caseload.
            </p>
            {/* The review asks for a dedicated B2B enquiry option here (review question 10). */}
            <div>
              <ButtonLink href="#instruct">Discuss Working With Rosecrest</ButtonLink>
            </div>
          </div>
          <div className="flex flex-col gap-3 rounded-[18px] border border-line bg-mist p-[26px]">
            <b className="text-[17px]">We can discuss arrangements covering:</b>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[15px] text-body">
              {LAW_FIRM_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <Check aria-hidden="true" className="mt-0.5 h-[18px] w-[18px] shrink-0 text-teal" strokeWidth={2.4} />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section>
        <SectionHeading
          eyebrow="Testimonial"
          title="Trusted by Legal Professionals"
          intro="What our clients say about working with Rosecrest for independent property inspections and expert witness reporting."
        />
        <Testimonial quote={TESTIMONIAL} name="DIN Solicitors" />
      </Section>

      <Section tone="mist">
        <SectionHeading
          title="Frequently Asked Questions"
          intro="Answers to common questions about expert witness instructions, CPR Part 35 reports, professional fees and our instruction process."
        />
        <FaqList items={toFaqList(FAQS)} />
      </Section>

      <section id="instruct" className="scroll-mt-24 bg-navy text-white">
        <div className="mx-auto grid w-full max-w-[1440px] items-start gap-10 px-gutter py-14 md:py-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div className="flex flex-col gap-[18px]">
            <Eyebrow className="text-[#7FD8C8]">Instruct an expert</Eyebrow>
            <h2 className="text-[30px] font-extrabold leading-[1.08] md:text-[40px]">Instruct an Expert Witness</h2>
            <p className="text-lg text-navy-soft">
              Submit a new instruction or contact our team to discuss your requirements.
            </p>
            <p className="text-base text-navy-soft">
              Whether you require an individual inspection, a single joint expert appointment or ongoing support for your
              firm’s caseload, we will guide you through the instruction process.
            </p>
            <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-base text-navy-soft">
              <li>Prompt responses to new instructions.</li>
              <li>Professional fees and scope agreed in writing.</li>
              <li>Conflict-of-interest checks before acceptance.</li>
              <li>Legal Aid-funded instructions considered.</li>
              <li>Direct communication with our team.</li>
            </ul>
            <div className="flex flex-col gap-1 border-t border-[#2E4166] pt-[18px]">
              <span className="text-[13px] text-navy-text">Prefer to call or email?</span>
              <a
                href={PHONE_HREF}
                className="whitespace-nowrap font-display text-2xl font-extrabold text-white no-underline hover:text-white"
              >
                {PHONE}
              </a>
              <a href={EMAIL_HREF} className="break-all text-white no-underline hover:text-white">
                {EMAIL}
              </a>
              <span className="text-[13px] text-navy-text">Monday to Friday, 8am to 5pm.</span>
            </div>
          </div>
          <InstructionForm />
        </div>
      </section>

      <NoteStrip>
        Looking for a different service? <TextLink href="/services">View all property services</TextLink>
      </NoteStrip>

      <CallbackSection
        formName="Legal page call back"
        defaultNeeds={["CPR 35 expert witness report"]}
        detailsLabel="Tell us what you need help with"
        detailsPlaceholder="For example: We require a CPR Part 35 report for a housing disrepair claim, need a single joint expert appointment, or would like to discuss regular instructions for our law firm."
      />
    </>
  );
}
