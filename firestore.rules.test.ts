import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PORTFOLIO } from './src/data/defaultPortfolio';
import {
  evaluateFirestoreRuleInvariant,
  formatRouteUrl,
  getAppBasePath,
  parseAppRoute,
  resolveRouteAccess,
  sanitizePortfolioForFirestore,
  sanitizeProjectForFirestore,
} from './src/utils/portfolioSecurity';

const SERVER_TIME = Symbol('request.time');

function buildValidProjectPayload(ownerUid: string, docId = 'proj-1') {
  return {
    ...sanitizeProjectForFirestore(DEFAULT_PORTFOLIO.projects[0], 0, ownerUid),
    id: docId,
    updatedAt: SERVER_TIME,
  };
}

test('Route parser handles /, /admin, /admin/dashboard, and subpath/hash variants', () => {
  assert.equal(parseAppRoute('/'), 'public');
  assert.equal(parseAppRoute('/admin'), 'admin-login');
  assert.equal(parseAppRoute('/admin/'), 'admin-login');
  assert.equal(parseAppRoute('/admin/dashboard'), 'admin-dashboard');
  assert.equal(parseAppRoute('/admin/dashboard/'), 'admin-dashboard');
  assert.equal(parseAppRoute('/my-repo/', '#/admin'), 'admin-login');
  assert.equal(parseAppRoute('/my-repo/', '#admin'), 'admin-login');
  assert.equal(parseAppRoute('/my-repo/', '#/admin/'), 'admin-login');
  assert.equal(parseAppRoute('/my-repo/', '#/admin/dashboard'), 'admin-dashboard');
  assert.equal(parseAppRoute('/my-repo/', '#/admin/dashboard/'), 'admin-dashboard');
  assert.equal(parseAppRoute('/my-repo/#/admin/dashboard'.split('#')[0], '#/admin/dashboard'), 'admin-dashboard');
});

test('getAppBasePath and formatRouteUrl construct clean GitHub Pages hash URLs', () => {
  assert.equal(getAppBasePath('/'), '/');
  assert.equal(getAppBasePath('/admin'), '/');
  assert.equal(getAppBasePath('/admin/dashboard'), '/');
  assert.equal(getAppBasePath('/my-repo/'), '/my-repo/');
  assert.equal(getAppBasePath('/my-repo/admin'), '/my-repo/');
  assert.equal(getAppBasePath('/my-repo/admin/dashboard'), '/my-repo/');

  // formatRouteUrl correctly constructs hash routes without losing repo subdirectory
  assert.equal(formatRouteUrl('/my-repo/', '#/admin'), '/my-repo/#/admin');
  assert.equal(formatRouteUrl('/my-repo/', '#/admin/dashboard'), '/my-repo/#/admin/dashboard');
  assert.equal(formatRouteUrl('/my-repo/admin', '#/admin'), '/my-repo/#/admin');
  assert.equal(formatRouteUrl('/my-repo/admin', '/'), '/my-repo/');
  assert.equal(formatRouteUrl('/', '#/admin'), '/#/admin');
  assert.equal(formatRouteUrl('/admin', '#/admin'), '/#/admin');
  assert.equal(formatRouteUrl('/admin', '/'), '/');
});

test('Route guard blocks unauthenticated and unauthorized users from /admin/dashboard with hash redirect', () => {
  const unauthDash = resolveRouteAccess({
    route: 'admin-dashboard',
    authReady: true,
    isAuthenticated: false,
    isOwner: false,
  });
  assert.equal(unauthDash.effectiveRoute, 'admin-login');
  assert.equal(unauthDash.redirectTo, '#/admin');
  assert.equal(unauthDash.status, 'login');

  const nonOwnerDash = resolveRouteAccess({
    route: 'admin-dashboard',
    authReady: true,
    isAuthenticated: true,
    isOwner: false,
  });
  assert.equal(nonOwnerDash.effectiveRoute, 'admin-login');
  assert.equal(nonOwnerDash.redirectTo, '#/admin');
  assert.equal(nonOwnerDash.status, 'unauthorized');

  const ownerDash = resolveRouteAccess({
    route: 'admin-dashboard',
    authReady: true,
    isAuthenticated: true,
    isOwner: true,
  });
  assert.equal(ownerDash.effectiveRoute, 'admin-dashboard');
  assert.equal(ownerDash.redirectTo, null);
  assert.equal(ownerDash.status, 'dashboard');

  const ownerLogin = resolveRouteAccess({
    route: 'admin-login',
    authReady: true,
    isAuthenticated: true,
    isOwner: true,
  });
  assert.equal(ownerLogin.effectiveRoute, 'admin-dashboard');
  assert.equal(ownerLogin.redirectTo, '#/admin/dashboard');
  assert.equal(ownerLogin.status, 'dashboard');
});

test('Dirty Dozen #1-3: Unauthenticated and non-owner writes are rejected', () => {
  const unauthCreate = evaluateFirestoreRuleInvariant({
    collection: 'portfolio_projects',
    operation: 'create',
    docId: 'hack1',
    auth: null,
    payload: buildValidProjectPayload('owner-1', 'hack1'),
    serverTimeToken: SERVER_TIME,
  });
  assert.equal(unauthCreate.allowed, false);

  const unauthUpdate = evaluateFirestoreRuleInvariant({
    collection: 'portfolio_profile',
    operation: 'update',
    docId: 'main',
    auth: null,
    payload: { ownerUid: 'x', updatedAt: SERVER_TIME },
    serverTimeToken: SERVER_TIME,
  });
  assert.equal(unauthUpdate.allowed, false);

  const intruderCreate = evaluateFirestoreRuleInvariant({
    collection: 'portfolio_projects',
    operation: 'create',
    docId: 'hack2',
    auth: { uid: 'attacker-1', emailVerified: true, adminRole: null },
    payload: buildValidProjectPayload('attacker-1', 'hack2'),
    serverTimeToken: SERVER_TIME,
  });
  assert.equal(intruderCreate.allowed, false);
});

