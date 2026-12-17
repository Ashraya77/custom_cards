import Link from "next/link";
import {
  catalog,
  Status,
  TemplateCard,
  occasion,
} from "../../features/catalog";
export const metadata = { title: "Explore templates" };
export default async function Gallery({
  searchParams,
}: {
  searchParams: Promise<{ occasion?: string }>;
}) {
  const items = await catalog();
  const filter = (await searchParams).occasion;
  const active = filter === "birthday" || filter === "wedding" ? filter : "all";
  const visible = items?.filter(
    (t) => active === "all" || occasion(t).toLowerCase() === active,
  );
  return (
    <section className="wrap section gallery">
      <h1>
        Explore <i>templates</i>
      </h1>
      {active !== "wedding" && (
        <p>Choose any birthday design for a personal surprise or a party invitation.</p>
      )}
      <nav aria-label="Filter templates" className="filters">
        {["All", "Birthday", "Wedding"].map((label) => (
          <Link
            key={label}
            href={
              label === "All"
                ? "/templates"
                : "/templates?occasion=" + label.toLowerCase()
            }
            scroll={false}
            aria-current={active === label.toLowerCase() ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      {visible?.length ? (
        <div className="pair collection" key={active}>
          {visible.map((t) => (
            <TemplateCard key={t.id} item={t} />
          ))}
        </div>
      ) : (
        <Status failed={!items} />
      )}
    </section>
  );
}
