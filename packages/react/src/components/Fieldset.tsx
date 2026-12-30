import { useId } from 'react';
import type { FieldsetHTMLAttributes, ReactNode } from 'react';
import { cx } from '../cx.js';

export interface FieldsetProps extends FieldsetHTMLAttributes<HTMLFieldSetElement> {
  /** Visible group title rendered inside `<legend>`. */
  legend: string;
  /** Optional supporting explanation associated with the fieldset via `aria-describedby`. */
  description?: string;
  children?: ReactNode;
}

/**
 * Semantic group of related form fields (`<fieldset>` + `<legend>`) with an optional description
 * (PERSOx HAR-4236). Announces the legend when keyboard focus enters any descendant control.
 */
export function Fieldset({
  legend,
  description,
  children,
  className,
  'aria-describedby': ariaDescribedBy,
  ...props
}: FieldsetProps) {
  const uid = useId();
  const descriptionId = description ? `${uid}-desc` : undefined;
  const describedBy = [ariaDescribedBy, descriptionId].filter(Boolean).join(' ') || undefined;

  return (
    <fieldset
      className={cx('uix-fieldset', className)}
      aria-describedby={describedBy}
      {...props}
    >
      <legend className="uix-fieldset__legend">{legend}</legend>
      {description && (
        <p id={descriptionId} className="uix-fieldset__description">{description}</p>
      )}
      {children}
    </fieldset>
  );
}
