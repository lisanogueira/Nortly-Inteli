import { useState } from 'react';
import { formatDate } from '@/shared/lib/format';
import {
  checklistGroups,
  stepStatus,
  timeline2027,
  totalItems,
  type StepStatus,
  type TimelineStepId,
} from '../domain/edital-data';

const storageKey = 'nortly.edital.checklist';

function readChecked(): string[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export interface TimelineRow {
  id: TimelineStepId;
  range: string;
  status: StepStatus;
}

function nextYear(date: string): string {
  return `${String(Number(date.slice(0, 4)) + 1)}${date.slice(4)}`;
}

export function useEditalPage() {
  const [checked, setChecked] = useState<string[]>(readChecked);
  const today = new Date().toISOString().slice(0, 10);
  const selectionEnd = timeline2027.find((step) => step.id === 'primeiraChamada')?.end ?? '';
  const estimated = today > selectionEnd;
  const steps = estimated
    ? timeline2027.map((step) => ({
        ...step,
        start: nextYear(step.start),
        end: nextYear(step.end),
      }))
    : timeline2027;
  const rows: TimelineRow[] = steps.map((step) => ({
    id: step.id,
    range:
      step.start === step.end
        ? formatDate(`${step.start}T12:00:00Z`)
        : `${formatDate(`${step.start}T12:00:00Z`)} – ${formatDate(`${step.end}T12:00:00Z`)}`,
    status: stepStatus(step, today),
  }));
  return {
    rows,
    estimated,
    groups: checklistGroups,
    isChecked: (key: string) => checked.includes(key),
    toggle: (key: string) => {
      const next = checked.includes(key)
        ? checked.filter((item) => item !== key)
        : [...checked, key];
      setChecked(next);
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    },
    done: checked.length,
    total: totalItems,
  };
}

export type EditalPageController = ReturnType<typeof useEditalPage>;
