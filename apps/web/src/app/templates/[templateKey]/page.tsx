import {
  selected,
  Status,
  select,
  occasion,
  describe,
} from "../../../features/catalog";
import { Demo } from "../../../features/demo";
import { Action } from "../../../components/ui";
import Image from "next/image";
import Link from "next/link";
export default async function Preview({
  params,
}: {
  params: Promise<{ templateKey: string }>;
}) {
  const t = await selected((await params).templateKey);
  if (!t) return <Status failed />;
  return (
    <section className="wrap detail">
      {"description" in t ? (
        <Link
          href={"/templates/" + t.id + "/play"}
          className="demo sample-cover"
        >
          <Image
            unoptimized
            width={585}
            height={990}
            src={"/covers/" + t.id + ".jpg"}
            alt=""
          />
          <span className="prompt">▶ Play sample</span>
        </Link>
      ) : (
        <Demo wedding={t.type === "WEDDING"} />
      )}
      <div>
        <small>
          {occasion(t)} · {t.style}
        </small>
        <h1>{t.name}</h1>
        <p>{describe(t)}</p>
        <Link
          className="sample-link link"
          href={"/templates/" + t.id + "/play"}
        >
          Play full experience ↗
        </Link>
        <Action href={select(t)}>Use this template</Action>
        <Link className="back" href="/templates">
          All templates
        </Link>
      </div>
    </section>
  );
}
