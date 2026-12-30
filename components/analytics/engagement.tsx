import { BarList } from "@/components/analytics/bar-list";
import type { Engagement } from "@/lib/ga-events";
import type { SearchRow, SearchTerms } from "@/lib/search-console";
import type { GrowthSummary } from "@/lib/growth";

const nf = new Intl.NumberFormat("en-US");
const card = "rounded-lg border border-border bg-foreground/[0.03] p-4";
const title = "font-display text-sm uppercase tracking-tight";

export function Actions({ e, visitors }: { e: Engagement; visitors: number }) {
  const n = (name: string) => e.events[name] ?? { count: 0, people: 0 };
  const added = Math.max(n("add_to_collection").people, n("add_to_wantlist").people);
  const steps = [
    { label: "Visited", value: visitors },
    { label: "Viewed a card", value: e.cardViewers },
    { label: "Signed up", value: n("sign_up").people },
    { label: "Added a card or want", value: added },
  ];
  const features = [
    { label: "Cards added to a collection", value: n("add_to_collection").count },
    { label: "Cards added to a want list", value: n("add_to_wantlist").count },
    { label: "Newsletter signups", value: n("newsletter_signup").count },
    { label: "Card shares", value: n("share").count },
    { label: "Progress shares", value: n("share_progress").count },
    { label: "Comparisons viewed", value: n("compare_view").count },
    { label: "Spanish page views", value: e.spanishViews },
  ];
  const pages = (events: string[]) => e.byPage.filter((r) => events.includes(r.event)).map((r) => ({ label: events.length > 1 ? `${r.event.replace("poor_", "").toUpperCase()} ${r.path}` : r.path, value: r.count }));
  return (
    <section className="mt-10" aria-label="What people do">
      <h2 className={title}>What people do</h2>
      <p className="mt-1 text-sm text-muted">Actions are counted from the day this tracking goes live.</p>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <BarList title="Funnel" valueLabel="People" rows={steps} />
        <BarList title="Features used" valueLabel="Times" rows={features} />
        <BarList title="Pages that lead to sign-ups" valueLabel="Sign-ups" mono rows={pages(["sign_up"])} />
        <BarList title="Broken links people hit" valueLabel="Times" mono rows={pages(["page_not_found"])} />
        <BarList title="Slow pages" valueLabel="Slow visits" mono rows={pages(["poor_lcp", "poor_inp", "poor_cls"])} />
      </div>
    </section>
  );
}

export function Accounts({ g }: { g: GrowthSummary }) {
  const r = g.retention;
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <BarList title="Where new accounts came from" valueLabel="Accounts" rows={g.signupSources.map((s) => ({ label: s.source, value: s.count }))} />
      <section className={card}>
        <h2 className={title}>Do they come back?</h2>
        {r.eligible === 0 ? (
          <p className="mt-3 text-sm text-muted">No accounts are a week old yet.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            <li><span className="font-data">{r.cameBack} of {r.eligible}</span> signed in or added something after their first day.</li>
            <li><span className="font-data">{r.neverAdded} of {r.eligible}</span> have never added a card or want.</li>
          </ul>
        )}
        <p className="mt-3 text-xs text-muted">Includes your own account. Someone who only browses while staying signed in isn&apos;t counted as back.</p>
      </section>
    </div>
  );
}

function SearchTable({ heading, rows, path }: { heading: string; rows: SearchRow[]; path?: boolean }) {
  return (
    <section className={card}>
      <h2 className={title}>{heading}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No data yet.</p>
      ) : (
        <table className="mt-3 w-full table-fixed text-sm">
          <thead className="font-sans text-[10px] uppercase tracking-wide text-muted">
            <tr><th className="w-1/2 text-left font-normal">{path ? "Page" : "Search"}</th><th className="text-right font-normal">Clicks</th><th className="text-right font-normal">Seen</th><th className="text-right font-normal">Position</th></tr>
          </thead>
          <tbody className="font-data">
            {rows.map((r) => {
              const label = path ? r.key.replace(/^https?:\/\/[^/]+/, "") || "/" : r.key;
              return (
                <tr key={r.key} className="border-t border-border">
                  <td className="truncate py-1.5 font-sans" title={label}>{label}</td>
                  <td className="text-right">{nf.format(r.clicks)}</td>
                  <td className="text-right">{nf.format(r.impressions)}</td>
                  <td className="text-right">{r.position.toFixed(1)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

export function GoogleSearch({ s }: { s: SearchTerms }) {
  return (
    <section className="mt-10" aria-label="Google search">
      <h2 className={title}>Google search</h2>
      {s.ok ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <SearchTable heading="What people googled" rows={s.queries} />
          <SearchTable heading="Pages Google shows" rows={s.pages} path />
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted">{s.reason}</p>
      )}
    </section>
  );
}
