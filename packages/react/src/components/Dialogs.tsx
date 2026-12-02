"use client";

import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, FormEvent, KeyboardEvent as ReactKeyboardEvent, ReactNode, RefObject } from 'react';
import { cx } from '../cx.js';
import { Button } from './Button.js';
import { Input } from './Input.js';
import { Modal } from './Modal.js';
import { Textarea } from './Textarea.js';
import { Popover } from './Popover.js';
import { fillLabel } from '../fill-label.js';
import { resolveAnchor } from '../hooks/useAnchoredPosition.js';
import { isTopLayer, pushLayer } from '../overlay-stack.js';
import type { Placement } from '../overlay-position.js';
import { useUixLabels } from '../labels-context.js';

/**
 * Attributes for a dialog's confirm button (HAR-1831): `data-*` (TENSOR puts `data-action-id`
 * there), `id`, `className`, an `aria-describedby`. Its `onClick` runs first; `preventDefault()`
 * there stops the confirm. `disabled` adds to the dialog's own reasons to disable it.
 */
export type ConfirmButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'type'> & {
  [dataAttribute: `data-${string}`]: string | number | boolean | undefined;
};

/** The confirm button's props: the dialog's own, after the consumer's `confirmProps`. */
const confirmButtonProps = (extra: ConfirmButtonProps | undefined, own: { disabled: boolean; onConfirm: () => void }) => {
  const { onClick, disabled, className, ...rest } = extra ?? {};
  return {
    ...rest,
    className,
    disabled: own.disabled || !!disabled,
    onClick: (event: Parameters<NonNullable<ButtonHTMLAttributes<HTMLButtonElement>['onClick']>>[0]) => {
      onClick?.(event);
      if (!event.defaultPrevented) own.onConfirm();
    },
  };
};

export interface ConfirmDialogProps {
  open: boolean;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel: ReactNode;
  cancelLabel: ReactNode;
  /** Accessible name of the close button. Default: `UixLabelsProvider` `modal.close`, then "Close dialog". */
  closeLabel?: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  /**
   * The confirmed action is running: Confirm shows its loading state, Cancel is disabled, and
   * Escape, the × and a press on Cancel do nothing until it settles (HAR-1831), so the person
   * cannot walk away from an action that is still being carried out.
   */
  pending?: boolean;
  destructive?: boolean;
  /**
   * Body below the description: consequences, a `<dl>` of what changes (HAR-1356; MOTUS B-A4).
   * The description, body and compensation are the dialog's `aria-describedby`.
   */
  children?: ReactNode;
  /** Why the last confirm failed. Shown in the dialog (`role="alert"`); the dialog stays open. */
  error?: ReactNode;
  /**
   * Which button has focus when the dialog opens. Default: the type-to-confirm field when
   * there is one, else Cancel for a `destructive` dialog, else the browser's first control.
   */
  initialFocus?: 'cancel' | 'confirm';
  /** A third action at the start of the footer, e.g. "Save and leave" (MOTUS C-5). */
  tertiaryLabel?: ReactNode;
  onTertiary?: () => void | Promise<void>;
  /**
   * High-risk confirmation (TENSOR C2): Confirm stays disabled until the user types exactly
   * this text, e.g. the record's name.
   */
  typeToConfirm?: string;
  /**
   * Label of the type-to-confirm field. In a string, `{value}` is replaced by `typeToConfirm`;
   * pass a node for markup, e.g. the value in `<code>` (HAR-1831).
   */
  typeToConfirmLabel?: ReactNode;
  /** Placeholder of the type-to-confirm field, e.g. the value itself (HAR-1831). */
  typeToConfirmPlaceholder?: string;
  /**
   * Shown under the field (and its description) once the typed text stops matching; `{value}` is
   * replaced by `typeToConfirm` (HAR-1831). Default: `UixLabelsProvider` `confirmDialog`, then
   * "That does not match {value}."
   */
  typeToConfirmMismatch?: string;
  /** How the action is undone or compensated, shown as its own labelled block (TENSOR C2). */
  compensation?: ReactNode;
  /** Heading of the compensation block. Default "How to undo this". */
  compensationLabel?: string;
  /** Attributes for the confirm button, e.g. `{ 'data-action-id': 'ci.delete' }` (HAR-1831). */
  confirmProps?: ConfirmButtonProps;
}

