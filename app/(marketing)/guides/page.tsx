import JsonLd from "@/components/common/JsonLd";
import PageJsonLd from "@/components/common/PageJsonLd";
import CallbackSection from "@/components/site/CallbackSection";
import { PageHero, Section, TextLink } from "@/components/site/primitives";
import { StoryCard } from "@/components/site/articles/ArticleParts";
import { GUIDE_CARDS } from "@/components/site/articles/guide-cards";
import { getPageMetadata } from "@/lib/page-metadata";
import { buildItemList } from "@/lib/schema";

export const metadata = getPageMetadata("/guides");

// The survey guides only, with the heading and intro the old site used. Blog articles are
// listed on /blog alone, so the two index pages don't repeat each other.
export default function GuidesPage() {
  return (
    <>
      <PageJsonLd path="/guides" />
      <JsonLd
        id="guides"
        data={buildItemList({
          path: "/guides",
          name: "Property survey guides",
          items: GUIDE_CARDS.map((guide) => ({ name: guide.title, url: guide.href })),
        })}
      />

      <PageHero
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Guides" }]}
        title="Which survey do I need?"
        intro={
          <p>
            Plain-English comparisons from our surveyors, so you can choose the right survey, report or inspection.
          </p>
        }
        className="[&>div]:pb-12 md:[&>div]:pb-[72px]"
      />

      <Section tone="mist">
        <div className="grid gap-[18px] md:grid-cols-2 lg:grid-cols-3">
          {GUIDE_CARDS.map((guide) => (
            <StoryCard
              key={guide.href}
              href={guide.href}
              meta={guide.label}
              title={guide.title}
              text={guide.blurb}
              cta="Read the guide →"
            />
          ))}
        </div>
        <p className="text-lg text-body">
          Looking for property advice and industry updates? <TextLink href="/blog">See News &amp; Insights →</TextLink>
        </p>
      </Section>

      <CallbackSection formName="Guides page call back" />
    </>
  );
}
