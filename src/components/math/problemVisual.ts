export type VisualScope = 'question' | 'solution';
export interface ProblemVisual {
  ProblemId: number; Scope: VisualScope; Locale: 'ar'|'en'|'nl';
  PngBase64: string; AltText: string; Width: number; Height: number;
}
// Do not accept URLs, SVG, arbitrary MIME types or mismatched question/locale.
export function readProblemVisual(value: unknown, id: number, scope: VisualScope, locale: string): ProblemVisual | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Partial<ProblemVisual>;
  const lang = locale === 'en' || locale === 'nl' ? locale : 'ar';
  if (v.ProblemId !== id || v.Scope !== scope || v.Locale !== lang ||
      typeof v.AltText !== 'string' || !v.AltText.trim() || v.AltText.length > 500 ||
      typeof v.PngBase64 !== 'string' || v.PngBase64.length > 170668 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(v.PngBase64) ||
      typeof v.Width !== 'number' || typeof v.Height !== 'number' ||
      !Number.isInteger(v.Width) || !Number.isInteger(v.Height) ||
      v.Width < 1 || v.Height < 1 || v.Width > 2048 || v.Height > 2048) return null;
  try {
    const bytes = atob(v.PngBase64);
    if (bytes.length < 33 || bytes.length > 128000 || bytes.slice(0,8) !== '\x89PNG\r\n\x1a\n' || bytes.slice(12,16) !== 'IHDR') return null;
    const u32 = (offset: number) => bytes.charCodeAt(offset)*16777216 + bytes.charCodeAt(offset+1)*65536 + bytes.charCodeAt(offset+2)*256 + bytes.charCodeAt(offset+3);
    if (u32(16) !== v.Width || u32(20) !== v.Height) return null;
    return v as ProblemVisual;
  } catch { return null; }
}