/**
 * Generic confirmation shell. Audit, authorization and compensation policy remain application-owned.
 * The ref reaches the `<dialog>` (HAR-1831).
 */
export const ConfirmDialog = forwardRef<HTMLDialogElement, ConfirmDialogProps>(function ConfirmDialog({
  open, title, description, confirmLabel, cancelLabel, closeLabel, onConfirm, onCancel, pending = false, destructive,
  children, error, initialFocus, tertiaryLabel, onTertiary, typeToConfirm, typeToConfirmLabel: typeToConfirmLabelProp,
  typeToConfirmPlaceholder, typeToConfirmMismatch: mismatchProp, compensation, compensationLabel: compensationLabelProp, confirmProps,
}, ref) {
  const uixLabels = useUixLabels();
  const typeToConfirmLabel = typeToConfirmLabelProp ?? uixLabels.confirmDialog?.typeToConfirm ?? 'Type {value} to confirm';
  const compensationLabel = compensationLabelProp ?? uixLabels.confirmDialog?.compensation ?? 'How to undo this';
  const mismatch = mismatchProp ?? uixLabels.confirmDialog?.typeToConfirmMismatch ?? 'That does not match {value}.';
  const id = useId();
  const bodyId = `${id}-body`;
  const typedId = `${id}-typed`;
  const typedMsgId = `${id}-typed-msg`;
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const typedRef = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState('');
  const typedMatches = typeToConfirm == null || typed === typeToConfirm;
  // Wrong as soon as it stops being the start of the text, not while it is still being typed.
  const typedWrong = typeToConfirm != null && typed !== '' && !typeToConfirm.startsWith(typed);
  const hasBody = description != null || children != null || compensation != null;

  useEffect(() => { if (open) setTyped(''); }, [open, typeToConfirm]);

  // Modal (the child) has already called showModal() by the time this effect runs.
  useEffect(() => {
    if (!open) return;
    const focus = initialFocus ?? (destructive ? 'cancel' : undefined);
    const target = typeToConfirm != null ? typedRef.current
      : focus === 'cancel' ? cancelRef.current
        : focus === 'confirm' ? confirmRef.current : null;
    target?.focus();
  }, [open, initialFocus, destructive, typeToConfirm]);

  const confirm = confirmButtonProps(confirmProps, {
    disabled: !typedMatches,
    onConfirm: () => { if (typedMatches && !pending) void onConfirm(); },
  });

  return (
    <Modal
      ref={ref}
      open={open}
      onClose={onCancel}
      pending={pending}
      title={title}
      closeLabel={closeLabel}
      role="alertdialog"
      aria-describedby={hasBody ? bodyId : undefined}
      // The footer's buttons wrap (HAR-2541): a long confirm label ("Auf nicht schwerwiegend
      // herabstufen") breaks onto a second line at 320 px instead of sticking out of the dialog.
      footer={(
        <>
          {tertiaryLabel != null && onTertiary && (
            <Button type="button" wrap className="uix-confirm__tertiary" onClick={() => void onTertiary()} disabled={pending}>{tertiaryLabel}</Button>
          )}
          <Button ref={cancelRef} type="button" wrap onClick={onCancel} disabled={pending}>{cancelLabel}</Button>
          <Button ref={confirmRef} type="button" wrap variant={destructive ? 'danger' : 'primary'} loading={pending} {...confirm}>{confirmLabel}</Button>
        </>
      )}
    >
      <div className="uix-confirm">
        {hasBody && (
          <div id={bodyId} className="uix-confirm__body">
            {description != null && <div>{description}</div>}
            {children}
            {compensation != null && (
              <div className="uix-confirm__compensation">
                <strong className="uix-confirm__compensation-title">{compensationLabel}</strong>
                <div>{compensation}</div>
              </div>
            )}
          </div>
        )}
        {typeToConfirm != null && (
          <div className="uix-field">
            <label className="uix-field__label" htmlFor={typedId}>
              {typeof typeToConfirmLabel === 'string' ? fillLabel(typeToConfirmLabel, { value: typeToConfirm }) : typeToConfirmLabel}
            </label>
            {/* A phone keyboard must not capitalise or correct the first letter into a mismatch. */}
            <Input
              ref={typedRef} id={typedId} value={typed} autoComplete="off" spellCheck={false}
              autoCapitalize="none" autoCorrect="off"
              placeholder={typeToConfirmPlaceholder} invalid={typedWrong} disabled={pending}
              aria-describedby={typedWrong ? typedMsgId : undefined}
              onChange={(event) => setTyped(event.currentTarget.value)}
            />
            {/* The message's own wrapped height is reserved by a hidden copy in the same grid cell,
                so it appearing never moves the footer, also when it wraps (a long value, German). */}
            <div className="uix-field__msg uix-confirm__typed-msg">
              <span className="uix-field__error" aria-hidden="true">{fillLabel(mismatch, { value: typeToConfirm })}</span>
              {typedWrong && <span id={typedMsgId} className="uix-field__error" role="alert">{fillLabel(mismatch, { value: typeToConfirm })}</span>}
            </div>
          </div>
        )}
        {error != null && <div className="uix-confirm__error" role="alert">{error}</div>}
      </div>
    </Modal>
  );
});
ConfirmDialog.displayName = 'ConfirmDialog';

