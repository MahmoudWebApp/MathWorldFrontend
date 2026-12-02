import * as React from 'react';

interface AccentHeadingTextProps {
  text: string;
  accent?: 'first' | 'last';
  accentClassName?: string;
  tone?: 'brand' | 'on-dark';
}

export function AccentHeadingText({
  text,
  accent = 'last',
  accentClassName,
  tone = 'brand',
}: AccentHeadingTextProps) {
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return <>{text}</>;
  const accentIndex = accent === 'first' ? 0 : Math.max(0, words.length - 1);
  const activeClassName = [tone === 'on-dark' ? 'mw-title-on-dark' : 'mw-title-static', accentClassName].filter(Boolean).join(' ');

  return (
    <>
      {words.map((word, index) => (
        <React.Fragment key={`${word}-${index}`}>
          {index > 0 ? ' ' : null}
          <span className={index === accentIndex ? activeClassName : undefined}>
            {word}
          </span>
        </React.Fragment>
      ))}
    </>
  );
}
