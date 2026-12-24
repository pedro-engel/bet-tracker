import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function imageVersion(versionText, { runNumber, runAttempt, sha }) {
  // Accept a single optional LF/CRLF; reject whitespace, extra lines and suffixes.
  const version = versionText.replace(/\r?\n$/, '');
  const core = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/u;
  if (core.exec(version)?.[0] !== version) {
    throw new Error('VERSION must contain only MAJOR.MINOR.PATCH without leading zeros.');
  }
  for (const [name, value] of Object.entries({ runNumber, runAttempt })) {
    if (typeof value !== 'string' || /^[1-9][0-9]*$/u.exec(value)?.[0] !== value) {
      throw new Error(`${name} must be a positive integer without leading zeros.`);
    }
  }
  if (typeof sha !== 'string' || /^[0-9a-f]{40}$/u.exec(sha)?.[0] !== sha) {
    throw new Error('sha must be the full 40-character lowercase Git commit SHA.');
  }
  const tag = `${version}-build.${runNumber}.${runAttempt}-sha.${sha}`;
  if (tag.length > 128) {
    throw new Error('Generated Docker tag exceeds the 128-character limit.');
  }
  return { version, tag };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = imageVersion(readFileSync(new URL('../VERSION', import.meta.url), 'utf8'), {
    runNumber: process.env.GITHUB_RUN_NUMBER,
    runAttempt: process.env.GITHUB_RUN_ATTEMPT,
    sha: process.env.GITHUB_SHA,
  });
  console.log(`version=${result.version}\ntag=${result.tag}`);
}
