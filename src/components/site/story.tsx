import { SlotImage } from "@/components/slot-image";
import { ClipReveal, Parallax, Reveal, SplitWords } from "@/components/motion";
import type { ImageDefault } from "@/content/images";
import { storyParagraphs } from "@/content/copy";
import { story, type Business } from "@/content/site";

export function Story({ business, images }: { business: Business; images: [ImageDefault, ImageDefault] }) {
  return (
    <section id="about" className="relative overflow-hidden bg-surface py-24 lg:py-36">
      <div className="container-luxe grid grid-cols-1 items-center gap-16 lg:grid-cols-2 lg:gap-24">
        <div className="relative h-[560px] sm:h-[680px]">
          <ClipReveal className="absolute left-0 top-0 h-[78%] w-[72%]">
            <Parallax className="h-full w-full" distance={50}>
              <SlotImage src={images[0].src} fallback={images[0].fallback} alt={images[0].alt} fill sizes="(min-width:1024px) 36vw, 72vw" className="object-cover" />
            </Parallax>
          </ClipReveal>
          <ClipReveal delay={0.25} className="absolute bottom-0 right-0 h-[48%] w-[52%] border-8 border-surface">
            <Parallax className="h-full w-full" distance={30}>
              <SlotImage src={images[1].src} fallback={images[1].fallback} alt={images[1].alt} fill sizes="(min-width:1024px) 26vw, 52vw" className="object-cover" />
            </Parallax>
          </ClipReveal>
          <Reveal delay={0.5} className="absolute right-2 top-6 grid size-28 place-items-center rounded-full bg-accent text-center font-display text-[15px] leading-tight text-on-accent sm:size-32 sm:text-base">
            Meet
            <br />
            {business.ownerAlias}
          </Reveal>
        </div>

        <div className="flex flex-col gap-8">
          <Reveal><span className="eyebrow">Our story</span></Reveal>
          <h2 className="font-display text-[clamp(2.6rem,5.5vw,5rem)] leading-[0.98]">
            <SplitWords text={story.heading} />
          </h2>
          {storyParagraphs(business).map((p, i) => (
            <Reveal key={i} delay={0.1 + i * 0.1} as="p" className="max-w-[540px] text-[17px] leading-[1.8] text-muted">
              {p}
            </Reveal>
          ))}
          <Reveal delay={0.3} className="flex items-center gap-5 border-t border-line pt-8">
            <span className="font-display text-4xl text-accent-ink">{business.ownerAlias}</span>
            <span className="flex flex-col text-[13px] tracking-[0.12em] text-muted">
              <span className="text-ink">{business.owner}</span>
              Founder & lead artist
            </span>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
