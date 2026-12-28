import { useState } from 'react';
import {
  activityFields,
  checksFor,
  emptyActivity,
  maxActivities,
  type Activity,
  type ActivityField,
} from '../domain/activity';

const storageKey = 'nortly.portfolio.activities';

function isActivity(value: unknown): value is Activity {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record['id'] === 'string' &&
    activityFields.every((field) => typeof record[field] === 'string')
  );
}

function readActivities(): Activity[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isActivity).slice(0, maxActivities) : [];
  } catch {
    return [];
  }
}

function newActivityId(): string {
  return `${String(Date.now())}-${String(Math.round(Math.random() * 1e6))}`;
}

export function usePortfolio() {
  const [activities, setActivities] = useState<Activity[]>(readActivities);
  const save = (next: Activity[]) => {
    setActivities(next);
    window.localStorage.setItem(storageKey, JSON.stringify(next));
  };
  const ready = activities.filter((activity) =>
    Object.values(checksFor(activity)).every(Boolean),
  ).length;
  return {
    activities,
    ready,
    canAdd: activities.length < maxActivities,
    add: () => {
      if (activities.length >= maxActivities) return;
      save([...activities, emptyActivity(newActivityId())]);
    },
    update: (id: string, field: ActivityField, value: string) => {
      save(
        activities.map((activity) =>
          activity.id === id ? { ...activity, [field]: value } : activity,
        ),
      );
    },
    remove: (id: string) => {
      save(activities.filter((activity) => activity.id !== id));
    },
  };
}

export type PortfolioController = ReturnType<typeof usePortfolio>;
