import { guides } from "@/lib/guides";

export type GuideCard = {
  href: string;
  label: string;
  title: string;
  blurb: string;
  /** Call-back options to pre-tick on the guide page. */
  needs?: string[];
};

/** Topic label and call-back pre-selection for the data-driven guides in lib/guides.ts. */
const LIB_GUIDE_TOPICS: Record<string, { label: string; needs?: string[] }> = {
  "level-1-vs-level-2-vs-level-3-survey": { label: "RICS surveys" },
  "homebuyer-survey-vs-mortgage-valuation": { label: "RICS surveys" },
  "damp-and-mould-inspection-vs-treatment": {
    label: "Damp and mould",
    needs: ["Damp, Mould and Condensation Survey", "Mould treatment"],
  },
  "party-wall-notices-and-awards": { label: "Party wall", needs: ["Party wall"] },
  "housing-disrepair-survey-vs-hhsrs-assessment": {
    label: "Housing disrepair",
    needs: ["Housing disrepair survey", "HHSRS inspection"],
  },
};

/** Every guide, in the order the guides index lists them. */
export const GUIDE_CARDS: GuideCard[] = [
  ...guides.map((guide) => ({
    href: `/guides/${guide.slug}`,
    label: LIB_GUIDE_TOPICS[guide.slug]?.label ?? "Guide",
    title: guide.title,
    blurb: guide.description,
    needs: LIB_GUIDE_TOPICS[guide.slug]?.needs,
  })),
];
