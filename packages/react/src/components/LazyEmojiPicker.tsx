"use client";

import { cloneElement, isValidElement, useRef, useState } from 'react';
import type { ComponentType, MouseEvent, ReactElement } from 'react';
import { cx } from '../cx.js';
import type { EmojiPickerProps } from './EmojiPicker.js';

type EmojiPickerComponent = ComponentType<EmojiPickerProps>;

let cachedPicker: EmojiPickerComponent | null = null;
let pendingPicker: Promise<EmojiPickerComponent> | null = null;

function loadEmojiPicker(): Promise<EmojiPickerComponent> {
  if (cachedPicker) return Promise.resolve(cachedPicker);
  if (!pendingPicker) {
    pendingPicker = import('./EmojiPicker.js').then(
      (mod) => {
        cachedPicker = mod.EmojiPicker;
        return mod.EmojiPicker;
      },
      (err) => {
        pendingPicker = null;
        throw err;
      },
    );
  }
  return pendingPicker;
}

/**
 * Renders only the trigger until first click, then dynamically imports `EmojiPicker`
 * (and its `emojibase-data` loader) and opens the popover immediately.
 */
export function LazyEmojiPicker(props: EmojiPickerProps): ReactElement {
  const [Picker, setPicker] = useState<EmojiPickerComponent | null>(() => cachedPicker);
  const openOnMount = useRef(false);

  if (Picker) {
    return <Picker {...props} defaultOpen={openOnMount.current || props.defaultOpen} />;
  }

  const { trigger, className } = props;
  const triggerProps = isValidElement(trigger) ? (trigger.props as Record<string, unknown>) : {};
  const triggerEl = isValidElement(trigger)
    ? cloneElement(trigger as ReactElement<Record<string, unknown>>, {
        'aria-haspopup': 'dialog',
        'aria-expanded': false,
        onClick: (event: MouseEvent<HTMLElement>) => {
          (triggerProps.onClick as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(event);
          if (event.defaultPrevented) return;
          openOnMount.current = true;
          void loadEmojiPicker().then((Loaded) => setPicker(() => Loaded), () => {});
        },
      })
    : trigger;

  return <span className={cx('uix-emoji-picker__anchor', className)}>{triggerEl}</span>;
}
