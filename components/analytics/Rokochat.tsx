"use client";

import { useEffect } from "react";

const ROKOCHAT_KEY = "rk_pk_d601068eabbe9a99d310c770d56578b3591a1a9fafa3b60d";

type RokochatFn = ((...args: unknown[]) => void) & { q?: unknown[][]; k?: string };

/**
 * Loads the Rokochat live-chat widget on the marketing site.
 * Open it from any button with `window.Rokochat?.("open")`.
 */
export default function Rokochat() {
  useEffect(() => {
    const w = window as Window & { Rokochat?: RokochatFn };
    if (w.Rokochat?.k) return;

    const queue: RokochatFn = function (...args: unknown[]) {
      (queue.q = queue.q || []).push(args);
    };
    w.Rokochat = w.Rokochat || queue;
    w.Rokochat.k = ROKOCHAT_KEY;

    const firstScript = document.getElementsByTagName("script")[0];
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://cdn.rokochat.com/w.js";
    if (firstScript?.parentNode) firstScript.parentNode.insertBefore(script, firstScript);
    else document.head.appendChild(script);
  }, []);

  return null;
}
