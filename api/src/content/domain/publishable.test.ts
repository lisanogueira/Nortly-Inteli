import { seedCareerDocument } from '../../../test/catalog-document';
import type { CareerDraftDocument, DraftStage, DraftTask } from './career-document';
import { publishIssues } from './publishable';

function validDocument(): CareerDraftDocument {
  const document = seedCareerDocument('eixo-prova');
  const certification = {
    name: 'Certificado de exemplo',
    issuer: 'Nortly',
    price: 'free' as const,
    url: 'https://example.com/certificado',
  };
  return {
    ...document,
    stages: document.stages.map((stage) => ({ ...stage, certifications: [certification] })),
  };
}

function stageOf(document: CareerDraftDocument, index = 0): DraftStage {
  const stage = document.stages[index];
  if (!stage) throw new Error('document without stage');
  return stage;
}

function taskOf(document: CareerDraftDocument, stageIndex = 0, index = 0): DraftTask {
  const task = stageOf(document, stageIndex).tasks[index];
  if (!task) throw new Error('document without task');
  return task;
}

function codes(document: CareerDraftDocument): string[] {
  return publishIssues(document).map((issue) => `${issue.code}@${issue.path.join('.')}`);
}

describe('seed catalog', () => {
  it.each(['eixo-prova', 'eixo-perfil', 'eixo-projeto'])('has no issue for %s', (careerId) => {
    expect(publishIssues(seedCareerDocument(careerId))).toEqual([]);
  });
});

describe('stages', () => {
  it('needs between 1 and 12', () => {
    const empty = { ...validDocument(), stages: [] };
    expect(codes(empty)).toEqual(['stages_count@stages']);
    const stages = Array.from({ length: 13 }, () => stageOf(validDocument()));
    expect(codes({ ...validDocument(), stages })).toEqual(['stages_count@stages']);
    expect(codes({ ...validDocument(), stages: stages.slice(0, 12) })).toEqual([]);
    expect(codes({ ...validDocument(), stages: stages.slice(0, 1) })).toEqual([]);
  });

  it('needs between 1 and 8 tasks', () => {
    const document = validDocument();
    const stage = stageOf(document);
    const tasks = Array.from({ length: 9 }, () => taskOf(document));
    expect(codes({ ...document, stages: [{ ...stage, tasks: [] }] })).toEqual([
      'tasks_count@stages.0.tasks',
    ]);
    expect(codes({ ...document, stages: [{ ...stage, tasks }] })).toEqual([
      'tasks_count@stages.0.tasks',
    ]);
    expect(codes({ ...document, stages: [{ ...stage, tasks: tasks.slice(0, 8) }] })).toEqual([]);
  });
});

describe('tasks', () => {
  function withTask(change: Partial<DraftTask>): CareerDraftDocument {
    const document = validDocument();
    const stage = stageOf(document);
    const [first, ...rest] = stage.tasks;
    if (!first) throw new Error('document without task');
    return { ...document, stages: [{ ...stage, tasks: [{ ...first, ...change }, ...rest] }] };
  }

  it('keeps xp between 30 and 60', () => {
    expect(codes(withTask({ xp: 29 }))).toEqual(['xp_range@stages.0.tasks.0.xp']);
    expect(codes(withTask({ xp: 61 }))).toEqual(['xp_range@stages.0.tasks.0.xp']);
    expect(codes(withTask({ xp: 30 }))).toEqual([]);
    expect(codes(withTask({ xp: 60 }))).toEqual([]);
  });

  it('asks for exactly 3 questions', () => {
    const questions = taskOf(validDocument()).questions;
    expect(codes(withTask({ questions: questions.slice(0, 2) }))).toEqual([
      'questions_count@stages.0.tasks.0.questions',
    ]);
    const first = questions[0];
    if (!first) throw new Error('task without question');
    expect(codes(withTask({ questions: [...questions, first] }))).toEqual([
      'questions_count@stages.0.tasks.0.questions',
    ]);
  });

  it('asks for text, positive minutes and at least one reading paragraph', () => {
    expect(codes(withTask({ title: '  ' }))).toEqual(['required@stages.0.tasks.0.title']);
    expect(codes(withTask({ topic: '' }))).toEqual(['required@stages.0.tasks.0.topic']);
    expect(codes(withTask({ headline: '' }))).toEqual(['required@stages.0.tasks.0.headline']);
    expect(codes(withTask({ minutes: 0 }))).toEqual(['positive@stages.0.tasks.0.minutes']);
    expect(codes(withTask({ readingMinutes: 0 }))).toEqual([
      'positive@stages.0.tasks.0.readingMinutes',
    ]);
    expect(codes(withTask({ reading: [] }))).toEqual(['required@stages.0.tasks.0.reading']);
    expect(codes(withTask({ reading: [''] }))).toEqual(['required@stages.0.tasks.0.reading.0']);
  });

  it('refuses text above the size limit', () => {
    expect(codes(withTask({ title: 'x'.repeat(141) }))).toEqual([
      'too_long@stages.0.tasks.0.title',
    ]);
    expect(codes(withTask({ title: 'x'.repeat(140) }))).toEqual([]);
  });
});

