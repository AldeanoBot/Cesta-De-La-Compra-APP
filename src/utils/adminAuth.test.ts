import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAdminAuthManager,
  extractBearerToken,
  hashPasscodeScrypt,
  timingSafeCompareStrings,
  verifyPasscodeScrypt,
} from './adminAuth';

test('scrypt hashing verifies matching passcodes and rejects mismatches', () => {
  const credential = hashPasscodeScrypt('sample-secret-code');
  assert.equal(verifyPasscodeScrypt('sample-secret-code', credential), true);
  assert.equal(verifyPasscodeScrypt('wrong-code', credential), false);
  assert.equal(verifyPasscodeScrypt('', credential), false);
});

test('timingSafeCompareStrings validates exact UTF-8 match cleanly', () => {
  assert.equal(timingSafeCompareStrings('alpha-99', 'alpha-99'), true);
  assert.equal(timingSafeCompareStrings('alpha-99', 'alpha-98'), false);
  assert.equal(timingSafeCompareStrings('alpha-99', ''), false);
});

test('extractBearerToken parses valid tokens and ignores malformed headers', () => {
  const validToken = 'a'.repeat(32);
  assert.equal(extractBearerToken(`Bearer ${validToken}`), validToken);
  assert.equal(extractBearerToken('Bearer short'), null);
  assert.equal(extractBearerToken('Basic abcdefghijklmnopqrstuvwxyz123456'), null);
  assert.equal(extractBearerToken(undefined), null);
});

test('first-run claim sets passcode once, rejects repeat claim, and enforces login', () => {
  const manager = createAdminAuthManager(() => undefined);
  assert.equal(manager.isConfigured(), false);

  const tooShort = manager.claimInitialPasscode('12');
  assert.equal(tooShort.ok, false);
  if (!tooShort.ok) assert.equal(tooShort.status, 400);

  const claimed = manager.claimInitialPasscode('clave-demo-2026');
  assert.equal(claimed.ok, true);
  assert.equal(manager.isConfigured(), true);
  if (claimed.ok) {
    assert.equal(manager.verifyToken(claimed.token), true);
  }

  const repeatClaim = manager.claimInitialPasscode('otra-clave');
  assert.equal(repeatClaim.ok, false);
  if (!repeatClaim.ok) assert.equal(repeatClaim.status, 409);

  const badLogin = manager.loginWithPasscode('clave-erronea', '127.0.0.1');
  assert.equal(badLogin.ok, false);
  if (!badLogin.ok) assert.equal(badLogin.status, 401);

  const goodLogin = manager.loginWithPasscode('clave-demo-2026', '127.0.0.1');
  assert.equal(goodLogin.ok, true);
  if (goodLogin.ok) {
    assert.equal(manager.verifyToken(goodLogin.token), true);
    manager.revokeToken(goodLogin.token);
    assert.equal(manager.verifyToken(goodLogin.token), false);
  }
});

test('env ADMIN_PASSCODE takes precedence and prevents claim endpoint takeover', () => {
  const manager = createAdminAuthManager(() => 'env-configured-pass', { maxAttempts: 2 });
  assert.equal(manager.isConfigured(), true);

  const claimAttempt = manager.claimInitialPasscode('attacker-pass');
  assert.equal(claimAttempt.ok, false);
  if (!claimAttempt.ok) assert.equal(claimAttempt.status, 409);

  assert.equal(manager.loginWithPasscode('wrong-1', '10.0.0.1').ok, false);
  assert.equal(manager.loginWithPasscode('wrong-2', '10.0.0.1').ok, false);
  const blocked = manager.loginWithPasscode('env-configured-pass', '10.0.0.1');
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.equal(blocked.status, 429);
});
