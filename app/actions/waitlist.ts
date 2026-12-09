"use server";

import { z } from "zod";
import { addToWaitlist } from "@/lib/db/waitlist";

export type WaitlistState = {
  status: "idle" | "ok" | "error";
  message: string;
};

const emailSchema = z.email().max(254);

export async function joinWaitlist(
  _previous: WaitlistState,
  formData: FormData,
): Promise<WaitlistState> {
  // Hidden field that real visitors never fill in. Pretend it worked.
  if (String(formData.get("company") ?? "") !== "") {
    return { status: "ok", message: "You're on the list." };
  }

  const parsed = emailSchema.safeParse(
    String(formData.get("email") ?? "").trim().toLowerCase(),
  );
  if (!parsed.success) {
    return {
      status: "error",
      message: "That email doesn't look right. Check it and try again.",
    };
  }

  try {
    const result = await addToWaitlist(parsed.data);
    if (result === "unavailable") {
      return {
        status: "error",
        message:
          "The waitlist isn't connected on this server yet. Try again later.",
      };
    }
  } catch {
    // Log without the email address.
    console.error("waitlist: could not save signup");
    return {
      status: "error",
      message: "We couldn't save your email. Try again in a minute.",
    };
  }

  return {
    status: "ok",
    message: "You're on the list. We'll send one email when OpenDes opens.",
  };
}
