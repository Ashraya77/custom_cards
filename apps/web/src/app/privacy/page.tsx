import Link from "next/link";

export const metadata = { title: "Privacy" };
export default function Privacy() {
  return (
    <article className="reading">
      <h1>Privacy at Dearly</h1>
      <h2>What you share</h2>
      <p>
        We store your celebration details, messages, settings and photo
        descriptions in a database. We resize and re-encode photos without their
        original metadata and store them separately for previews and
        celebrations. Only upload photos you have permission to share.
      </p>
      <h2>Who can see it</h2>
      <p>
        Drafts require an editing credential. Published links are unlisted.
        Personalized addresses may be easier to guess. Anyone with a link
        can see the celebration, save photos or forward the link. Search engines are asked not to index personal pages. This
        does not prevent sharing.
      </p>
      <h2>On this browser</h2>
      <p>
        An editing cookie lasts 30 days. This browser stores celebration IDs and
        temporarily keeps unfinished text and your current step in the tab.
        Anyone using the same browser profile may be able to edit your work.
        Clearing cookies or changing devices can remove your ability to edit or
        delete it. There is no account recovery.
      </p>
      <h2>Removing a celebration</h2>
      <p>
        In the original browser, open{" "}
        <Link href="/manage" className="link">
          My celebrations
        </Link>
        , choose Edit or delete, then Delete celebration. For a draft, use
        Delete celebration on Review. The public link stops working and stored
        photos are queued for removal. Copies people saved and any existing
        backups may remain.
      </p>
      <p>
        To operate the service and limit abuse, the server processes IP
        addresses and records request timing, routes and status codes.
      </p>
    </article>
  );
}
