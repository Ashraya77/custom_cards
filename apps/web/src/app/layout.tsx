import {connection} from "next/server"
import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "@fontsource-variable/dm-sans";
import "./globals.css";
import { Navigation } from "../components/ui";
import { Movement } from "../components/movement";
export const metadata: Metadata = {
  title: { default: "Dearly — Personal celebrations", template: "%s · Dearly" },
  description:
    "Turn photographs and personal messages into animated birthday surprises, birthday party invitations and wedding invitations to share with a link.",
};
export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};
export default async function Layout({ children }: { children: React.ReactNode }) {
  await connection()
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <Movement>
          <header>
            <Navigation />
          </header>
          <main>{children}</main>
          <footer>
            <Navigation footer />
          </footer>
        </Movement>
      </body>
    </html>
  );
}
