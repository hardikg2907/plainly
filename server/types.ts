import type { Progress } from "../src/account/progress-data";

export interface Session {
  sub: string;
  email: string;
  /** When this login happened, in milliseconds. A refresh of the cookie keeps it. */
  since: number;
  /** Cookies to pass on. */
  headers: Headers;
}
export interface Auth {
  handle(r: Request): Promise<Response>;
  session(r: Request): Promise<Session | null>;
  signOut(): Headers;
}
export interface Account {
  tag: string;
  version: number;
  progress: Progress;
  validFrom: number;
  made: string;
  seen: string;
  writes: { day: string; n: number };
  wrote: number;
  /** The copy that was written last. */
  turn?: number;
}
/** A copy to write together with the account, or "drop" to delete all copies. */
export type Copy = { slot: number; account: Account } | "drop";
/** What stays of a deleted account until the clean-up: no progress, no tag and no email. */
export interface Gone {
  /** Older sessions can't make a new account. */
  validFrom: number;
  /** The day of the deletion. */
  deleted: string;
  writes: Account["writes"];
}
export type Found = { account: Account; mark: string } | { account: null; gone: Gone; mark: string };
export interface Accounts {
  read(sub: string): Promise<Found | null>;
  /** Writes only when nothing changed since `mark`. `mark` null means that nothing must be there. False when it changed. */
  write(sub: string, account: Account, mark: string | null, copy?: Copy): Promise<boolean>;
  /** Puts `gone` in the place of the account and deletes its copies, in one step. False when it changed. */
  forget(sub: string, gone: Gone, mark: string): Promise<boolean>;
  /** Deletes the account or what stays of it, with the copies. False when it changed. */
  remove(sub: string, mark: string): Promise<boolean>;
  /** Accounts not seen since the day `seen`, and deletions from before the day `deleted`. */
  unused(seen: string, deleted: string, most: number): Promise<{ sub: string; mark: string }[]>;
}
/** The most bytes of the stored progress before packing. It also keeps an answer under the host's limit of 4.5 MB. */
export const MOST_TEXT = 4_000_000;
export const SLOTS = [0, 1, 2];
