// ─────────────────────────────────────────────────────────────
// Blog articles that site pages link to ("Read Our HHSRS Guide →",
// "Read Our Guide to Awaab’s Law →" and the related links).
//
// A link stays hidden while its value is null. When the article is
// published on the blog, set its path here (e.g. "/blog/some-slug")
// and every link to it appears, including the matching text in the
// FAQPage schema (lib/faqs.ts).
// ─────────────────────────────────────────────────────────────

export const ARTICLE_LINKS: { awaabsLaw: string | null; hhsrs: string | null } = {
  awaabsLaw: null,
  hhsrs: null,
};
