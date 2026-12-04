import type { CSSProperties } from 'react';
import { posterFitSize } from '../../lib/poster';
import './poster.css';

/** Outline-and-fill poster word. The filled copy is the real text; the outline is decoration. */
export function PosterWord({
  text,
  fill = 1,
  reverse,
  wordRef,
}: {
  text: string;
  fill?: number;
  reverse?: boolean;
  wordRef?: (el: HTMLSpanElement | null) => void;
}) {
  return (
    <span
      ref={wordRef}
      className="poster"
      data-reverse={reverse ? '' : undefined}
      style={
        {
          '--chars': text.length,
          '--fill': fill,
          '--poster-fs-m': posterFitSize(text),
        } as CSSProperties
      }
    >
      <span className="poster__outline" aria-hidden="true">
        {text}
      </span>
      <span className="poster__fill">{text}</span>
    </span>
  );
}
