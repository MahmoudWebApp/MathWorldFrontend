'use client';
import { readProblemVisual, type VisualScope } from './problemVisual';

export function OriginalProblemVisual({ value, problemId, scope, locale }: {
  value: unknown; problemId: number; scope: VisualScope; locale: string;
}) {
  const v = readProblemVisual(value, problemId, scope, locale);
  if (!v) return null;
  return <figure className="my-4 min-w-0 overflow-hidden rounded-xl border bg-card p-3">
    {/* Original private PNG: no remote URL, HTML injection, or Next image proxy. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`data:image/png;base64,${v.PngBase64}`} width={v.Width} height={v.Height}
      alt={v.AltText} className="mx-auto block h-auto w-full max-w-xl rounded bg-white object-contain" dir="ltr" />
  </figure>;
}
