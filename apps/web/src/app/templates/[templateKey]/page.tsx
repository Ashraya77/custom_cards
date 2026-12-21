import {
  selected,
  Status,
  select,
  occasion,
  describe,
} from "../../../features/catalog";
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
      <Link href={"/templates/" + t.id + "/play"}
        aria-label={"Play " + t.name} className="demo sample-cover">
        <Image unoptimized width={585} height={990}
          src={"/covers/" + t.id + ".jpg"} alt="" loading="eager" />
        <span className="prompt">▶ Play sample</span>
      </Link>
      <div>
        <small>
          {occasion(t)} · {t.style}
        </small>
        <h1>{t.name}</h1>
        <p>{describe(t)}</p>
        {t.type === "BIRTHDAY" && <p className="supports">For a birthday surprise or party invitation.</p>}
        <Action href={select(t)}>Use this template</Action>
        <Link className="back" href="/templates">
          All templates
        </Link>
      </div>
    </section>
  );
}
