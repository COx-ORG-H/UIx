"use client";

import { useRef, useState } from 'react';
import type { RefObject } from 'react';

/** Native submission can happen before blur. Validate each edit, but wait for
 * Enter, blur or native validation before announcing a refusal. */
export function usePickerProblem<P extends string>(
  input: RefObject<HTMLInputElement | null>,
  message: (problem: P) => string,
  onInputProblem?: (problem: P | null) => void,
) {
  const [problem, show] = useState<P | null>(null);
  const draft = useRef<P | null>(null);
  const reported = useRef<P | null>(null);
  const report = (next: P | null) => {
    if (next === reported.current) return;
    reported.current = next;
    show(next);
    onInputProblem?.(next);
  };
  const setProblem = (next: P | null, announce = true) => {
    draft.current = next;
    input.current?.setCustomValidity(next ? message(next) : '');
    report(announce ? next : null);
  };
  return { problem, setProblem, onInvalid: () => report(draft.current) };
}
