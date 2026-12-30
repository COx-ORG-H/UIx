import type { HTMLAttributes, ReactElement, ReactNode } from 'react';
import { cx } from '../cx.js';

export interface FormGridProps extends HTMLAttributes<HTMLDivElement> {
  /** Column count above 640 px. Stacks to one column below 640 px while preserving source order. Default `2`. */
  columns?: 2 | 3;
  children?: ReactNode;
}

export interface FormGridItemProps extends HTMLAttributes<HTMLDivElement> {
  /** Number of grid columns this item spans on wide screens (or `'full'` for the whole row). */
  span?: 1 | 2 | 3 | 'full';
  children?: ReactNode;
}

/** A cell inside {@link FormGrid} that can span multiple columns on wide screens. */
export function FormGridItem({ span = 1, className, children, ...props }: FormGridItemProps) {
  const spanClass = span === 'full'
    ? 'uix-form-grid__item--span-full'
    : span === 2
      ? 'uix-form-grid__item--span-2'
      : span === 3
        ? 'uix-form-grid__item--span-3'
        : undefined;

  return (
    <div className={cx('uix-form-grid__item', spanClass, className)} {...props}>
      {children}
    </div>
  );
}

export interface FormGridComponent {
  (props: FormGridProps): ReactElement;
  Item: typeof FormGridItem;
}

function FormGridRoot({ columns = 2, className, children, ...props }: FormGridProps) {
  return (
    <div
      className={cx(
        'uix-form-grid',
        columns === 3 ? 'uix-form-grid--cols-3' : 'uix-form-grid--cols-2',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/**
 * Responsive multi-column grid for long forms (PERSOx HAR-4236): 2 or 3 columns on wide screens,
 * collapsing to a single column below 640 px with visual and tab order always matching DOM order.
 */
export const FormGrid: FormGridComponent = Object.assign(FormGridRoot, { Item: FormGridItem });