export interface PopconfirmProps {
  open: boolean;
  /** The control that asked for confirmation; the step is placed against it and focus returns to it. */
  anchor: RefObject<HTMLElement | null> | HTMLElement | null;
  /**
   * The question. Optional (HAR-1831): without it the step is named by its confirm button
   * ("Delete"), which then has to say what it does.
   */
  title?: ReactNode;
  description?: ReactNode;
  /**
   * Content between the text and the buttons, e.g. a required reason field (HAR-1831). When it
   * holds a field, that field has focus when the step opens, and the step takes its full width.
   * Pair a required field with `confirmDisabled` until it is filled.
   */
  children?: ReactNode;
  confirmLabel: ReactNode;
  cancelLabel: ReactNode;
  onConfirm: () => void | Promise<void>;
  /** Cancel, Escape and a press outside all call this. */
  onCancel: () => void;
  pending?: boolean;
  destructive?: boolean;
  /** Confirm cannot be pressed yet, e.g. while a required reason is empty (HAR-1831). */
  confirmDisabled?: boolean;
  /** Attributes for the confirm button, as on `ConfirmDialog` (HAR-1831). */
  confirmProps?: ConfirmButtonProps;
  /** How the action is undone, under its own heading (TENSOR C2 "single_click" tier). */
  compensation?: ReactNode;
  compensationLabel?: string;
  placement?: Placement;
  /** Default: `'alertdialog'` when `destructive`, else `'dialog'` (HAR-1831). */
  role?: 'dialog' | 'alertdialog';
  /**
   * What names the step: its `title` (default when there is one) or its confirm button
   * (default without a title) (HAR-1831).
   */
  labelledBy?: 'title' | 'confirm';
  /**
   * Called with the Escape keydown before the step cancels; `event.preventDefault()` keeps it open
   * (HAR-1831). The step only takes an Escape that is its own: not while a popup inside it is open
   * (a Select's list), not one meant for a dialog opened above it, and only the newest open step.
   */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /**
   * Cancel when the anchor has scrolled out of view (outside the viewport or a clipping ancestor),
   * rather than leave the step floating over unrelated content (HAR-1831). Default `false`.
   */
  closeWhenAnchorHidden?: boolean;
}

