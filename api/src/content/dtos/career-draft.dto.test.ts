import { seedCareerDocument } from '../../../test/catalog-document';
import { careerDraftDocumentSchema, emptyDraftContent } from './career-draft.dto';

it('accepts an empty and an incomplete document', () => {
  expect(careerDraftDocumentSchema.safeParse(emptyDraftContent()).success).toBe(true);
  const incomplete = {
    summary: '',
    dayToDay: [''],
    stages: [
      {
        title: '',
        description: '',
        tasks: [
          {
            title: '',
            topic: '',
            headline: '',
            xp: 0,
            minutes: 0,
            readingMinutes: 0,
            reading: [],
            mentorId: null,
            questions: [{ prompt: '', explanation: '', options: [] }],
          },
        ],
        materials: [],
        certifications: [],
        recommendation: null,
      },
    ],
  };
  expect(careerDraftDocumentSchema.safeParse(incomplete).success).toBe(true);
});

it('round-trips a full seed document', () => {
  const document = seedCareerDocument('eixo-perfil');
  expect(careerDraftDocumentSchema.parse(document)).toEqual(document);
});

it('rejects wrong types and sizes above the limits', () => {
  const document = seedCareerDocument('eixo-perfil');
  expect(
    careerDraftDocumentSchema.safeParse({ ...document, summary: 'x'.repeat(601) }).success,
  ).toBe(false);
  expect(careerDraftDocumentSchema.safeParse({ ...document, summary: 1 }).success).toBe(false);
  expect(careerDraftDocumentSchema.safeParse({ ...document, stages: 'x' }).success).toBe(false);
  const tooMany = Array.from({ length: 31 }, () => document.stages[0]);
  expect(careerDraftDocumentSchema.safeParse({ ...document, stages: tooMany }).success).toBe(false);
});

it('drops unknown keys and keeps the origin ids', () => {
  const parsed = careerDraftDocumentSchema.parse({
    ...seedCareerDocument('eixo-perfil'),
    extra: 1,
  });
  expect('extra' in parsed).toBe(false);
  expect(parsed.stages[0]?.originId).toBeDefined();
});
