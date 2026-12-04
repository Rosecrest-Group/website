import Image from "next/image";
import { Building2, Check, Home as HomeIcon, KeyRound, Phone, Scale, Wrench } from "lucide-react";
import { getPageMetadata } from "@/lib/page-metadata";
import { PHONE, PHONE_HREF } from "@/lib/constants";
import PageJsonLd from "@/components/common/PageJsonLd";
import { cn } from "@/lib/utils";
import CallbackSection from "@/components/site/CallbackSection";
import TrustBadges from "@/components/site/TrustBadges";
import { ButtonLink, Eyebrow, IconTile, NavyPanel, Section, TextLink } from "@/components/site/primitives";

export const metadata = getPageMetadata("/");

// Wording from Rosecrest's staging review (Torera, 16 to 17 Nov 2026).
const LANES = [
  {
    icon: HomeIcon,
    title: "I’m buying a property",
    service: "RICS Level 1, Level 2 and Level 3 Surveys",
    text: "Understand the property’s condition, identify visible defects, and make informed decisions before you buy.",
    href: "/homebuyer",
    cta: "Choose the right survey →",
  },
  {
    icon: KeyRound,
    title: "I’m a Landlord or Property Owner",
    service: "Damp & Mould Surveys, Treatments and Property Inspections",
    text: "From identifying the causes of damp and mould to treatment and associated remedial works, we can help you address property problems and plan the next steps.",
    href: "/landlord",
    cta: "Explore Property Services →",
  },
  {
    icon: Scale,
    title: "I Need an Independent Expert",
    service: "Expert Witness & CPR Part 35 Reports",
    text: "Independent property assessments and expert reports for solicitors, landlords and other parties involved in housing disrepair claims, building defects and property disputes.",
    href: "/legal",
    cta: "Explore Expert Witness Services →",
  },
  {
    icon: Building2,
    title: "I Represent a Council or Organisation",
    service: "Property Surveys, Valuations & Building Consultancy",
    text: "Surveying and consultancy services for local authorities, housing associations, property managers and organisations, including Right to Buy valuations, property condition assessments and specialist inspections.",
    href: "/councils",
    cta: "Discuss Your Requirements →",
  },
  {
    icon: Wrench,
    title: "I Need Cleaning or Property Maintenance Services",
    service: "Cleaning, Property Maintenance & Trade Services",
    text: "Looking for help with cleaning, decorating or property maintenance? Tell us what you need and our team will discuss the available services and arrangements.",
    href: "/services#trade-services",
    cta: "Explore Trade Services →",
  },
];

const REASONS = [
  {
    title: "Professional Expertise",
    text: "Property assessments undertaken by suitably qualified and experienced surveyors, with findings supported by inspection evidence and professional judgement.",
  },
  {
    title: "Independent & Impartial Advice",
    text: "Objective assessments and reporting to help clients understand property conditions, potential defects and available next steps.",
  },
  {
    title: "Transparent Fees",
    text: "Clear quotations outlining the agreed scope of service and associated fees before an instruction is confirmed.",
  },
  {
    title: "Clear, Practical Reporting",
    text: "Structured reports explaining relevant findings, their implications and recommendations for further action where appropriate.",
  },
];

