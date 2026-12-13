import { http, HttpResponse } from 'msw';
import type { ZodType } from 'zod';
import { record } from './control-fixtures/team-fixture';
import {
  flagBodySchema,
  flags,
  noticeCreateSchema,
  noticeUpdateSchema,
  notices,
  partnerCreateSchema,
  partnerUpdateSchema,
  partners,
  versionBodySchema,
  type MockNotice,
} from './control-fixtures/settings-fixture';
import { coded, mockGate, readPreviewSession, scenarioOf } from './access';

const actorName = () => readPreviewSession()?.name ?? 'Fundador(a)';
const invalid = () => coded(422, 'invalid_body', 'Pedido inválido');

function mismatch(request: Request, item: { version: number }, version: number, status: string) {
  return version !== item.version || scenarioOf(request) === 'conflict'
    ? coded(409, 'stale_version', 'Item alterado por outra pessoa', {
        currentVersion: item.version,
        status,
      })
    : null;
}

async function parsed<T>(request: Request, schema: ZodType<T>) {
  const result = schema.safeParse(await request.json());
  return result.success ? result.data : null;
}

function noticeRoute(route: string, run: (notice: MockNotice, version: number) => Response) {
  return http.post(`/__admin/settings/notices/:noticeId/${route}`, async ({ request, params }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const body = await parsed(request, versionBodySchema);
    if (!body) return invalid();
    const notice = notices.find((item) => item.id === params['noticeId']);
    if (!notice) return coded(404, 'notice_not_found', 'Aviso não encontrado');
    const conflict = mismatch(request, notice, body.version, notice.status);
    return conflict ?? run(notice, body.version);
  });
}

export const settingsHandlers = [
  http.get('/__admin/settings', ({ request }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    return HttpResponse.json({
      flags,
      partners: scenarioOf(request) === 'empty' ? [] : partners,
      notices,
    });
  }),
  http.put('/__admin/settings/flags/:key', async ({ request, params }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const body = await parsed(request, flagBodySchema);
    if (!body) return invalid();
    const flag = flags.find((item) => item.key === params['key']);
    if (!flag) return coded(404, 'flag_not_found', 'Recurso não encontrado');
    const conflict = mismatch(request, flag, body.version, flag.enabled ? 'enabled' : 'disabled');
    if (conflict) return conflict;
    flag.enabled = body.enabled;
    flag.version += 1;
    flag.updatedAt = new Date().toISOString();
    record(
      body.enabled ? 'Recurso ligado' : 'Recurso desligado',
      flag.key,
      actorName(),
      body.reason,
      'flag',
    );
    return HttpResponse.json(flag);
  }),
  http.post('/__admin/settings/partners', async ({ request }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const body = await parsed(request, partnerCreateSchema);
    if (!body) return invalid();
    const partner = { id: crypto.randomUUID(), ...body, active: true, materials: 0, version: 1 };
    partners.push(partner);
    record('Parceria adicionada', partner.id, actorName(), undefined, 'partner');
    return HttpResponse.json(partner);
  }),
  http.put('/__admin/settings/partners/:partnerId', async ({ request, params }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const body = await parsed(request, partnerUpdateSchema);
    if (!body) return invalid();
    const partner = partners.find((item) => item.id === params['partnerId']);
    if (!partner) return coded(404, 'partner_not_found', 'Parceria não encontrada');
    const conflict = mismatch(request, partner, body.version, partner.active ? 'active' : 'paused');
    if (conflict) return conflict;
    if (body.name !== undefined) partner.name = body.name;
    if (body.url !== undefined) partner.url = body.url;
    if (body.active !== undefined) partner.active = body.active;
    partner.version += 1;
    record('Parceria alterada', partner.id, actorName(), undefined, 'partner');
    return HttpResponse.json(partner);
  }),
  http.post('/__admin/settings/notices', async ({ request }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const body = await parsed(request, noticeCreateSchema);
    if (!body) return invalid();
    const notice: MockNotice = {
      id: crypto.randomUUID(),
      ...body,
      status: 'draft',
      version: 1,
      publishedAt: null,
      retiredAt: null,
    };
    notices.push(notice);
    record('Rascunho de aviso criado', notice.id, actorName(), undefined, 'notice');
    return HttpResponse.json(notice);
  }),
  http.put('/__admin/settings/notices/:noticeId', async ({ request, params }) => {
    const denied = mockGate(request, true);
    if (denied) return denied;
    const body = await parsed(request, noticeUpdateSchema);
    if (!body) return invalid();
    const notice = notices.find((item) => item.id === params['noticeId']);
    if (!notice) return coded(404, 'notice_not_found', 'Aviso não encontrado');
    const conflict = mismatch(request, notice, body.version, notice.status);
    if (conflict) return conflict;
    if (notice.status !== 'draft')
      return coded(409, 'notice_not_draft', 'Só rascunhos podem ser editados');
    if (body.title !== undefined) notice.title = body.title;
    if (body.text !== undefined) notice.text = body.text;
    notice.version += 1;
    record('Rascunho de aviso editado', notice.id, actorName(), undefined, 'notice');
    return HttpResponse.json(notice);
  }),
  noticeRoute('publish', (notice) => {
    const now = new Date().toISOString();
    notices
      .filter((item) => item.status === 'published')
      .forEach((item) => {
        item.status = 'retired';
        item.retiredAt = now;
        item.version += 1;
      });
    notice.status = 'published';
    notice.publishedAt = now;
    notice.version += 1;
    record('Aviso publicado', notice.id, actorName(), undefined, 'notice');
    return HttpResponse.json(notice);
  }),
  noticeRoute('retire', (notice) => {
    notice.status = 'retired';
    notice.retiredAt = new Date().toISOString();
    notice.version += 1;
    record('Aviso retirado do ar', notice.id, actorName(), undefined, 'notice');
    return HttpResponse.json(notice);
  }),
];
