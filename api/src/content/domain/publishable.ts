import { catalogRules } from '../../config/catalog-rules';
import type {
  CareerDraftDocument,
  DraftIssue,
  DraftMaterial,
  DraftStage,
  DraftTask,
} from './career-document';

type Path = (string | number)[];

const { publish, text } = catalogRules;

class IssueList {
  readonly issues: DraftIssue[] = [];

  add(path: Path, code: string, message: string): void {
    this.issues.push({ path, code, message });
  }

  required(path: Path, value: string, limit: number): void {
    const length = value.trim().length;
    if (length === 0) this.add(path, 'required', 'This field is required');
    else if (value.length > limit) this.add(path, 'too_long', `At most ${limit} characters`);
  }

  url(path: Path, value: string): void {
    if (value.trim().length === 0) {
      this.add(path, 'required', 'This field is required');
      return;
    }
    if (value.length > text.url || !isHttps(value)) {
      this.add(path, 'url_https', 'Use an https URL');
    }
  }

  positive(path: Path, value: number): void {
    if (value < 1) this.add(path, 'positive', 'Must be greater than zero');
  }
}

function isHttps(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function checkTask(list: IssueList, task: DraftTask, base: Path): void {
  list.required([...base, 'title'], task.title, text.taskTitle);
  list.required([...base, 'topic'], task.topic, text.topic);
  list.required([...base, 'headline'], task.headline, text.headline);
  if (task.xp < publish.xp.min || task.xp > publish.xp.max) {
    list.add(
      [...base, 'xp'],
      'xp_range',
      `XP must be between ${publish.xp.min} and ${publish.xp.max}`,
    );
  }
  list.positive([...base, 'minutes'], task.minutes);
  list.positive([...base, 'readingMinutes'], task.readingMinutes);
  if (task.reading.length < publish.readingMin) {
    list.add([...base, 'reading'], 'required', 'Add at least one reading paragraph');
  }
  for (const [index, paragraph] of task.reading.entries()) {
    list.required([...base, 'reading', index], paragraph, text.readingParagraph);
  }
  if (task.questions.length !== publish.questionsPerTask) {
    list.add(
      [...base, 'questions'],
      'questions_count',
      `A task needs exactly ${publish.questionsPerTask} questions`,
    );
  }
  for (const [questionIndex, question] of task.questions.entries()) {
    const questionPath = [...base, 'questions', questionIndex];
    list.required([...questionPath, 'prompt'], question.prompt, text.prompt);
    list.required([...questionPath, 'explanation'], question.explanation, text.explanation);
    const optionsPath = [...questionPath, 'options'];
    if (
      question.options.length < publish.options.min ||
      question.options.length > publish.options.max
    ) {
      list.add(
        optionsPath,
        'options_count',
        `A question needs between ${publish.options.min} and ${publish.options.max} options`,
      );
    }
    if (question.options.filter((option) => option.correct).length !== 1) {
      list.add(optionsPath, 'correct_option', 'Mark exactly one correct option');
    }
    for (const [optionIndex, option] of question.options.entries()) {
      list.required([...optionsPath, optionIndex, 'label'], option.label, text.option);
    }
  }
}

function checkMaterial(list: IssueList, material: DraftMaterial, base: Path): void {
  list.required([...base, 'title'], material.title, text.materialTitle);
  list.required([...base, 'source'], material.source, text.source);
  list.positive([...base, 'durationMinutes'], material.durationMinutes);
  list.url([...base, 'url'], material.url);
}

function checkStage(list: IssueList, stage: DraftStage, base: Path): void {
  list.required([...base, 'title'], stage.title, text.stageTitle);
  list.required([...base, 'description'], stage.description, text.stageDescription);
  if (
    stage.tasks.length < publish.tasksPerStage.min ||
    stage.tasks.length > publish.tasksPerStage.max
  ) {
    list.add(
      [...base, 'tasks'],
      'tasks_count',
      `A stage needs between ${publish.tasksPerStage.min} and ${publish.tasksPerStage.max} tasks`,
    );
  }
  for (const [index, task] of stage.tasks.entries())
    checkTask(list, task, [...base, 'tasks', index]);
  for (const [index, material] of stage.materials.entries()) {
    checkMaterial(list, material, [...base, 'materials', index]);
  }
  for (const [index, certification] of stage.certifications.entries()) {
    const path = [...base, 'certifications', index];
    list.required([...path, 'name'], certification.name, text.certificationName);
    list.required([...path, 'issuer'], certification.issuer, text.issuer);
    list.url([...path, 'url'], certification.url);
  }
  const { recommendation } = stage;
  if (recommendation) {
    const path = [...base, 'recommendation'];
    list.required([...path, 'mentorId'], recommendation.mentorId, text.id);
    list.required([...path, 'materialTitle'], recommendation.materialTitle, text.materialTitle);
    list.required([...path, 'quote'], recommendation.quote, text.quote);
  }
}

export function publishIssues(document: CareerDraftDocument): DraftIssue[] {
  const list = new IssueList();
  list.required(['summary'], document.summary, text.summary);
  if (document.dayToDay.length < publish.dayToDayMin) {
    list.add(['dayToDay'], 'required', 'Add at least one day-to-day item');
  }
  for (const [index, item] of document.dayToDay.entries()) {
    list.required(['dayToDay', index], item, text.dayToDayItem);
  }
  if (document.stages.length < publish.stages.min || document.stages.length > publish.stages.max) {
    list.add(
      ['stages'],
      'stages_count',
      `A career needs between ${publish.stages.min} and ${publish.stages.max} stages`,
    );
  }
  for (const [index, stage] of document.stages.entries())
    checkStage(list, stage, ['stages', index]);
  return list.issues;
}
