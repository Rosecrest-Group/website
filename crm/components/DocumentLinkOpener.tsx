"use client";

import { useEffect } from "react";
import { api } from "@/crm/lib/api";

/** Stored document URLs look like this; the bucket is private, so they no longer open directly. */
const STORED_DOCUMENT_MARKER = "/object/public/job-documents/";

export function isStoredDocumentHref(href: string | null | undefined): href is string {
  return Boolean(href && href.includes(STORED_DOCUMENT_MARKER));
}

/** The file name at the end of a stored document URL. */
export function documentNameFromUrl(url: string): string {
  const raw = url.split("?")[0]?.split("/").pop() ?? "";
  try {
    return decodeURIComponent(raw) || "Document";
  } catch {
    return raw || "Document";
  }
}

/**
 * Opens job and lead documents anywhere in the CRM. A click on a link to a stored document asks
 * the API for a 5-minute link and opens that instead, so every existing document link (job and
 * lead pages, reports, the "Attachments" list on sent emails) keeps working without each page
 * knowing about it. The new tab opens straight away so pop-up blockers allow it.
 */
export default function DocumentLinkOpener() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.type === "click" && event.button !== 0) return;
      if (event.type === "auxclick" && event.button !== 1) return;
      const target = event.target instanceof Element ? event.target : null;
      const anchor = target?.closest("a[href]");
      const href = anchor?.getAttribute("href");
      if (!isStoredDocumentHref(href)) return;

      event.preventDefault();
      const tab = window.open("", "_blank");
      if (tab) {
        tab.opener = null;
        tab.document.title = "Opening document…";
      }
      api
        .documentLink(href)
        .then(({ url }) => {
          if (tab) tab.location.replace(url);
          else window.location.assign(url);
        })
        .catch((err: unknown) => {
          tab?.close();
          window.alert(err instanceof Error && err.message ? err.message : "This document could not be opened.");
        });
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("auxclick", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("auxclick", onClick, true);
    };
  }, []);

  return null;
}
