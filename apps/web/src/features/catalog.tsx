import { Retry } from "../components/controls";
import { api } from "../lib/api";
import { Action, Arrow } from "../components/ui";
import { Story } from "../components/art";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Template } from "@dearly/shared";

export const occasion = (t: Template) =>
  t.type === "WEDDING" ? "Wedding" : "Birthday";
export const select = (t: Template) =>
  "/create/" + occasion(t).toLowerCase() + "?template=" + t.id;
export const describe = (t: Template) =>
  "description" in t
    ? t.description
    : t.type === "WEDDING"
      ? "An invitation that unfolds to reveal your love story and wedding day details."
      : "A candlelit birthday reveal starring their favorite memories and a wish from you.";

export async function catalog() {
  return api.templates().catch(() => null);
}
export function Status({ failed = false }: { failed?: boolean }) {
  return (
    <div className="status" role="status">
      <p>
        {failed
          ? "We couldn’t load the templates."
          : "There are no templates here yet."}
      </p>
      {failed && <Retry />}
    </div>
  );
}
export async function selected(key: string) {
  const results = await catalog();
  if (!results) return null;
  const item = results.find((t) => t.id === key);
  if (!item) notFound();
  return item;
}
export async function Occasions() {
  const items = await catalog();
  if (!items?.length) return <Status failed={!items} />;
  return (
    <div className="pair">
      {items
        .filter(
          (t, i) => items.findIndex((other) => other.type === t.type) === i,
        )
        .map((t) => (
          <Link
            className={"occasion " + t.type}
            key={t.id}
            href={"/templates?occasion=" + occasion(t).toLowerCase()}
          >
            <span>
              {occasion(t)} <Arrow />
            </span>
            <Story wedding={t.type === "WEDDING"} />
          </Link>
        ))}
    </div>
  );
}
export function TemplateCard({ item }: { item: Template }) {
  const href = "/templates/" + item.id;
  const featured = ["birthday-memory-book", "wedding-bloom"].includes(item.id);
  return (
    <article className="collection-item">
      <Link
        prefetch={false}
        href={href + "/play"}
        aria-label={"Play " + item.name}
        className="poster"
      >
        <Image
          unoptimized
          width={585}
          height={990}
          src={"/covers/" + item.id + ".jpg"}
          alt=""
        />
        {featured && <span className="pick">✦ Featured</span>}
        <span className="watch" aria-hidden="true">
          ▶
        </span>
      </Link>
      <small>
        {item.style.replace(/\.$/, "").split(", ").slice(0, 2).join(" · ")}
      </small>
      <h2>{item.name}</h2>
      <div className="actions">
        <Action href={href}>Preview</Action>
        <Action secondary href={select(item)}>
          Use template
        </Action>
      </div>
    </article>
  );
}
