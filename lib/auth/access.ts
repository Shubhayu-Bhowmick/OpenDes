import "server-only";
import { betaMode } from "@/lib/llm/models";
import { authEnabled } from "@/lib/auth/session";
import type { User } from "@/lib/store/users";

/*
  Who may use the builder.
  - Free beta (OPENDES_BETA=1): anyone signed in.
  - Otherwise OpenDes is waitlist-only for the public: only the emails in
    OPENDES_TEAM_EMAILS (comma-separated) can build, on the paid models.
  - Without Google sign-in configured (local development): everyone.
*/

export function teamEmails(): Set<string> {
  return new Set(
    (process.env.OPENDES_TEAM_EMAILS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

/** On the team list (only meaningful with sign-in on). Team members build without credits. */
export function isTeam(user: User | null): boolean {
  return Boolean(authEnabled() && user && teamEmails().has(user.email.toLowerCase()));
}

export function canBuild(user: User | null): boolean {
  if (!authEnabled() || betaMode()) return true;
  return Boolean(user && teamEmails().has(user.email.toLowerCase()));
}

export const NOT_OPEN_YET = "OpenDes isn't open yet. Join the waitlist and we'll email you when it is.";
