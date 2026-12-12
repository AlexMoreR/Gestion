import Link from "next/link";
import { seoIntroSentence, type SeoSegment } from "@/lib/seo-intro";

// Una sola línea arriba (H1 + esta línea) para que el producto se vea de inmediato.
export function SeoIntroLine({ paragraphs, className }: { paragraphs: SeoSegment[][]; className: string }) {
  const text = seoIntroSentence(paragraphs);
  return text ? <p className={className}>{text}</p> : null;
}

// Texto SEO completo (con todos sus enlaces) al final de la página, alineado a la izquierda.
export function SeoLongText({ paragraphs }: { paragraphs: SeoSegment[][] }) {
  if (paragraphs.length === 0) return null;
  return (
    <div className="max-w-3xl space-y-2 text-left text-[13px] leading-relaxed text-muted-foreground">
      {paragraphs.map((paragraph, paragraphIndex) => (
        <p key={paragraphIndex}>
          {paragraph.map((segment, segmentIndex) =>
            typeof segment === "string" ? (
              segment
            ) : (
              <Link
                key={segmentIndex}
                href={segment.href}
                className="font-semibold text-[var(--primary-strong)] underline underline-offset-2"
              >
                {segment.text}
              </Link>
            ),
          )}
        </p>
      ))}
    </div>
  );
}
