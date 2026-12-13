import { SlotImage } from "@/components/slot-image";
import { ClipReveal, Reveal, SplitWords } from "@/components/motion";
import type { ImageDefault } from "@/content/images";
import { consultationMessage, storyParagraphs } from "@/content/copy";
import { story, type Business } from "@/content/site";
import { whatsappLink } from "@/lib/utils";

/** Quote band (owner's words + round photo), then the story text beside the value points. */
export function Story({ business, image }: { business: Business; image: ImageDefault }) {
  return (
    <section id="about" className="relative overflow-hidden">
      <div className="grain relative bg-night py-20 text-cream lg:py-28">
        <div className="container-luxe flex flex-col items-center gap-10 text-center lg:flex-row lg:gap-16 lg:text-left">
          <ClipReveal className="relative size-40 shrink-0 overflow-hidden rounded-full sm:size-48 lg:size-60">
            <SlotImage
              src={image.src}
              fallback={image.fallback}
              alt={image.alt}
              fill
              sizes="240px"
              className="object-cover"
            />
          </ClipReveal>
          <div className="flex flex-col gap-6">
            <Reveal>
              <span className="eyebrow text-citrus">Our story</span>
            </Reveal>
            {/* Fades in whole: SplitWords' per-word clipping cuts the italic closing quote mark. */}
            <Reveal delay={0.1}>
              <blockquote className="font-display text-[clamp(2.2rem,5vw,4.5rem)] italic leading-[1.02]">
                &ldquo;{story.quote}&rdquo;
              </blockquote>
            </Reveal>
            <Reveal delay={0.3} as="p" className="text-[15px] text-cream/80">
              <span className="text-citrus">{business.owner}</span>, founder
            </Reveal>
          </div>
        </div>
      </div>

      <div className="bg-surface py-20 lg:py-28">
        <div className="container-luxe grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-24">
          <div className="flex flex-col gap-7">
            <h2 className="font-display text-[clamp(2.2rem,4.5vw,3.75rem)] leading-[1]">
              <SplitWords text={story.heading} />
            </h2>
            {storyParagraphs(business).map((p, i) => (
              <Reveal key={i} delay={0.1 + i * 0.1} as="p" className="max-w-[560px] text-[17px] leading-[1.8] text-muted">
                {p.text}
                {p.link && (
                  <>
                    {" "}
                    <a
                      href={whatsappLink(business.whatsapp, consultationMessage)}
                      target="_blank"
                      rel="noopener"
                      className="font-medium text-accent-ink underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent"
                    >
                      {p.link}
                    </a>
                    .
                  </>
                )}
              </Reveal>
            ))}
          </div>
          <ul className="flex flex-col">
            {story.values.map((v, i) => (
              <Reveal as="li" key={v.title} delay={0.1 + i * 0.1} className="flex flex-col gap-2 border-t border-line py-6 last:border-b">
                <span className="font-display text-2xl text-accent-ink">{v.title}</span>
                <span className="text-[15px] leading-relaxed text-muted">
                  {v.body}
                  {"link" in v && (
                    <>
                      {" "}
                      <a
                        href={whatsappLink(business.whatsapp, consultationMessage)}
                        target="_blank"
                        rel="noopener"
                        className="font-medium text-accent-ink underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent"
                      >
                        {v.link}
                      </a>{" "}
                      {v.after}
                    </>
                  )}
                </span>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