test('Dirty Dozen #4-6: Admins collection blocks self-assignment, listing, and cross-user reads', () => {
  const selfAssign = evaluateFirestoreRuleInvariant({
    collection: 'admins',
    operation: 'create',
    docId: 'attacker-1',
    auth: { uid: 'attacker-1', emailVerified: true, adminRole: null },
    payload: { role: 'owner' },
  });
  assert.equal(selfAssign.allowed, false);

  const listAdmins = evaluateFirestoreRuleInvariant({
    collection: 'admins',
    operation: 'list',
    docId: '',
    auth: { uid: 'attacker-1', emailVerified: true, adminRole: null },
  });
  assert.equal(listAdmins.allowed, false);

  const crossRead = evaluateFirestoreRuleInvariant({
    collection: 'admins',
    operation: 'get',
    docId: 'real-owner-uid',
    auth: { uid: 'attacker-1', emailVerified: true, adminRole: null },
  });
  assert.equal(crossRead.allowed, false);

  const selfRead = evaluateFirestoreRuleInvariant({
    collection: 'admins',
    operation: 'get',
    docId: 'real-owner-uid',
    auth: { uid: 'real-owner-uid', emailVerified: true, adminRole: 'owner' },
  });
  assert.equal(selfRead.allowed, true);
});

test('Dirty Dozen #7-12: Unverified email, ghost fields, spoofed ownerUid, forged timestamps, bad IDs, and oversized payloads are rejected', () => {
  const ownerAuth = { uid: 'owner-1', emailVerified: true, adminRole: 'owner' as const };

  // #7 Unverified email
  assert.equal(
    evaluateFirestoreRuleInvariant({
      collection: 'portfolio_projects',
      operation: 'create',
      docId: 'proj-1',
      auth: { uid: 'owner-1', emailVerified: false, adminRole: 'owner' },
      payload: buildValidProjectPayload('owner-1', 'proj-1'),
      serverTimeToken: SERVER_TIME,
    }).allowed,
    false
  );

  // #8 Shadow / Ghost field
  assert.equal(
    evaluateFirestoreRuleInvariant({
      collection: 'portfolio_projects',
      operation: 'create',
      docId: 'proj-1',
      auth: ownerAuth,
      payload: { ...buildValidProjectPayload('owner-1', 'proj-1'), isAdminOverride: true },
      serverTimeToken: SERVER_TIME,
    }).allowed,
    false
  );

  // #9 Spoofed ownerUid
  assert.equal(
    evaluateFirestoreRuleInvariant({
      collection: 'portfolio_projects',
      operation: 'create',
      docId: 'proj-1',
      auth: ownerAuth,
      payload: buildValidProjectPayload('other-uid', 'proj-1'),
      serverTimeToken: SERVER_TIME,
    }).allowed,
    false
  );

  // #10 Client-forged timestamp
  assert.equal(
    evaluateFirestoreRuleInvariant({
      collection: 'portfolio_projects',
      operation: 'create',
      docId: 'proj-1',
      auth: ownerAuth,
      payload: { ...buildValidProjectPayload('owner-1', 'proj-1'), updatedAt: '2026-01-01' },
      serverTimeToken: SERVER_TIME,
    }).allowed,
    false
  );

  // #11 Path poisoning ID
  assert.equal(
    evaluateFirestoreRuleInvariant({
      collection: 'portfolio_projects',
      operation: 'create',
      docId: 'bad$id/../etc',
      auth: ownerAuth,
      payload: buildValidProjectPayload('owner-1', 'bad$id/../etc'),
      serverTimeToken: SERVER_TIME,
    }).allowed,
    false
  );

  // #12 Oversized title & unbounded array
  assert.equal(
    evaluateFirestoreRuleInvariant({
      collection: 'portfolio_projects',
      operation: 'create',
      docId: 'proj-1',
      auth: ownerAuth,
      payload: { ...buildValidProjectPayload('owner-1', 'proj-1'), title: 'x'.repeat(500) },
      serverTimeToken: SERVER_TIME,
    }).allowed,
    false
  );

  assert.equal(
    evaluateFirestoreRuleInvariant({
      collection: 'portfolio_projects',
      operation: 'create',
      docId: 'proj-1',
      auth: ownerAuth,
      payload: {
        ...buildValidProjectPayload('owner-1', 'proj-1'),
        additionalMediaRefs: new Array(35).fill('https://example.com/a.jpg'),
      },
      serverTimeToken: SERVER_TIME,
    }).allowed,
    false
  );
});

test('Public visitors can read published portfolio content and sanitized payloads obey schema limits', () => {
  assert.equal(
    evaluateFirestoreRuleInvariant({
      collection: 'portfolio_profile',
      operation: 'get',
      docId: 'main',
      auth: null,
    }).allowed,
    true
  );

  assert.equal(
    evaluateFirestoreRuleInvariant({
      collection: 'portfolio_projects',
      operation: 'list',
      docId: '',
      auth: null,
    }).allowed,
    true
  );

  const sanitized = sanitizePortfolioForFirestore(
    {
      ...DEFAULT_PORTFOLIO,
      personal: { ...DEFAULT_PORTFOLIO.personal, aboutBody: 'A'.repeat(9000) },
    },
    'owner-uid-123'
  );
  assert.equal(sanitized.profileDoc.personal.aboutBody.length, 6000);
  assert.equal(sanitized.profileDoc.ownerUid, 'owner-uid-123');
});