export default function Home() {
  return (
    <>
      <PageJsonLd path="/" />

      {/*
        Hero: who we are, one contact action. The text sits on solid navy and the cover photo
        from the previous site fills the right-hand side (a band under the text on phones),
        so the photo never sits behind the words.
      */}
      <section id="start" className="relative isolate overflow-hidden bg-navy-deep text-white">
        <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 hidden w-[50%] lg:block">
          <Image
            src="/assets/images/landing-hero.png"
            alt=""
            fill
            priority
            sizes="50vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-navy-deep to-transparent" />
        </div>
        {/* On desktop the hero is sized so all of it, call button included, fits the first screen. */}
        <div className="mx-auto w-full max-w-[1440px] px-gutter pb-12 pt-10 md:pb-16 md:pt-14 lg:pb-12 lg:pt-10 lg:[@media(max-height:760px)]:pb-9 lg:[@media(max-height:760px)]:pt-7">
          <div className="flex flex-col gap-[22px] lg:w-1/2 lg:gap-[18px] lg:pr-12">
            <h1 className="text-balance text-[38px] font-extrabold leading-[1.04] md:text-[clamp(38px,3.8vw,54px)] lg:[@media(max-height:760px)]:text-[clamp(38px,3.4vw,48px)]">
              Property Surveys, Expert Reports &amp; Building Services
            </h1>
            <p className="text-lg text-navy-soft md:text-xl">
              Rosecrest Group Ltd is a RICS-regulated firm providing home surveys, specialist property inspections and
              expert witness services across London and surrounding areas.
            </p>
            <p className="text-lg text-navy-soft md:text-xl">
              Our work is carried out by suitably qualified and experienced professionals, with services available to
              homeowners, landlords, legal professionals and organisations.
            </p>
            <div className="flex flex-wrap items-center gap-x-[22px] gap-y-3.5">
              <ButtonLink href={PHONE_HREF} size="lg">
                <Phone aria-hidden="true" className="h-5 w-5" />
                Call {PHONE}
              </ButtonLink>
              {/* Desktop shows the hours and a call-back button in the header, so this line is phones and tablets only. */}
              <span className="text-[15px] text-navy-soft lg:hidden">
                Mon to Fri, 8am to 5pm · or{" "}
                <a href="#callback" className="font-bold text-white underline underline-offset-4 hover:text-white">
                  request a call back
                </a>
              </span>
            </div>
          </div>
        </div>
        <div className="relative h-56 sm:h-72 lg:hidden">
          <Image
            src="/assets/images/landing-hero.png"
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-[center_40%]"
          />
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1/3 bg-linear-to-b from-navy-deep to-transparent" />
        </div>
      </section>

      {/* The selector: identify the visitor first, then route them to their own page */}
      <Section id="help" className="md:py-[72px]" innerClassName="gap-8">
        <div className="flex max-w-[760px] flex-col gap-2.5">
          <h2 className="text-[30px] font-extrabold leading-[1.1] md:text-[40px]">What do you need help with?</h2>
          <p className="text-lg text-body">
            Select the service you need or tell us about your requirements, and our team will guide you through the
            next steps.
          </p>
        </div>
        {/* Five lanes. Desktop: three across, then two wider ones. Phones and tablets as before. */}
        <div className="grid grid-cols-1 gap-[18px] sm:grid-cols-2 lg:grid-cols-6">
          {LANES.map((lane, i) => (
            <div
              key={lane.href}
              className={cn(
                "flex flex-col gap-3 rounded-[18px] border border-line bg-white p-[22px] lg:p-[26px]",
                i < 3 ? "lg:col-span-2" : "lg:col-span-3",
              )}
            >
              <IconTile>
                <lane.icon className="h-6 w-6" strokeWidth={2} />
              </IconTile>
              <h3 className="text-[22px] font-bold leading-[1.2]">{lane.title}</h3>
              <p className="text-base font-semibold">{lane.service}</p>
              <p className="text-[15px] text-body">{lane.text}</p>
              <ButtonLink href={lane.href} size="sm" className="mt-auto self-start whitespace-normal text-left">
                {lane.cta}
              </ButtonLink>
            </div>
          ))}
        </div>
        <p className="text-[15px] text-body">
          Planning work on a shared wall? See <TextLink href="/services/party-wall">party wall surveys</TextLink>.
          Looking for something else? See <TextLink href="/services">all services</TextLink>.
        </p>
        <NavyPanel
          title="Not sure which service you need?"
          text="Not every property issue is straightforward. Tell us about your situation and our team will help you identify the most appropriate service for your requirements."
          actions={
            <>
              <ButtonLink href="#callback" variant="light" size="sm">
                Request a call back
              </ButtonLink>
              <a href={PHONE_HREF} className="text-[15px] font-bold text-white no-underline hover:text-white">
                or call {PHONE}
              </a>
            </>
          }
        />
      </Section>

      {/* Trust badges and a compact why Rosecrest strip */}
      <Section tone="mist" className="md:py-16" innerClassName="gap-7">
        <div className="flex flex-col gap-2">
          <Eyebrow>Check before you work with us</Eyebrow>
          <h2 className="text-[26px] font-extrabold leading-[1.15] md:text-[32px]">Regulated and accredited</h2>
        </div>
        <div className="rounded-[18px] border border-line bg-white px-5 py-7 md:px-10">
          <TrustBadges />
        </div>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-6 p-0">
          {REASONS.map((reason) => (
            <li key={reason.title} className="flex items-start gap-3">
              <Check aria-hidden="true" className="mt-0.5 h-[22px] w-[22px] shrink-0 text-teal" strokeWidth={2.4} />
              <span className="flex flex-col gap-1">
                <b className="text-[17px]">{reason.title}</b>
                <span className="text-[15px] text-body">{reason.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <CallbackSection
        eyebrow="Request a call back"
        title="Tell Us About Your Property Enquiry"
        intro="Whether you need a property survey, specialist inspection, or independent expert report, our team can help you understand the available services and next steps. Complete the form below, and we’ll be in touch to discuss your requirements."
        formName="Homepage call back"
      />
    </>
  );
}