const FIELD = 'input:not([type="hidden"]):not(:disabled), textarea:not(:disabled), select:not(:disabled), [contenteditable="true"]';

/**
 * An Escape the step may take: not one something else already took, not one that ends an IME
 * composition (it cancels the conversion, and must not also throw away the typed reason), and
 * only when this step is the newest open one.
 */
const isOwnEscape = (event: KeyboardEvent, token: object) => event.key === 'Escape' && !event.defaultPrevented
  && !event.isComposing && event.keyCode !== 229 && isTopLayer(token);

/**
 * An anchored, single-step confirmation for low-risk actions (HAR-1356; TENSOR C2): a small
 * dialog on the kit `Popover`, focus on Cancel (or on a field in its content), Escape or a press
 * outside cancels, and focus returns to the anchor. Use `ConfirmDialog` when the action is hard to undo.
 */
export function Popconfirm({
  open, anchor, title, description, children, confirmLabel, cancelLabel, onConfirm, onCancel, pending, destructive,
  confirmDisabled = false, confirmProps, compensation, compensationLabel: compensationLabelProp, placement = 'bottom-start',
  role, labelledBy, onEscapeKeyDown, closeWhenAnchorHidden = false,
}: PopconfirmProps) {
  const uixLabels = useUixLabels();
  const compensationLabel = compensationLabelProp ?? uixLabels.confirmDialog?.compensation ?? 'How to undo this';
  const id = useId();
  const panelId = `${id}-popconfirm`;
  const confirmId = confirmProps?.id ?? `${id}-confirm`;
  const cancelRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const latest = useRef({ onCancel, onEscapeKeyDown, pending: !!pending });
  latest.current = { onCancel, onEscapeKeyDown, pending: !!pending };
  /** This step's place in the overlay stack while it is open. */
  const layer = useRef<object | null>(null);
  /** A field in the content holds text: the step does not close itself when its anchor scrolls away. */
  const [holdsInput, setHoldsInput] = useState(false);
  const readContent = () => {
    const fields = Array.from(contentRef.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type="hidden"]), textarea') ?? []);
    setHoldsInput(fields.some((field) => field.value.trim() !== ''));
  };
  const hasBody = description != null || compensation != null;
  const hasTitle = title != null;
  const nameBy = labelledBy ?? (hasTitle ? 'title' : 'confirm');

  // A passive effect, after the Popover's own: it listens for `toggle` to place itself, also when
  // the step mounts open.
  useEffect(() => {
    const panel = document.getElementById(panelId);
    if (!panel) return undefined;
    const shown = () => { try { return panel.matches(':popover-open'); } catch { return false; } };
    if (!open) {
      setHoldsInput(false);
      if (shown()) {
        const focusInside = panel.contains(document.activeElement);
        try { panel.hidePopover(); } catch { /* already closed */ }
        if (focusInside) resolveAnchor(anchor)?.focus();
      }
      return undefined;
    }
    if (!shown()) { try { panel.showPopover(); } catch { /* unsupported */ } }
    (contentRef.current?.querySelector<HTMLElement>(FIELD) ?? cancelRef.current)?.focus();

    // The newest open step answers Escape; one opened from inside another closes first.
    const token = {};
    layer.current = token;
    const pop = pushLayer(token);
    // Focus elsewhere (the step stays open when focus leaves it by Tab): take the Escape before
    // anything else sees it, so a Drawer or Modal around the anchor neither closes nor asks. With
    // focus in the step, `onKeyDown` below takes it, after the controls inside had their turn.
    const onDocumentKey = (event: KeyboardEvent) => {
      if (panel.contains(event.target as Node) || !isOwnEscape(event, token)) return;
      if (panel.querySelector('[aria-expanded="true"][aria-haspopup]')) return;
      const dialog = (event.target as Element | null)?.closest?.('dialog');
      if (dialog && !dialog.contains(panel)) return;
      cancelOnEscape(event);
    };
    const onPointer = (event: PointerEvent) => {
      if (latest.current.pending) return;
      const target = event.target as Node;
      if (panel.contains(target) || resolveAnchor(anchor)?.contains(target)) return;
      if (!isTopLayer(token)) return;
      latest.current.onCancel();
    };
    document.addEventListener('keydown', onDocumentKey, true);
    document.addEventListener('pointerdown', onPointer, true);
    return () => {
      pop();
      layer.current = null;
      document.removeEventListener('keydown', onDocumentKey, true);
      document.removeEventListener('pointerdown', onPointer, true);
    };
  }, [open, anchor, panelId]);

  /**
   * Escape is the step's: `onEscapeKeyDown` first (its preventDefault keeps the step open), then
   * cancel. Either way it goes no further, so a Drawer or Modal around the step does not see it.
   */
  const cancelOnEscape = (event: KeyboardEvent) => {
    if (latest.current.pending) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    latest.current.onEscapeKeyDown?.(event);
    event.stopPropagation();
    if (event.defaultPrevented) return;
    event.preventDefault();
    latest.current.onCancel();
  };

  const confirm = confirmButtonProps(confirmProps, {
    disabled: confirmDisabled,
    onConfirm: () => { if (!pending) void onConfirm(); },
  });

  return (
    <Popover
      id={panelId}
      popover="manual"
      anchor={anchor}
      placement={placement}
      role={role ?? (destructive ? 'alertdialog' : 'dialog')}
      aria-labelledby={nameBy === 'title' && hasTitle ? `${id}-title` : confirmId}
      aria-describedby={hasBody ? `${id}-body` : undefined}
      className={cx('uix-popconfirm', children != null && 'uix-popconfirm--content')}
      // A typed reason is never thrown away by a scroll: the step then stays until it is answered.
      closeWhenAnchorHidden={closeWhenAnchorHidden && !holdsInput}
      onAnchorHidden={closeWhenAnchorHidden ? () => {
        // Focus that was in the step goes back to the anchor, without scrolling to it.
        const panel = document.getElementById(panelId);
        if (panel?.contains(document.activeElement)) resolveAnchor(anchor)?.focus({ preventScroll: true });
        latest.current.onCancel();
      } : undefined}
      // A React handler, so it runs after the controls inside (a Select closing its list, a
      // disclosure collapsing) and only when none of them took the Escape.
      onKeyDown={(event: ReactKeyboardEvent<HTMLDivElement>) => {
        const token = layer.current;
        if (!token || !isOwnEscape(event.nativeEvent, token)) return;
        cancelOnEscape(event.nativeEvent);
        event.stopPropagation();
      }}
      onInput={readContent}
    >
      {hasTitle && <div id={`${id}-title`} className="uix-popconfirm__title">{title}</div>}
      {hasBody && (
        <div id={`${id}-body`} className="uix-popconfirm__body">
          {description != null && <div>{description}</div>}
          {compensation != null && (
            <div className="uix-confirm__compensation">
              <strong className="uix-confirm__compensation-title">{compensationLabel}</strong>
              <div>{compensation}</div>
            </div>
          )}
        </div>
      )}
      {children != null && <div ref={contentRef} className="uix-popconfirm__content">{children}</div>}
      <div className="uix-popconfirm__actions">
        <Button ref={cancelRef} type="button" size="sm" onClick={onCancel} disabled={pending}>{cancelLabel}</Button>
        <Button type="button" size="sm" variant={destructive ? 'danger' : 'primary'} loading={pending} {...confirm} id={confirmId}>{confirmLabel}</Button>
      </div>
    </Popover>
  );
}

