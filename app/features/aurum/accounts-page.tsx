import { Icon } from "~/components/icons";
import { ButtonLink, Container, Section, cardClass, cx } from "~/components/ui";

import { CertificatesSection } from "./certificates-section";
import type { AccountPayout, AccountStatus, AurumAccount, AurumAccountsSnapshot } from "./accounts-types";

const pct = (v: number | null | undefined, digits = 2) =>
  v == null ? "—" : `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`;
const money = (v: number | null | undefined, cur: string) =>
  v == null
    ? "—"
    : new Intl.NumberFormat("en-US", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(v);
const signedMoney = (v: number | null | undefined, cur: string) => (v == null ? "—" : `${v > 0 ? "+" : ""}${money(v, cur)}`);
const tone = (v: number | null | undefined) => (v == null || v === 0 ? "text-muted" : v > 0 ? "text-gain" : "text-loss");
const dateLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const STATUS: Record<AccountStatus, { label: string; className: string }> = {
  running: { label: "live", className: "bg-gain/15 text-gain" },
  starting: { label: "starting", className: "bg-chip text-link" },
  "target reached": { label: "target reached", className: "bg-gain/15 text-gain" },
  "limit breached": { label: "limit breached", className: "bg-loss/15 text-loss" },
  closed: { label: "closed", className: "bg-chip text-muted" },
  "no data": { label: "no data", className: "bg-chip text-muted" },
};

function Bar({ value, className }: { value: number; className: string }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-border">
      <div className={cx("h-full rounded-full", className)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

function Spark({ points, payouts }: { points: { date: string; pnl_pct: number }[]; payouts?: AccountPayout[] }) {
  if (points.length < 2) return null;
  const w = 120, h = 32;
  const vals = points.map((p) => p.pnl_pct);
  const lo = Math.min(0, ...vals), hi = Math.max(0, ...vals), span = hi - lo || 1;
  const x = (i: number) => (i / (vals.length - 1)) * w;
  const y = (v: number) => h - ((v - lo) / span) * h;
  const xy = vals.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const last = vals[vals.length - 1];
  // A payout is marked on the first point at or after its date (history is sampled, not daily).
  const marks = (payouts ?? [])
    .map((p) => points.findIndex((q) => q.date >= p.date))
    .filter((i) => i >= 0);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-8 w-30 overflow-visible" role="img" aria-label={marks.length ? "Result history, payouts marked" : "Result history"}>
      <line x1="0" x2={w} y1={y(0)} y2={y(0)} className="stroke-border" strokeDasharray="2 3" />
      <polyline points={xy} fill="none" strokeWidth="2" className={last >= 0 ? "stroke-gain" : "stroke-loss"} />
      {marks.map((i) => (
        <g key={i}>
          <line x1={x(i)} x2={x(i)} y1="0" y2={h} className="stroke-accent" strokeWidth="1" strokeDasharray="2 2" />
          <circle cx={x(i)} cy={y(vals[i])} r="3.5" className="fill-accent stroke-bg" strokeWidth="1.5" />
        </g>
      ))}
    </svg>
  );
}

function AccountCard({ a }: { a: AurumAccount }) {
  const st = STATUS[a.status] ?? STATUS["no data"];
  const starting = a.status === "starting";
  return (
    <article className={cx(cardClass, "flex flex-col gap-4")}>
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-mono text-xs uppercase tracking-[0.08em] text-muted">
            {a.firm} · {a.platform} · {a.login}
          </span>
          <h3 className="m-0 text-lg font-bold">{a.program}</h3>
          <span className="text-sm text-accent">{a.ea}</span>
          <span className="text-xs text-muted">{a.variant}</span>
        </div>
        <span className={cx("shrink-0 rounded-md px-2 py-1 font-mono text-xs font-semibold", st.className)}>{st.label}</span>
      </header>

      {a.program_note && <p className="m-0 rounded-lg bg-chip px-3 py-2 text-xs text-muted">{a.program_note}</p>}

      {starting ? (
        <p className="m-0 text-sm text-muted">Aurum starts on {a.since ? dateLabel(a.since) : "the next session"}: numbers from the next update.</p>
      ) : (
        <>
          <div className="flex items-end justify-between gap-3">
            <div className="flex flex-col">
              <span className="font-mono text-xs text-muted">{a.kind === "own" ? "growth" : "result"}</span>
              <span className={cx("font-mono text-3xl font-bold", tone(a.pnl_pct))}>{pct(a.pnl_pct)}</span>
              {a.pnl != null && <span className={cx("font-mono text-sm", tone(a.pnl))}>{signedMoney(a.pnl, a.currency)}</span>}
            </div>
            <Spark points={a.history} payouts={a.payouts} />
          </div>


          {a.payouts && a.payouts.length > 0 && (
            <div className="flex items-start gap-3 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2.5 text-xs">
              <Icon name="banknote" size={20} className="mt-0.5 shrink-0 text-accent" />
              <div className="flex flex-col gap-1">
                <span className="font-mono font-semibold text-fg">
                  {a.payouts.length === 1 ? "Payout paid" : `${a.payouts.length} payouts paid`} · {money(a.payouts_total ?? 0, a.currency)}
                </span>
                <span className="text-muted">
                  {a.payouts.map((p) => dateLabel(p.date)).join(", ")}.{" "}
                  {a.payouts.every((p) => p.credited)
                    ? "Credited to the account balance, already inside the result above."
                    : "The drop in the chart is this withdrawal, not a loss: it is already added back to the result above."}
                </span>
              </div>
            </div>
          )}

          {a.kind === "prop" ? (
            <div className="flex flex-col gap-3 font-mono text-xs">
              {a.target != null && (
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-muted">
                    <span>
                      {a.target_note ?? "profit target"}{" "}
                      <span className="text-fg">{money(a.target, a.currency)}</span>
                      {a.target_pct != null && <span> (+{a.target_pct}%)</span>}
                    </span>
                    <span>{(a.target_progress_pct ?? 0).toFixed(0)}%</span>
                  </div>
                  <Bar value={a.target_progress_pct ?? 0} className="bg-gain" />
                  {a.balance != null && a.target != null && (
                    <span className="text-muted">
                      {a.balance >= a.target ? "reached" : `${money(a.target - a.balance, a.currency)} to go`}
                      {a.initial != null && ` · started at ${money(a.initial, a.currency)}`}
                    </span>
                  )}
                </div>
              )}
              {a.loss_room != null && (
                <div className="flex justify-between text-muted">
                  <span>room to loss limit</span>
                  <span className={cx((a.loss_room_pct ?? 0) < 3 ? "text-loss" : "text-fg")}>
                    {money(a.loss_room, a.currency)} ({(a.loss_room_pct ?? 0).toFixed(1)}%)
                  </span>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <span>balance</span>
                <span className="text-fg">{money(a.balance, a.currency)}</span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 font-mono text-xs">
              <div className="flex flex-col">
                <span className="text-muted">max drawdown</span>
                <span>{a.max_dd_pct != null ? `${a.max_dd_pct.toFixed(1)}%` : "—"}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-muted">from peak now</span>
                <span>{a.dd_now_pct != null ? `${a.dd_now_pct.toFixed(1)}%` : "—"}</span>
              </div>
              {a.balance != null && (
                <div className="flex flex-col">
                  <span className="text-muted">balance</span>
                  <span>{money(a.balance, a.currency)}</span>
                </div>
              )}
              {a.equity != null && (
                <div className="flex flex-col">
                  <span className="text-muted">equity</span>
                  <span>{money(a.equity, a.currency)}</span>
                </div>
              )}
              {a.note && <p className="col-span-2 m-0 text-muted">{a.note}</p>}
            </div>
          )}
        </>
      )}

      {a.copy && a.copy.length > 0 && (
        <footer className="mt-auto flex flex-wrap justify-center gap-2 border-t border-border pt-4">
          {a.copy.map((c) => (
            <ButtonLink key={c.url} href={c.url} target="_blank" rel="noopener noreferrer" title={`${c.label} on ${c.platform}`}>
              {c.label}
              {a.copy!.length > 1 && <span className="font-mono text-xs opacity-80"> · {c.platform}</span>}
            </ButtonLink>
          ))}
        </footer>
      )}
    </article>
  );
}

export function AccountsPage({ snapshot }: { snapshot: AurumAccountsSnapshot }) {
  const s = snapshot.summary;
  const order: AccountStatus[] = ["running", "target reached", "starting", "limit breached", "closed", "no data"];
  // Order: own accounts, then prop funded, then the last step before funding, then step 1 of a 2-step
  // (stage_rank from the publisher, aurum_accounts.py); inside a stage, by status.
  const accounts = [...snapshot.accounts].sort(
    (a, b) => (a.stage_rank ?? 9) - (b.stage_rank ?? 9) || order.indexOf(a.status) - order.indexOf(b.status),
  );
  return (
    <>
      <section aria-labelledby="accounts-title" className="relative">
        <div aria-hidden="true" className="hero-glow absolute inset-x-0 -top-24 bottom-0 -z-10" />
        <Container className="flex flex-col gap-6 pt-16 pb-12 md:pt-24">
          <a href="/trading" className="inline-flex items-center gap-2 self-start font-mono text-sm text-link no-underline hover:underline">
            ← Aurum Switch
          </a>
          <h1 id="accounts-title" className="m-0 text-4xl leading-tight font-bold tracking-[-0.03em] md:text-[52px] md:leading-[60px]">
            Every Aurum account
          </h1>
          <p className="m-0 max-w-160 text-xl text-muted">
            The Aurum family runs on two own accounts (a multi-asset account on IC Markets, gold and forex on Axi as part of the Axi Select growth programme) and several prop-firm accounts, each with its own rules and its own
            variant. The same numbers, good or bad, updated three times a day (8:00, 14:00 and 20:00 CET).
          </p>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(150px,100%),1fr))] gap-4">
            {[
              ["accounts", s.accounts],
              ["live", s.running],
              ["starting", s.starting],
              ["in profit", s.positive],
              ["targets reached", s.targets],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col gap-1 rounded-xl border border-border bg-bg p-4">
                <span className="font-mono text-xs uppercase tracking-[0.08em] text-muted">{label}</span>
                <span className="font-mono text-2xl font-bold">{value}</span>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <Section id="accounts" eyebrow="accounts" title="Status by account" className="bg-surface">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-6">
          {accounts.map((a) => (
            <AccountCard key={a.key} a={a} />
          ))}
        </div>
        <p className="m-0 font-mono text-xs text-muted">
          Updated {dateLabel(snapshot.generated)} · prop results are measured from when Aurum took over the account ·
          logins masked · account-level numbers only, no trades or positions. Prop-firm accounts are evaluations on
          simulated capital; past results do not guarantee future results.
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/trading" variant="outline">
            How Aurum works
            <Icon name="arrowUpRight" />
          </ButtonLink>
        </div>
      </Section>

      <CertificatesSection />
    </>
  );
}
