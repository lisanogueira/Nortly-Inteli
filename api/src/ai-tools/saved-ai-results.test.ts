import { fakeDatabase } from '../../test/fakes/database';
import { FakeInterviewRepository } from '../../test/fakes/interview-repository';
import { FakeResumeAnalysisRepository } from '../../test/fakes/resume-analysis-repository';
import { SavedAiResults } from './saved-ai-results';

async function setup() {
  const analyses = new FakeResumeAnalysisRepository();
  const interviews = new FakeInterviewRepository();
  const database = fakeDatabase();
  const results = new SavedAiResults(analyses, interviews);
  const at = new Date('2026-10-21T15:00:00Z');
  await analyses.create(undefined, {
    id: 'a1',
    userId: 'u1',
    score: 70,
    suggestions: [],
    verdict: null,
    gaps: [],
    jobMatch: null,
    atsChecks: [],
    modelId: 'heuristic',
    careerId: 'eixo-prova',
    withJobDescription: false,
    createdAt: at,
  });
  await analyses.create(undefined, {
    id: 'a2',
    userId: 'u1',
    score: 80,
    suggestions: [],
    verdict: null,
    gaps: [],
    jobMatch: null,
    atsChecks: [],
    modelId: 'heuristic',
    careerId: 'eixo-prova',
    withJobDescription: false,
    createdAt: at,
  });
  await interviews.create(undefined, { id: 'i1', userId: 'u1', questionIds: [], startedAt: at });
  await interviews.create(undefined, { id: 'i2', userId: 'u1', questionIds: [], startedAt: at });
  await interviews.complete(undefined, 'u1', 'i1', { score: 60, suggestions: [], at });
  return { results, database };
}

it('counts analyses and completed interviews only', async () => {
  const { results, database } = await setup();
  await expect(database.transaction((tx) => results.counts(tx, 'u1'))).resolves.toEqual({
    resume: 2,
    interview: 1,
  });
});

it('clears one kind at a time', async () => {
  const { results, database } = await setup();
  await database.transaction((tx) => results.clear(tx, 'u1', 'resume'));
  await expect(database.transaction((tx) => results.counts(tx, 'u1'))).resolves.toEqual({
    resume: 0,
    interview: 1,
  });
  await database.transaction((tx) => results.clear(tx, 'u1', 'interview'));
  await expect(database.transaction((tx) => results.counts(tx, 'u1'))).resolves.toEqual({
    resume: 0,
    interview: 0,
  });
});