describe('questions', () => {
  function withOptions(options: { label: string; correct: boolean }[]): CareerDraftDocument {
    const document = validDocument();
    const stage = stageOf(document);
    const task = taskOf(document);
    const [question, ...others] = task.questions;
    if (!question) throw new Error('task without question');
    const questions = [{ ...question, options }, ...others];
    return {
      ...document,
      stages: [{ ...stage, tasks: [{ ...task, questions }, ...stage.tasks.slice(1)] }],
    };
  }

  const base = 'stages.0.tasks.0.questions.0.options';

  it('needs between 2 and 5 options', () => {
    const option = (n: number, correct = false) => ({ label: `Opção ${n}`, correct });
    expect(codes(withOptions([option(1, true)]))).toEqual([`options_count@${base}`]);
    expect(
      codes(withOptions([option(1, true), option(2), option(3), option(4), option(5), option(6)])),
    ).toEqual([`options_count@${base}`]);
    expect(codes(withOptions([option(1, true), option(2)]))).toEqual([]);
    expect(
      codes(withOptions([option(1, true), option(2), option(3), option(4), option(5)])),
    ).toEqual([]);
  });

  it('needs exactly one correct option', () => {
    const none = [
      { label: 'A', correct: false },
      { label: 'B', correct: false },
    ];
    const two = [
      { label: 'A', correct: true },
      { label: 'B', correct: true },
    ];
    expect(codes(withOptions(none))).toEqual([`correct_option@${base}`]);
    expect(codes(withOptions(two))).toEqual([`correct_option@${base}`]);
  });

  it('asks for the option label', () => {
    expect(
      codes(
        withOptions([
          { label: '', correct: true },
          { label: 'B', correct: false },
        ]),
      ),
    ).toEqual([`required@${base}.0.label`]);
  });
});

describe('career and resources', () => {
  it('asks for summary and day to day', () => {
    expect(codes({ ...validDocument(), summary: '' })).toEqual(['required@summary']);
    expect(codes({ ...validDocument(), dayToDay: [] })).toEqual(['required@dayToDay']);
    expect(codes({ ...validDocument(), dayToDay: ['a', ' '] })).toEqual(['required@dayToDay.1']);
  });

  it('asks for stage text', () => {
    const document = validDocument();
    const stage = stageOf(document);
    expect(codes({ ...document, stages: [{ ...stage, title: '' }] })).toEqual([
      'required@stages.0.title',
    ]);
    expect(codes({ ...document, stages: [{ ...stage, description: '' }] })).toEqual([
      'required@stages.0.description',
    ]);
  });

  it('accepts only https urls on materials and certifications', () => {
    const document = validDocument();
    const stage = stageOf(document);
    const [material, ...materials] = stage.materials;
    const [certification, ...certifications] = stage.certifications;
    if (!material || !certification) throw new Error('stage without resources');
    const withMaterialUrl = (url: string): CareerDraftDocument => ({
      ...document,
      stages: [{ ...stage, materials: [{ ...material, url }, ...materials] }],
    });
    const withCertificationUrl = (url: string): CareerDraftDocument => ({
      ...document,
      stages: [{ ...stage, certifications: [{ ...certification, url }, ...certifications] }],
    });
    expect(codes(withMaterialUrl('http://exemplo.com'))).toEqual([
      'url_https@stages.0.materials.0.url',
    ]);
    expect(codes(withMaterialUrl('não é url'))).toEqual(['url_https@stages.0.materials.0.url']);
    expect(codes(withMaterialUrl(''))).toEqual(['required@stages.0.materials.0.url']);
    expect(codes(withMaterialUrl('https://exemplo.com/a'))).toEqual([]);
    expect(codes(withCertificationUrl('ftp://exemplo.com'))).toEqual([
      'url_https@stages.0.certifications.0.url',
    ]);
  });

  it('asks for recommendation text only when there is one', () => {
    const document = validDocument();
    const stage = stageOf(document);
    expect(codes({ ...document, stages: [{ ...stage, recommendation: null }] })).toEqual([]);
    expect(
      codes({
        ...document,
        stages: [{ ...stage, recommendation: { mentorId: 'm', materialTitle: 'T', quote: '' } }],
      }),
    ).toEqual(['required@stages.0.recommendation.quote']);
  });

  it('reports every issue of an empty career', () => {
    expect(codes({ summary: '', dayToDay: [], stages: [] }).sort()).toEqual(
      ['required@dayToDay', 'required@summary', 'stages_count@stages'].sort(),
    );
  });
});
