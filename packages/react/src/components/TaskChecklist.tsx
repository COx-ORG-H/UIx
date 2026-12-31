"use client";

import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../cx.js';
import { useUixLabels } from '../labels-context.js';
import { Button } from './Button.js';
import type { ButtonVariant } from './Button.js';
import { StatusPill } from './StatusPill.js';

export type ChecklistTaskTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type ChecklistTaskActionId = 'start' | 'complete' | 'skip' | 'block' | 'unblock';

export interface ChecklistTaskAction {
  id: ChecklistTaskActionId;
  label: string;
  /** Default: `primary` for `complete`, `secondary` for the rest. Pass `secondary` where the page has its own primary action. */
  variant?: ButtonVariant;
  /** The action cannot be taken yet. Say why in the task's `detail` and point `describedBy` at it. */
  disabled?: boolean;
  /** The action is running: the button takes no press and is announced busy. */
  loading?: boolean;
  /** The id of the text that describes the action, such as the reason it is disabled. */
  describedBy?: string;
}

export interface ChecklistTask {
  id: string;
  title: string;
  stateLabel: string;
  tone: ChecklistTaskTone;
  assignee?: string;
  dueLabel?: string;
  overdue?: boolean;
  evidenceLabel?: string;
  /** One line of text, or your own nodes: instructions, a reason with an `id`, a link to what is missing. */
  detail?: ReactNode;
  readOnly?: boolean;
  actions?: readonly ChecklistTaskAction[];
}

export interface TaskChecklistLabels {
  overdue: string;
  readOnly: string;
  evidence: string;
}

export const DEFAULT_TASK_CHECKLIST_LABELS: TaskChecklistLabels = {
  overdue: 'Overdue',
  readOnly: 'Updated by the system',
  evidence: 'Evidence',
};

export interface TaskChecklistProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  tasks: readonly ChecklistTask[];
  /** Consumer-supplied progress summary, rendered in a polite live region. Leave it out where the page already says it. */
  progress?: string;
  onAction?: (taskId: string, action: string) => void;
  labels?: Partial<TaskChecklistLabels>;
}

/**
 * Accessible task checklist with state pills, assignees, due dates, overdue cues, evidence
 * metadata, read-only system rows, touch-sized actions, and a live progress line (PERSOx HAR-4186).
 */
export function TaskChecklist({
  tasks,
  progress,
  onAction,
  labels: labelsProp,
  className,
  ...props
}: TaskChecklistProps) {
  const kitLabels = useUixLabels();
  const text: TaskChecklistLabels = { ...DEFAULT_TASK_CHECKLIST_LABELS, ...kitLabels.taskChecklist, ...labelsProp };

  return (
    <div className={cx('uix-task-checklist', className)} {...props}>
      {progress !== undefined && (
        <p className="uix-task-checklist__progress" role="status" aria-live="polite">
          {progress}
        </p>
      )}
      <ol className="uix-task-checklist__list">
        {tasks.map((task) => (
          <li
            key={task.id}
            className="uix-task-checklist__row"
            data-overdue={task.overdue ? '' : undefined}
            data-readonly={task.readOnly ? '' : undefined}
          >
            <div className="uix-task-checklist__main">
              <div className="uix-task-checklist__head">
                <span className="uix-task-checklist__title">{task.title}</span>
                <div className="uix-task-checklist__badges">
                  <StatusPill tone={task.tone} size="sm">{task.stateLabel}</StatusPill>
                  {task.overdue && (
                    <StatusPill tone="warning" size="sm" className="uix-task-checklist__overdue">
                      {text.overdue}
                    </StatusPill>
                  )}
                </div>
              </div>
              {(task.assignee || task.dueLabel || task.evidenceLabel) && (
                <div className="uix-task-checklist__meta">
                  {task.assignee && <span className="uix-task-checklist__assignee">{task.assignee}</span>}
                  {task.dueLabel && <span className="uix-task-checklist__due">{task.dueLabel}</span>}
                  {task.evidenceLabel && (
                    <span className="uix-task-checklist__evidence">
                      <span className="uix-task-checklist__evidence-label">{`${text.evidence}: `}</span>
                      {task.evidenceLabel}
                    </span>
                  )}
                </div>
              )}
              {task.detail && (typeof task.detail === 'string'
                ? <p className="uix-task-checklist__detail">{task.detail}</p>
                : <div className="uix-task-checklist__detail">{task.detail}</div>)}
            </div>
            <div className="uix-task-checklist__trail">
              {task.readOnly ? (
                <span className="uix-task-checklist__readonly">{text.readOnly}</span>
              ) : task.actions && task.actions.length > 0 ? (
                <div className="uix-task-checklist__actions">
                  {task.actions.map((action) => (
                    <Button
                      key={action.id}
                      type="button"
                      size="sm"
                      variant={action.variant ?? (action.id === 'complete' ? 'primary' : 'secondary')}
                      disabled={action.disabled}
                      loading={action.loading}
                      aria-describedby={action.describedBy}
                      className="uix-task-checklist__action"
                      onClick={() => onAction?.(task.id, action.id)}
                    >
                      {action.label}
                    </Button>
                  ))}
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
