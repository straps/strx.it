import { ExternalLink, Section } from "~/components/ui";

import { aurum } from "./content";

/** Prop-firm certificates (evaluations passed, payouts), shared by /trading and /trading/accounts. */
export function CertificatesSection({ className }: { className?: string }) {
  const c = aurum.certificates;
  return (
    <Section id="certificates" eyebrow={c.eyebrow} title={c.title} intro={c.intro} className={className}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] items-start gap-6">
        {c.items.map((item) => (
          <figure key={item.image} className="m-0 flex flex-col gap-3">
            <img
              src={item.image}
              alt={item.alt}
              width={item.width}
              height={item.height}
              loading="lazy"
              decoding="async"
              className="h-auto max-h-130 w-full rounded-xl border border-border object-contain"
            />
            <figcaption className="flex flex-col gap-1 text-sm text-muted">
              <span>{item.caption}</span>
              {"linkHref" in item && <ExternalLink href={item.linkHref}>{item.linkLabel}</ExternalLink>}
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  );
}
