import type { ReactNode, Ref } from 'react';
import { cx } from '../cx.js';
import { ChevronDownIcon } from '../icons/components.js';

export type CollapsibleHeadingLevel = 2 | 3 | 4 | 5 | 6;

/** Root classes shared by the plain and the stateful `CollapsibleSection`. */
export const collapsibleClass = (compact: boolean | undefined, className: string | undefined): string =>
  cx('uix-collapsible', compact && 'uix-collapsible--compact', className);

/** With a heading level the body is a region named by the title. */
export const collapsibleBodyProps = (headingLevel: CollapsibleHeadingLevel | undefined, titleId: string) =>
  (headingLevel ? { role: 'region', 'aria-labelledby': titleId } : {});

interface CollapsibleSummaryProps {
  title: ReactNode;
  summary?: ReactNode;
  headerStatus?: ReactNode;
  headerActions?: ReactNode;
  headingLevel?: CollapsibleHeadingLevel;
  titleId: string;
  summaryRef?: Ref<HTMLElement>;
}

/**
 * The `<summary>` row of a `CollapsibleSection`. Internal. With `headingLevel` the title sits
 * in a real heading (a heading is the one block element a `<summary>` may hold), so the section
 * shows up in the page outline; without it the markup is what 2.31.0 rendered.
 */
export function CollapsibleSummary({
  title, summary, headerStatus, headerActions, headingLevel, titleId, summaryRef,
}: CollapsibleSummaryProps) {
  const Heading = headingLevel ? (`h${headingLevel}` as 'h2') : 'span';
  const headingClass = cx(
    headingLevel && 'uix-collapsible__heading',
    headerStatus != null && 'uix-collapsible__title-group',
  ) || undefined;
  return (
    <summary ref={summaryRef} className="uix-collapsible__summary">
      <Heading className={headingClass}>
        <span id={headingLevel ? titleId : undefined} className="uix-collapsible__title">{title}</span>
        {headerStatus != null && <>{' '}{headerStatus}</>}
        {summary != null && <>{' '}<span className="uix-collapsible__meta">{summary}</span></>}
      </Heading>
      {headerActions != null && (
        <span
          className="uix-collapsible__actions"
          onClick={(e) => {
            e.stopPropagation();
            const target = e.target as Element | null;
            // Buttons and links only (see `headerActions`): a link keeps its navigation, a button
            // that submits a form keeps its submit; anything else must not also toggle the section.
            const button = target?.closest?.('button') as HTMLButtonElement | null | undefined;
            const submits = button != null && button.form != null && button.type === 'submit';
            if (!target?.closest?.('a[href]') && !submits) e.preventDefault();
          }}
          // A <summary> clicks itself on Space released over a focused descendant that does not
          // handle Space (a link): stop that here so only a button's own activation runs.
          onKeyUp={(e) => {
            if (e.key !== ' ') return;
            const target = e.target as Element | null;
            if (!target?.closest?.('button')) e.preventDefault();
            e.stopPropagation();
          }}
          onKeyDown={(e) => {
            if (e.key !== ' ') return;
            const target = e.target as Element | null;
            if (!target?.closest?.('button')) e.preventDefault();
            e.stopPropagation();
          }}
        >
          {headerActions}
        </span>
      )}
      <span className="uix-collapsible__chevron" aria-hidden="true"><ChevronDownIcon size="sm" /></span>
    </summary>
  );
}