export interface PromptDialogProps {
  open: boolean;
  title: ReactNode;
  description?: ReactNode;
  inputLabel: string;
  defaultValue?: string;
  placeholder?: string;
  submitLabel: ReactNode;
  cancelLabel: ReactNode;
  /** Accessible name of the close button. Default: `UixLabelsProvider` `modal.close`, then "Close dialog". */
  closeLabel?: string;
  onSubmit: (value: string) => void | Promise<void>;
  onCancel: () => void;
  validate?: (value: string) => ReactNode | undefined;
  pending?: boolean;
  /**
   * Ask for a longer answer in a textarea (a reason, a note); a number sets its rows, `true`
   * is 4. Enter adds a line there, so the form is sent with the submit button or Ctrl/⌘+Enter
   * (HAR-1614).
   */
  multiline?: boolean | number;
  /**
   * The answer confirms something that cannot be taken back (a forced import): the submit
   * button is the danger button and the dialog is an `alertdialog`.
   */
  destructive?: boolean;
  /**
   * Why the last submit failed, from the server. Shown under the field (`role="alert"`) and
   * tied to it; the dialog stays open. A message from `validate` takes its place while the
   * value is invalid.
   */
  error?: ReactNode;
  /** Default: `'alertdialog'` when `destructive`, else `'dialog'`. */
  role?: 'dialog' | 'alertdialog';
}

