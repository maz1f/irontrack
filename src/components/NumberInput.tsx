import { useEffect, useState } from 'react';

interface NumberInputProps {
  value: number | null;
  onChangeValue: (val: number | null) => void;
  step?: string;
  min?: number;
  inputMode?: 'decimal' | 'numeric';
  placeholder?: string;
  className?: string;
}

/**
 * Controlled numeric input that lets the user completely clear the field
 * (e.g. delete all digits to type a new number) without immediately snapping back to 0.
 */
export function NumberInput({
  value,
  onChangeValue,
  step = '1',
  min = 0,
  inputMode = 'numeric',
  placeholder = '',
  className = '',
}: NumberInputProps) {
  const [text, setText] = useState<string>(value === null || Number.isNaN(value) ? '' : String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(value === null || Number.isNaN(value) ? '' : String(value));
    }
  }, [value, focused]);

  return (
    <input
      type="number"
      inputMode={inputMode}
      step={step}
      min={min}
      placeholder={placeholder}
      value={text}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onChange={(e) => {
        const raw = e.target.value;
        setText(raw);
        if (raw.trim() === '') {
          onChangeValue(null);
          return;
        }
        const parsed = inputMode === 'decimal' ? parseFloat(raw) : parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed >= min) {
          onChangeValue(parsed);
        }
      }}
      className={className}
    />
  );
}
