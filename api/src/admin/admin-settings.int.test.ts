import { createTestApp, type TestApp } from '../../test/app';
import { founderAgent, reviewerAgent, staffAuditActions, type StaffAgent } from '../../test/staff';
import {
  flagViewSchema,
  noticeViewSchema,
  partnerViewSchema,
  settingsSchema,
} from './dtos/admin-settings.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
});

afterEach(async () => {
  await testApp.close();
});

const reason = 'Custo da IA acima do previsto';

function putFlag(staff: StaffAgent, key: string, body: object, idempotencyKey = 'flag-key-0001') {
  return staff
    .mutate('put', `/admin/settings/flags/${key}`)
    .set('Idempotency-Key', idempotencyKey)
    .send(body);
}

describe('GET /admin/settings', () => {
  it('refuses anonymous callers and reviewers', async () => {
    await testApp.request().get('/admin/settings').expect(401);
    const reviewer = await reviewerAgent(testApp);
    await reviewer.agent.get('/admin/settings').expect(403);
  });

  it('lists the three flags enabled, with no partners and no notices', async () => {
    const founder = await founderAgent(testApp);
    const settings = settingsSchema.parse(
      (await founder.agent.get('/admin/settings').expect(200)).body,
    );
    expect(settings.flags.map((flag) => [flag.key, flag.enabled, flag.version])).toEqual([
      ['resume_analysis', true, 1],
      ['interview', true, 1],
      ['room_creation', true, 1],
    ]);
    expect(settings.partners).toEqual([]);
    expect(settings.notices).toEqual([]);
  });
});

describe('PUT /admin/settings/flags/:key', () => {
  it('refuses a reviewer with 403 and anonymous callers with 401', async () => {
    const reviewer = await reviewerAgent(testApp);
    await putFlag(reviewer, 'interview', { enabled: false, reason, version: 1 }).expect(403);
    await testApp.request().put('/admin/settings/flags/interview').send({}).expect(401);
  });

  it('turns the flag off, bumps the version and records settings.flag_changed', async () => {
    const founder = await founderAgent(testApp);
    const res = await putFlag(founder, 'interview', { enabled: false, reason, version: 1 }).expect(
      200,
    );
    expect(flagViewSchema.parse(res.body)).toMatchObject({
      key: 'interview',
      enabled: false,
      version: 2,
    });
    await expect(staffAuditActions(testApp, 'interview')).resolves.toEqual([
      'settings.flag_changed',
    ]);
  });

  it('answers stale_version with the current version and status', async () => {
    const founder = await founderAgent(testApp);
    await putFlag(founder, 'interview', { enabled: false, reason, version: 1 }).expect(200);
    const res = await putFlag(
      founder,
      'interview',
      { enabled: true, reason, version: 1 },
      'flag-key-0002',
    ).expect(409);
    expect(res.body).toMatchObject({
      code: 'stale_version',
      details: { currentVersion: 2, status: 'disabled' },
    });
  });

  it('replays the same idempotency key and rejects another payload', async () => {
    const founder = await founderAgent(testApp);
    const body = { enabled: false, reason, version: 1 };
    await putFlag(founder, 'interview', body).expect(200);
    await putFlag(founder, 'interview', body).expect(200);
    await putFlag(founder, 'interview', { ...body, enabled: true })
      .expect(409)
      .expect((res) => {
        expect(res.body).toMatchObject({ code: 'idempotency_conflict' });
      });
  });

  it('validates the key, the reason and the body', async () => {
    const founder = await founderAgent(testApp);
    await putFlag(founder, 'unknown_flag', { enabled: false, reason, version: 1 }).expect(422);
    await putFlag(founder, 'interview', { enabled: false, reason: 'curto', version: 1 }).expect(
      422,
    );
    await putFlag(founder, 'interview', { reason, version: 1 }).expect(422);
    await founder
      .mutate('put', '/admin/settings/flags/interview')
      .send({ enabled: false, reason, version: 1 })
      .expect(422)
      .expect((res) => {
        expect(res.body).toMatchObject({ code: 'invalid_idempotency_key' });
      });
  });
});

function postPartner(staff: StaffAgent, body: object, key = 'partner-key-001') {
  return staff.mutate('post', '/admin/settings/partners').set('Idempotency-Key', key).send(body);
}

function putPartner(staff: StaffAgent, id: string, body: object, key = 'partner-key-002') {
  return staff
    .mutate('put', `/admin/settings/partners/${id}`)
    .set('Idempotency-Key', key)
    .send(body);
}

describe('partners', () => {
  const partner = { name: 'Alura', url: 'https://alura.com.br' };

  it('refuses reviewers and anonymous callers', async () => {
    const reviewer = await reviewerAgent(testApp);
    await postPartner(reviewer, partner).expect(403);
    await putPartner(reviewer, 'any', { active: false, version: 1 }).expect(403);
    await testApp.request().post('/admin/settings/partners').send(partner).expect(401);
  });

  it('creates a partner, lists it and records settings.partner_created', async () => {
    const founder = await founderAgent(testApp);
    const created = partnerViewSchema.parse((await postPartner(founder, partner).expect(200)).body);
    expect(created).toMatchObject({ ...partner, active: true, materials: 0, version: 1 });
    const settings = settingsSchema.parse(
      (await founder.agent.get('/admin/settings').expect(200)).body,
    );
    expect(settings.partners).toEqual([created]);
    await expect(staffAuditActions(testApp, created.id)).resolves.toEqual([
      'settings.partner_created',
    ]);
  });

  it('rejects a http url with 422', async () => {
    const founder = await founderAgent(testApp);
    await postPartner(founder, { name: 'Alura', url: 'http://alura.com.br' }).expect(422);
    const created = partnerViewSchema.parse((await postPartner(founder, partner).expect(200)).body);
    await putPartner(founder, created.id, { url: 'http://alura.com.br', version: 1 }).expect(422);
  });

  it('pauses and updates with the version and rejects a stale one', async () => {
    const founder = await founderAgent(testApp);
    const created = partnerViewSchema.parse((await postPartner(founder, partner).expect(200)).body);
    const paused = partnerViewSchema.parse(
      (await putPartner(founder, created.id, { active: false, version: 1 }).expect(200)).body,
    );
    expect(paused).toMatchObject({ active: false, version: 2 });
    const stale = await putPartner(
      founder,
      created.id,
      { name: 'Outro', version: 1 },
      'partner-key-003',
    ).expect(409);
    expect(stale.body).toMatchObject({
      code: 'stale_version',
      details: { currentVersion: 2, status: 'paused' },
    });
    await putPartner(founder, 'missing', { active: false, version: 1 }, 'partner-key-004').expect(
      404,
    );
  });
});

