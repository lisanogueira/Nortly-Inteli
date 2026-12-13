import type { DraftDocument, DraftIssue, DraftQuestion } from '../interfaces/draft.interface';
import { questionsPerTask } from './draft-defaults';

const limits = {
  stages: { min: 1, max: 12 },
  tasks: { min: 1, max: 8 },
  xp: { min: 30, max: 60 },
  options: { min: 2, max: 5 },
};

type Path = (string | number)[];

function issue(path: Path, code: string): DraftIssue {
  return { path, code, message: code };
}

function blank(value: string): boolean {
  return value.trim() === '';
}

function isHttps(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

function questionIssues(question: DraftQuestion, path: Path): DraftIssue[] {
  const found: DraftIssue[] = [];
  if (blank(question.prompt)) found.push(issue([...path, 'prompt'], 'required'));
  if (blank(question.explanation)) found.push(issue([...path, 'explanation'], 'required'));
  const count = question.options.length;
  if (count < limits.options.min || count > limits.options.max)
    found.push(issue([...path, 'options'], 'options_count'));
  if (question.options.filter((option) => option.correct).length !== 1)
    found.push(issue([...path, 'options'], 'single_correct'));
  question.options.forEach((option, index) => {
    if (blank(option.label)) found.push(issue([...path, 'options', index, 'label'], 'required'));
  });
  return found;
}

export function publishIssues(document: DraftDocument, needsOrigin: boolean): DraftIssue[] {
  const found: DraftIssue[] = [];
  if (blank(document.summary)) found.push(issue(['summary'], 'required'));
  const stageCount = document.stages.length;
  if (stageCount < limits.stages.min || stageCount > limits.stages.max)
    found.push(issue(['stages'], 'stages_count'));
  document.stages.forEach((stage, stageIndex) => {
    const stagePath: Path = ['stages', stageIndex];
    if (needsOrigin && stage.originId === undefined)
      found.push(issue([...stagePath, 'originId'], 'origin_required'));
    if (blank(stage.title)) found.push(issue([...stagePath, 'title'], 'required'));
    if (blank(stage.description)) found.push(issue([...stagePath, 'description'], 'required'));
    const taskCount = stage.tasks.length;
    if (taskCount < limits.tasks.min || taskCount > limits.tasks.max)
      found.push(issue([...stagePath, 'tasks'], 'tasks_count'));
    stage.tasks.forEach((task, taskIndex) => {
      const taskPath: Path = [...stagePath, 'tasks', taskIndex];
      if (needsOrigin && task.originId === undefined)
        found.push(issue([...taskPath, 'originId'], 'origin_required'));
      (['title', 'topic', 'headline'] as const).forEach((field) => {
        if (blank(task[field])) found.push(issue([...taskPath, field], 'required'));
      });
      if (task.xp < limits.xp.min || task.xp > limits.xp.max)
        found.push(issue([...taskPath, 'xp'], 'xp_range'));
      if (task.questions.length !== questionsPerTask)
        found.push(issue([...taskPath, 'questions'], 'questions_count'));
      task.questions.forEach((question, questionIndex) => {
        found.push(...questionIssues(question, [...taskPath, 'questions', questionIndex]));
      });
    });
    stage.materials.forEach((material, index) => {
      if (!isHttps(material.url))
        found.push(issue([...stagePath, 'materials', index, 'url'], 'https_url'));
    });
    stage.certifications.forEach((certification, index) => {
      if (!isHttps(certification.url))
        found.push(issue([...stagePath, 'certifications', index, 'url'], 'https_url'));
    });
  });
  return found;
}

export interface IssuePlace {
  stage: number | null;
  task: number | null;
}

export function locateIssue(path: Path): IssuePlace {
  const stage = path[0] === 'stages' && typeof path[1] === 'number' ? path[1] : null;
  const task =
    stage !== null && path[2] === 'tasks' && typeof path[3] === 'number' ? path[3] : null;
  return { stage, task };
}
