import Link from "next/link";
import type { ReactNode } from "react";
export function Heart() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 44" className="heart">
      <path
        d="M24 39C14 29-4 13 6 7C13 2 22 13 23 18C25 9 38-2 43 6C49 16 30 34 20 41"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
export function Arrow() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12h17m-7-7 7 7-7 7" />
    </svg>
  );
}
export function Action({
  href,
  children,
  secondary = false,
}: {
  href: string;
  children: ReactNode;
  secondary?: boolean;
}) {
  return (
    <Link className={secondary ? "link" : "btn"} href={href}>
      {children}
      <Arrow />
    </Link>
  );
}
export function Create() {
  return <Action href="/#occasions">Create a celebration</Action>;
}
function Logo() {
  return (
    <Link href="/" className="logo">
      Dearly
      <Heart />
    </Link>
  );
}
export function Navigation({ footer = false }: { footer?: boolean }) {
  return (
    <nav className="wrap nav" aria-label={footer ? "Footer" : "Main"}>
      <Logo />
      <Link href="/templates">Explore templates</Link>
      <Link href="/#how">How it works</Link>
      {footer&&<><Link href="/manage">My celebrations</Link><Link href="/privacy">Privacy</Link></>}
      {!footer && <Action href="/#occasions">Create</Action>}
    </nav>
  );
}