function postNotice(staff: StaffAgent, path: string, body: object, key = 'notice-key-001') {
  return staff
    .mutate('post', `/admin/settings/notices${path}`)
    .set('Idempotency-Key', key)
    .send(body);
}

describe('notices', () => {
  const notice = { title: 'Manutenção', text: 'Voltamos em breve' };

  async function draftNotice(staff: StaffAgent, key: string) {
    return noticeViewSchema.parse((await postNotice(staff, '', notice, key).expect(200)).body);
  }

  it('refuses reviewers and anonymous callers', async () => {
    const reviewer = await reviewerAgent(testApp);
    await postNotice(reviewer, '', notice).expect(403);
    await postNotice(reviewer, '/any/publish', { version: 1 }).expect(403);
    await testApp.request().post('/admin/settings/notices').send(notice).expect(401);
  });

  it('creates a draft and edits it', async () => {
    const founder = await founderAgent(testApp);
    const draft = await draftNotice(founder, 'notice-key-001');
    expect(draft).toMatchObject({ status: 'draft', version: 1, publishedAt: null });
    const res = await founder
      .mutate('put', `/admin/settings/notices/${draft.id}`)
      .set('Idempotency-Key', 'notice-key-002')
      .send({ title: 'Nova manutenção', version: 1 })
      .expect(200);
    expect(noticeViewSchema.parse(res.body)).toMatchObject({
      title: 'Nova manutenção',
      version: 2,
    });
  });

  it('shows the publication in GET /config without a deploy and hides it after retiring', async () => {
    const founder = await founderAgent(testApp);
    const draft = await draftNotice(founder, 'notice-key-001');
    await testApp.request().get('/config').expect(200).expect({ notice: null });
    const published = noticeViewSchema.parse(
      (
        await postNotice(founder, `/${draft.id}/publish`, { version: 1 }, 'notice-key-002').expect(
          200,
        )
      ).body,
    );
    expect(published).toMatchObject({ status: 'published', version: 2 });
    const config = await testApp.request().get('/config').expect(200);
    expect(config.body).toEqual({
      notice: {
        id: draft.id,
        title: 'Manutenção',
        text: 'Voltamos em breve',
        publishedAt: published.publishedAt,
      },
    });
    await postNotice(founder, `/${draft.id}/retire`, { version: 2 }, 'notice-key-003').expect(200);
    await testApp.request().get('/config').expect(200).expect({ notice: null });
  });

  it('publishing a second notice retires the first in the same transaction', async () => {
    const founder = await founderAgent(testApp);
    const first = await draftNotice(founder, 'notice-key-001');
    const second = await draftNotice(founder, 'notice-key-002');
    await postNotice(founder, `/${first.id}/publish`, { version: 1 }, 'notice-key-003').expect(200);
    await postNotice(founder, `/${second.id}/publish`, { version: 1 }, 'notice-key-004').expect(
      200,
    );
    const settings = settingsSchema.parse(
      (await founder.agent.get('/admin/settings').expect(200)).body,
    );
    expect(settings.notices.map((item) => [item.id, item.status]).sort()).toEqual(
      [
        [first.id, 'retired'],
        [second.id, 'published'],
      ].sort(),
    );
    await expect(staffAuditActions(testApp, first.id)).resolves.toEqual(
      expect.arrayContaining(['settings.notice_published', 'settings.notice_retired']),
    );
  });

  it('answers 409 when editing a published notice and for a stale version', async () => {
    const founder = await founderAgent(testApp);
    const draft = await draftNotice(founder, 'notice-key-001');
    await postNotice(founder, `/${draft.id}/publish`, { version: 1 }, 'notice-key-002').expect(200);
    const edit = (version: number, key: string) =>
      founder
        .mutate('put', `/admin/settings/notices/${draft.id}`)
        .set('Idempotency-Key', key)
        .send({ title: 'Outro título', version });
    expect((await edit(2, 'notice-key-003').expect(409)).body).toMatchObject({
      code: 'notice_not_draft',
    });
    expect((await edit(1, 'notice-key-004').expect(409)).body).toMatchObject({
      code: 'stale_version',
      details: { currentVersion: 2, status: 'published' },
    });
  });

  it('validates the body and answers 404 for an unknown notice', async () => {
    const founder = await founderAgent(testApp);
    await postNotice(founder, '', { title: 'ab', text: 'Texto ok' }).expect(422);
    await postNotice(founder, '/missing/publish', { version: 1 }, 'notice-key-002').expect(404);
    await postNotice(founder, '/missing/retire', {}, 'notice-key-003').expect(422);
  });
});
