import { z } from 'zod';

const reason = z.string().trim().min(8).max(500);
const partnerFields = {
  name: z.string().trim().min(2).max(80),
  url: z.url().refine((value) => value.startsWith('https://')),
};
const noticeFields = {
  title: z.string().trim().min(3).max(100),
  text: z.string().trim().min(5).max(500),
};

export const flagBodySchema = z.object({ enabled: z.boolean(), reason, version: z.number() });
export const partnerCreateSchema = z.object(partnerFields);
export const partnerUpdateSchema = z.object({
  name: partnerFields.name.optional(),
  url: partnerFields.url.optional(),
  active: z.boolean().optional(),
  version: z.number(),
});
export const noticeCreateSchema = z.object(noticeFields);
export const noticeUpdateSchema = z.object({
  title: noticeFields.title.optional(),
  text: noticeFields.text.optional(),
  version: z.number(),
});
export const versionBodySchema = z.object({ version: z.number() });

export interface MockFlag {
  key: 'resume_analysis' | 'interview' | 'room_creation';
  label: string;
  detail: string;
  enabled: boolean;
  version: number;
  updatedAt: string;
}

export interface MockPartner {
  id: string;
  name: string;
  url: string;
  active: boolean;
  materials: number;
  version: number;
}

export interface MockNotice {
  id: string;
  title: string;
  text: string;
  status: 'draft' | 'published' | 'retired';
  version: number;
  publishedAt: string | null;
  retiredAt: string | null;
}

const longAgo = '2026-10-01T12:00:00.000Z';

export const flags: MockFlag[] = [
  {
    key: 'room_creation',
    label: 'Salas de estudo',
    detail: 'Desligar impede novas salas. Salas abertas continuam.',
    enabled: true,
    version: 1,
    updatedAt: longAgo,
  },
  {
    key: 'interview',
    label: 'Entrevista por voz',
    detail: 'Desligar impede novas entrevistas. A que já começou termina.',
    enabled: true,
    version: 1,
    updatedAt: longAgo,
  },
  {
    key: 'resume_analysis',
    label: 'Análise de currículo',
    detail: 'Desligar impede novas análises. Resultados salvos continuam.',
    enabled: true,
    version: 1,
    updatedAt: longAgo,
  },
];

export const partners: MockPartner[] = [
  {
    id: '01jc0partner000000000000001',
    name: 'Curso Alfa',
    url: 'https://example.com/curso-alfa',
    active: true,
    materials: 12,
    version: 1,
  },
  {
    id: '01jc0partner000000000000002',
    name: 'Vagas Sul',
    url: 'https://example.com/vagas-sul',
    active: true,
    materials: 4,
    version: 1,
  },
  {
    id: '01jc0partner000000000000003',
    name: 'Livraria Dev',
    url: 'https://example.com/livraria-dev',
    active: false,
    materials: 0,
    version: 2,
  },
];

export const notices: MockNotice[] = [
  {
    id: '01jc0notice0000000000000001',
    title: 'Novas trilhas chegando',
    text: 'Explore as novidades e continue sua jornada na carreira tech.',
    status: 'draft',
    version: 1,
    publishedAt: null,
    retiredAt: null,
  },
  {
    id: '01jc0notice0000000000000002',
    title: 'Manutenção programada',
    text: 'Sábado de madrugada o app pode ficar indisponível por alguns minutos.',
    status: 'retired',
    version: 3,
    publishedAt: '2026-09-20T12:00:00.000Z',
    retiredAt: '2026-09-22T12:00:00.000Z',
  },
];
