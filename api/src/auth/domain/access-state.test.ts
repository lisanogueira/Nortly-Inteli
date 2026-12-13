import {
  accessStateOf,
  issuedBeforePasswordChange,
  isSanctionActive,
  type SanctionWindow,
} from './access-state';

const now = new Date('2026-10-26T15:00:00Z');

function suspension(overrides: Partial<SanctionWindow> = {}): SanctionWindow {
  return {
    kind: 'suspension',
    startsAt: new Date('2026-10-26T10:00:00Z'),
    endsAt: new Date('2026-11-02T10:00:00Z'),
    liftedAt: null,
    ...overrides,
  };
}

const ban: SanctionWindow = {
  kind: 'ban',
  startsAt: new Date('2026-10-20T10:00:00Z'),
  endsAt: null,
  liftedAt: null,
};

it('is open without sanctions', () => {
  expect(accessStateOf(null, [], now)).toEqual({ status: 'open' });
});

it('is suspended until the end of the window', () => {
  expect(accessStateOf(null, [suspension()], now)).toEqual({
    status: 'suspended',
    until: new Date('2026-11-02T10:00:00Z'),
  });
});

it('expires a suspension by the clock alone', () => {
  const later = new Date('2026-11-02T10:00:00Z');
  expect(accessStateOf(null, [suspension()], later)).toEqual({ status: 'open' });
});

it('ignores a suspension that has not started or was lifted', () => {
  expect(
    accessStateOf(null, [suspension({ startsAt: new Date('2026-10-27T00:00:00Z') })], now),
  ).toEqual({ status: 'open' });
  expect(accessStateOf(null, [suspension({ liftedAt: now })], now)).toEqual({ status: 'open' });
});

it('prefers the ban over a suspension and closing over everything', () => {
  expect(accessStateOf(null, [suspension(), ban], now)).toEqual({ status: 'banned' });
  expect(accessStateOf(now, [suspension(), ban], now)).toEqual({ status: 'closed' });
});

it('keeps a ban active until it is lifted', () => {
  expect(isSanctionActive(ban, new Date('2030-01-01T00:00:00Z'))).toBe(true);
  expect(isSanctionActive({ ...ban, liftedAt: now }, now)).toBe(false);
});

it('flags a token issued in an earlier second than the password change', () => {
  const changedAt = new Date('2026-10-26T12:00:00.900Z');
  expect(issuedBeforePasswordChange(Date.parse('2026-10-26T11:59:59Z') / 1000, changedAt)).toBe(
    true,
  );
  expect(issuedBeforePasswordChange(Date.parse('2026-10-26T12:00:00Z') / 1000, changedAt)).toBe(
    false,
  );
  expect(issuedBeforePasswordChange(0, null)).toBe(false);
});
