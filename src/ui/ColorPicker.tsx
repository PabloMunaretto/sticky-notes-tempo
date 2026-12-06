import type { CSSProperties } from 'react';
import { NOTE_COLORS, PALETTE } from '../notes/palette';
import type { NoteColor } from '../notes/palette';
import styles from './ColorPicker.module.css';

interface ColorPickerProps {
  readonly value: NoteColor;
  readonly style: CSSProperties;
  readonly onPick: (color: NoteColor) => void;
}

export function ColorPicker({ value, style, onPick }: ColorPickerProps) {
  return (
    <div role="radiogroup" aria-label="Note color" className={styles['picker']} style={style}>
      {NOTE_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={color === value}
          aria-label={color}
          title={color}
          className={styles['swatch']}
          style={{ background: PALETTE[color] }}
          onClick={() => {
            onPick(color);
          }}
        />
      ))}
    </div>
  );
}
