"use server";

import { z } from "zod";
import { addToWaitlist } from "@/lib/db/waitlist";
import { visitorCountry } from "@/lib/geo";

export type WaitlistState = {
  status: "idle" | "ok" | "error";
  message: string;
};

const schema = z.object({
  email: z.email().max(254),
  prompt: z.string().trim().max(2000).optional(),
  language: z.enum(["en", "hi", "both"]).optional(),
  source: z.enum(["hero", "cta", "nav"]).optional(),
});

export async function joinWaitlist(
  _previous: WaitlistState,
  formData: FormData,
): Promise<WaitlistState> {
  // Hidden field that real visitors never fill in. Pretend it worked.
  if (String(formData.get("company") ?? "") !== "") {
    return { status: "ok", message: "You're on the list." };
  }

  const prompt = String(formData.get("prompt") ?? "").trim();
  const language = String(formData.get("language") ?? "");
  const source = String(formData.get("source") ?? "");
  const parsed = schema.safeParse({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    prompt: prompt === "" ? undefined : prompt,
    language: language === "" ? undefined : language,
    source: source === "" ? undefined : source,
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "That email doesn't look right. Check it and try again.",
    };
  }

  try {
    const result = await addToWaitlist({ ...parsed.data, country: await visitorCountry() });
    if (result === "unavailable") {
      return {
        status: "error",
        message: "The waitlist isn't connected on this server yet. Try again later.",
      };
    }
  } catch {
    // Log without the email address or message.
    console.error("waitlist: could not save signup");
    return {
      status: "error",
      message: "We couldn't save your email. Try again in a minute.",
    };
  }

  return {
    status: "ok",
    message: "You're on the list. We'll build your site first, free, and email you the link.",
  };
}
