import { useTranslation } from 'react-i18next';
import type { TrailNextStage, TrailTask } from '../interfaces/trail.interface';
import { TrailMilestone, type TrailMilestoneKind } from './trail-milestone';
import { TrailNode } from './trail-node';

const nodeStep = 215;
const firstCenter = 100;
const upperTop = 24;
const lowerTop = 96;
const pathHeight = 336;
const nextStageGap = 180;
const nextStageWidth = 220;
const nextStageCenterY = 151;
const milestoneStep = 200;
const milestoneHalfWidth = 80;
const milestoneGap = 140;
const trailingSpace = 40;

interface PlacedNode {
  task: TrailTask;
  left: number;
  top: number;
  x: number;
  y: number;
}

function placeNodes(tasks: TrailTask[]): PlacedNode[] {
  return tasks.map((task, index) => {
    const x = firstCenter + index * nodeStep;
    const top = index % 2 === 0 ? upperTop : lowerTop;
    const y = top + (task.status === 'current' ? 52 : 42);
    return { task, left: x - 100, top, x, y };
  });
}

interface PlacedMilestone {
  key: string;
  milestone: TrailMilestoneKind;
  left: number;
  top: number;
  x: number;
  y: number;
}

function listMilestones(
  nextStage: TrailNextStage | null,
  totalStages: number,
): TrailMilestoneKind[] {
  const stages: TrailMilestoneKind[] = [];
  if (nextStage) {
    for (let index = nextStage.index + 1; index <= totalStages; index += 1) {
      stages.push({ kind: 'stage', index });
    }
  }
  return [...stages, { kind: 'finish' }];
}

function placeMilestones(milestones: TrailMilestoneKind[], firstX: number): PlacedMilestone[] {
  return milestones.map((milestone, index) => {
    const x = firstX + index * milestoneStep;
    const top = index % 2 === 0 ? upperTop : lowerTop;
    return {
      key: milestone.kind === 'stage' ? `stage-${String(milestone.index)}` : 'finish',
      milestone,
      left: x - milestoneHalfWidth,
      top,
      x,
      y: top + 42,
    };
  });
}

interface Segment {
  key: string;
  d: string;
  solid: boolean;
}

function curve(from: { x: number; y: number }, to: { x: number; y: number }): string {
  const middle = (from.x + to.x) / 2;
  return `M${from.x} ${from.y} C${middle} ${from.y} ${middle} ${to.y} ${to.x} ${to.y}`;
}

export interface TrailPathProps {
  tasks: TrailTask[];
  nextStage: TrailNextStage | null;
  totalStages: number;
}

export function TrailPath({ tasks, nextStage, totalStages }: TrailPathProps) {
  const { t } = useTranslation('trail');
  const nodes = placeNodes(tasks);
  const last = nodes[nodes.length - 1];
  const nextStageLeft = (last?.x ?? firstCenter) + nextStageGap;
  const firstMilestoneX = nextStage
    ? nextStageLeft + nextStageWidth + milestoneGap
    : (last?.x ?? firstCenter) + nodeStep;
  const milestones = placeMilestones(listMilestones(nextStage, totalStages), firstMilestoneX);
  const lastMilestone = milestones[milestones.length - 1];
  const width = (lastMilestone?.x ?? firstMilestoneX) + milestoneHalfWidth + trailingSpace;
  const segments: Segment[] = nodes.slice(1).map((node, index) => {
    const previous = nodes[index];
    return {
      key: node.task.id,
      d: curve(previous ?? node, node),
      solid: node.task.status !== 'locked',
    };
  });
  if (nextStage && last) {
    segments.push({
      key: 'next-stage',
      d: curve(last, { x: nextStageLeft + 10, y: nextStageCenterY }),
      solid: false,
    });
  }
  milestones.forEach((milestone, index) => {
    const previous = milestones[index - 1];
    const from = previous
      ? { x: previous.x, y: previous.y }
      : nextStage
        ? { x: nextStageLeft + nextStageWidth - 10, y: nextStageCenterY }
        : last;
    if (!from) return;
    segments.push({ key: `to-${milestone.key}`, d: curve(from, milestone), solid: false });
  });
  return (
    <div className="relative" style={{ width, height: pathHeight }}>
      <svg
        width={width}
        height={pathHeight}
        viewBox={`0 0 ${width} ${pathHeight}`}
        aria-hidden="true"
        className="absolute inset-0"
      >
        {segments.map((segment) => (
          <path
            key={segment.key}
            d={segment.d}
            fill="none"
            strokeLinecap="round"
            className={segment.solid ? 'stroke-teal' : 'stroke-control'}
            strokeWidth={segment.solid ? 7 : 5}
            strokeDasharray={segment.solid ? undefined : '1 13'}
          />
        ))}
      </svg>
      <ol className="m-0 list-none p-0">
        {nodes.map((node) => (
          <li key={node.task.id}>
            <TrailNode task={node.task} left={node.left} top={node.top} />
          </li>
        ))}
      </ol>
      {nextStage ? (
        <div
          role="img"
          aria-label={t('path.nextStageLabel', { index: nextStage.index })}
          className="absolute box-border flex h-[190px] w-[220px] flex-col justify-center gap-1.5 rounded-28 border-[3px] border-dashed border-control bg-sunken p-5"
          style={{ left: nextStageLeft, top: nextStageCenterY - 95 }}
        >
          <span className="text-kick font-semibold text-muted">
            {t('path.nextStage', { index: nextStage.index })}
          </span>
          <span className="font-display text-t3 font-extrabold">
            {t('path.nextStageOpens', { previous: nextStage.index - 1 })}
          </span>
          <span className="font-mono text-mono text-muted">
            {t('path.nextStageXp', { xp: nextStage.bonusXp })}
          </span>
        </div>
      ) : null}
      {milestones.map((milestone) => (
        <TrailMilestone
          key={milestone.key}
          milestone={milestone.milestone}
          left={milestone.left}
          top={milestone.top}
        />
      ))}
    </div>
  );
}