export function PromptDialog({
  open, title, description, inputLabel, defaultValue = '', placeholder, submitLabel, cancelLabel, closeLabel, onSubmit, onCancel,
  validate, pending, multiline = false, destructive = false, error: submitError, role,
}: PromptDialogProps) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const descriptionId = `${inputId}-description`;
  const formRef = useRef<HTMLFormElement>(null);
  const fieldRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [value, setValue] = useState(defaultValue);
  const [issue, setIssue] = useState<ReactNode>();
  const error = issue ?? submitError;

  // The answer field takes focus when the dialog opens. React's autoFocus only runs at mount,
  // when the dialog is still closed, and showModal() then picks the first control it finds, the
  // header's close button. Modal (the child) has already called showModal() by the time this runs.
  useEffect(() => {
    if (open) fieldRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (open) {
      setValue(defaultValue);
      setIssue(undefined);
    }
  }, [defaultValue, open]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const found = validate?.(value);
    setIssue(found);
    if (found == null) void onSubmit(value);
  };

  const field = {
    id: inputId,
    value,
    placeholder,
    disabled: pending,
    'aria-describedby': error != null ? errorId : undefined,
    invalid: error != null,
    ref: fieldRef,
  };

  return (
    <Modal
      open={open}
      onClose={onCancel}
      pending={pending}
      title={title}
      closeLabel={closeLabel}
      role={role ?? (destructive ? 'alertdialog' : 'dialog')}
      aria-describedby={description != null ? descriptionId : undefined}
    >
      <form ref={formRef} className="uix-prompt" onSubmit={handleSubmit}>
        {description != null && <div id={descriptionId}>{description}</div>}
        <label className="uix-field__label" htmlFor={inputId}>{inputLabel}</label>
        {multiline
          ? (
            <Textarea
              {...field}
              rows={typeof multiline === 'number' ? multiline : 4}
              onChange={(event) => setValue(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault();
                  formRef.current?.requestSubmit();
                }
              }}
            />
          )
          : <Input {...field} onChange={(event) => setValue(event.currentTarget.value)} />}
        {error != null && <div id={errorId} className="uix-field__error" role="alert">{error}</div>}
        <div className="uix-dialog__footer uix-prompt__actions">
          <Button type="button" wrap onClick={onCancel} disabled={pending}>{cancelLabel}</Button>
          <Button type="submit" wrap variant={destructive ? 'danger' : 'primary'} loading={pending}>{submitLabel}</Button>
        </div>
      </form>
    </Modal>
  );
}
