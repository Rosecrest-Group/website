import { config } from "@/config/api";
import { NextResponse } from "next/server";

const CRM_BASE = config.crmApiUrl.replace(/\/$/, "");
/** Structured CPR35 instruction: lands as a CPR35 lead with matter type and scope filled in. */
const INSTRUCTION_URL = `${CRM_BASE}/intake/leads/LEGAL_INSTRUCTION`;
/** Older CRM API without the instruction source: send it as a plain contact-form enquiry. */
const FALLBACK_URL = `${CRM_BASE}/intake/leads/WEBSITE_CONTACT_FORM`;

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = text(body.email).toLowerCase();
    const reference = `instruction-${Date.now()}-${email || "unknown"}`;
    const structured = {
      reference,
      firstName: text(body.firstName),
      lastName: text(body.lastName),
      email,
      phone: text(body.phone) || undefined,
      firm: text(body.firm),
      matterType: text(body.matterType),
      side: text(body.side),
      deadline: text(body.deadline),
      funding: text(body.funding),
      details: text(body.details),
      attribution: body.attribution,
    };

    let res = await fetch(INSTRUCTION_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(structured),
    });

    if (res.status === 400) {
      const detail = await res.text();
      if (detail.includes("UNKNOWN_SOURCE")) {
        const message = [
          `Expert witness instruction enquiry from ${structured.firm}.`,
          structured.phone ? `Phone: ${structured.phone}` : "",
          structured.matterType ? `Matter type: ${structured.matterType}` : "",
          structured.side ? `Side: ${structured.side}` : "",
          structured.deadline ? `Deadline: ${structured.deadline}` : "",
          structured.funding ? `Funding basis: ${structured.funding}` : "",
          structured.details ? `The matter in brief: ${structured.details}` : "",
        ]
          .filter(Boolean)
          .join("\n");
        res = await fetch(FALLBACK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reference,
            firstName: structured.firstName,
            lastName: structured.lastName,
            email,
            phone: structured.phone,
            message,
            marketingOptIn: true,
            attribution: body.attribution,
          }),
        });
      }
    }

    if (!res.ok) {
      console.error("Instruction intake failed", res.status, await res.text().catch(() => ""));
      return NextResponse.json({ success: false }, { status: 502 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Instruction intake error:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
