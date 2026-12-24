import assert from 'node:assert/strict';
import { test } from 'node:test';
import { imageVersion } from './docker-version.mjs';

const context = {
  runNumber: '42',
  runAttempt: '1',
  sha: '0123456789abcdef0123456789abcdef01234567',
};

test('accepts SemVer core versions and LF/CRLF files; produces a valid Docker tag', () => {
  for (const version of ['0.0.0', '0.1.0', '1.2.3', '12.34.56']) {
    for (const ending of ['', '\n', '\r\n']) {
      const result = imageVersion(version + ending, context);
      assert.equal(result.version, version);
      assert.equal(result.tag, `${version}-build.42.1-sha.${context.sha}`);
      assert.match(result.tag, /^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,127}$/u);
    }
  }
});

test('different pushes, reruns and commits get distinct tags with unchanged VERSION', () => {
  const tags = [
    context,
    { ...context, runNumber: '43' },
    { ...context, runAttempt: '2' },
    { ...context, sha: 'a'.repeat(40) },
  ].map((input) => imageVersion('0.1.0', input).tag);
  assert.equal(new Set(tags).size, tags.length);
});

test('rejects invalid, prerelease, metadata and injection-like VERSION values', () => {
  for (const version of [
    '', 'v0.1.0', '01.1.0', '0.01.0', '0.1.00', '1.2', '1.2.3.4', '-1.0.0',
    '1.2.3-rc.1', '1.2.3+build.1', ' 1.2.3', '1.2.3 ', '1.2.3\n\n',
    '1.2.3\nother=value', '1.2.3\r', '\uFEFF1.2.3', '$(echo 1.2.3)',
  ]) {
    assert.throws(() => imageVersion(version, context), /VERSION/u, JSON.stringify(version));
  }
});

test('rejects invalid run identifiers and non-full SHAs', () => {
  for (const key of ['runNumber', 'runAttempt']) {
    for (const value of [undefined, 1, '', '0', '-1', '01', '1.2', '1\n', '1\ntag=other']) {
      assert.throws(() => imageVersion('0.1.0', { ...context, [key]: value }), new RegExp(key, 'u'));
    }
  }
  for (const sha of [undefined, '', 'abcdef0', 'A'.repeat(40), 'g'.repeat(40), `${context.sha}\n`]) {
    assert.throws(() => imageVersion('0.1.0', { ...context, sha }), /sha/u);
  }
});

test('enforces Docker tag length even for otherwise valid SemVer', () => {
  assert.throws(() => imageVersion(`${'1'.repeat(100)}.0.0`, context), /128-character/u);
});
