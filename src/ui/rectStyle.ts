import type { CSSProperties } from 'react';
import type { Rect } from '../lib/interaction/geometry';

// Position with transform alone, so moving a note never triggers layout.
export function rectStyle(rect: Rect): CSSProperties {
  return {
    transform: `translate(${String(rect.x)}px, ${String(rect.y)}px)`,
    width: rect.width,
    height: rect.height,
  };
}
