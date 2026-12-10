import { LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { authEnabled, currentUser } from "@/lib/auth/session";

const row = "flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px]";

/** Who's signed in, at the foot of the sidebar. Streams in after the shell. */
export async function Account() {
  if (!authEnabled()) return null;
  const user = await currentUser();
  if (!user) {
    return (
      <a href="/sign-in" className={`${row} text-fg-muted transition-colors hover:bg-white/[0.04] hover:text-fg`}>
        <span className="grid size-8 place-items-center rounded-full bg-surface-3 text-[13px] font-semibold text-fg ring-1 ring-line-strong">
          ?
        </span>
        Sign in
      </a>
    );
  }
  const initial = (user.name || user.email).trim().charAt(0).toUpperCase();
  return (
    <div className={`${row} pr-1.5`}>
      {user.picture ? (
        // Google's avatar host refuses some referrers, so no referrer is sent.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.picture} alt="" referrerPolicy="no-referrer" className="size-8 shrink-0 rounded-full ring-1 ring-line-strong" />
      ) : (
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-3 text-[13px] font-semibold text-fg ring-1 ring-line-strong">
          {initial}
        </span>
      )}
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-[14.5px] text-fg">{user.name || user.email}</span>
        <span className="block truncate text-[12.5px] text-fg-subtle">{user.email}</span>
      </span>
      <form action={signOut}>
        <button
          type="submit"
          aria-label="Sign out"
          title="Sign out"
          className="grid size-9 place-items-center rounded-full text-fg-subtle transition-colors hover:bg-white/[0.06] hover:text-fg"
        >
          <LogOut className="size-[17px]" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}

export function AccountSkeleton() {
  return (
    <div className={row} aria-hidden="true">
      <span className="size-8 animate-pulse rounded-full bg-surface-3" />
      <span className="h-3.5 w-28 animate-pulse rounded-full bg-surface-3" />
    </div>
  );
}
