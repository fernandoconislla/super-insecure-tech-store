import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const source = {
  solutions: read('apps/storefront/src/ChallengeSolutions.ts'),
  api07: read('apps/storefront/src/Api07Walkthrough.ts'),
  challenges: read('apps/storefront/src/Challenges.tsx'),
};

// Parse the static literals already rendered in the app. Do not hand-edit
// WALKTHROUGH.md or write separately authored walkthrough steps.
function parse(source, anchor, refs = {}) {
  const index = source.indexOf(anchor);
  if (index < 0) throw Error('Missing source declaration: ' + anchor);
  let p = index + anchor.length;
  const ws = () => { while (/\s/.test(source[p] || '')) p++; };
  function quoted() {
    const quote = source[p++];
    let value = '';
    while (p < source.length) {
      const c = source[p++];
      if (c === quote) return value;
      if (c !== '\\') { value += c; continue; }
      const e = source[p++];
      if (e === 'n') value += '\n';
      else if (e === 'r') value += '\r';
      else if (e === 't') value += '\t';
      else if (e === 'b') value += '\b';
      else if (e === 'f') value += '\f';
      else if (e === 'v') value += '\v';
      else if (e === '0') value += '\0';
      else if (e === 'u') { value += String.fromCharCode(parseInt(source.slice(p, p + 4), 16)); p += 4; }
      else if (e === 'x') { value += String.fromCharCode(parseInt(source.slice(p, p + 2), 16)); p += 2; }
      else value += e;
    }
    throw Error('Unterminated string in challenge sources');
  }
  function value() {
    ws();
    const c = source[p];
    if (c === '"' || c === "'") return quoted();
    if (c === '{') {
      p++;
      const obj = {};
      ws();
      while (source[p] !== '}') {
        let key;
        if (source[p] === '"' || source[p] === "'") key = quoted();
        else {
          const m = /^[A-Za-z_$][\w$]*/.exec(source.slice(p));
          if (!m) throw Error('Invalid key in challenge source');
          key = m[0];
          p += key.length;
        }
        ws();
        if (source[p++] !== ':') throw Error('Expected object property separator');
        obj[key] = value();
        ws();
        if (source[p] === ',') { p++; ws(); }
        else if (source[p] !== '}') throw Error('Unexpected object delimiter');
      }
      p++;
      return obj;
    }
    if (c === '[') {
      p++;
      const result = [];
      ws();
      while (source[p] !== ']') {
        result.push(value());
        ws();
        if (source[p] === ',') { p++; ws(); }
        else if (source[p] !== ']') throw Error('Unexpected array delimiter');
      }
      p++;
      return result;
    }
    const m = /^[A-Za-z_$][\w$]*/.exec(source.slice(p));
    if (!m) throw Error('Unexpected value in challenge source');
    p += m[0].length;
    if (m[0] === 'true') return true;
    if (m[0] === 'false') return false;
    if (m[0] === 'null') return null;
    if (Object.prototype.hasOwnProperty.call(refs, m[0])) return refs[m[0]];
    throw Error('Unsupported dynamic reference: ' + m[0]);
  }
  return value();
}

const api07 = parse(source.api07, 'export const api07Walkthrough:Solution=');
const solutions = parse(source.solutions, 'export const solutions:Record<string,Solution>=', { api07Walkthrough: api07 });
const challenges = parse(source.challenges, 'export const challenges:Challenge[]=');
if (challenges.length !== 10 || Object.keys(solutions).length !== 10) {
  throw Error('Expected ten challenge definitions and ten walkthroughs');
}

const lines = [
  '# Security Challenges',
  '',
  'OWASP API SECURITY TOP 10:2023',
  '',
  'Select a challenge, investigate the scenario and reveal the technical walkthrough when needed.',
  '',
];
const fence = String.fromCharCode(96, 96, 96);
let stepCount = 0;
for (let i = 0; i < challenges.length; i++) {
  const ch = challenges[i];
  const solution = solutions[ch.id];
  if (!solution?.steps?.length) throw Error('Missing walkthrough for ' + ch.id);
  const boundary = ' Is it possible';
  const split = ch.objective.split(boundary);
  if (split.length !== 2) throw Error('Challenge objective no longer matches UI split: ' + ch.id);
  const scenario = split[0];
  const question = boundary.trim() + split[1];

  lines.push(
    '## ' + ch.id.toUpperCase() + ':2023 — ' + ch.title, '',
    'Challenge ' + (i + 1) + ' of 10', '',
    '**' + ch.subtitle + '**', '',
    '### Challenge Objective', '',
    scenario, '',
    '**' + question + '**', '',
    '### Technical walkthrough', '',
    'Reveal the full lab procedure, including HTTP requests, API responses, expected results, root cause and remediation.', '',
    '#### Step-by-step exploitation', '',
  );
  for (const step of solution.steps) {
    lines.push('##### ' + step.title, '', step.explanation, '');
    if (step.request) lines.push('**Request**', '', fence + 'text', step.request, fence, '');
    if (step.response) lines.push('**Response**', '', fence + 'text', step.response, fence, '');
    lines.push('**Expected result:** ' + step.expected, '');
    stepCount++;
  }
  lines.push(
    '#### Root cause', '', solution.rootCause, '',
    '#### Remediation', '', solution.remediation, '',
    '#### Verification after fix', '', solution.afterFix, '',
    'Instructions are based on the repository’s HTTP smoke tests and seeded laboratory data. Run only in an isolated environment; modified state can be restored with Reset Lab Data.',
    '', '---', '',
  );
}
if (stepCount !== 41) throw Error('Expected 41 displayed steps, found ' + stepCount);
const generated = lines.join('\n');
const output = new URL('WALKTHROUGH.md', root);
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8') !== generated) {
    console.error('WALKTHROUGH.md does not match the in-app challenge content. Run: node scripts/sync-walkthrough.mjs');
    process.exitCode = 1;
  } else {
    console.log('WALKTHROUGH.md matches all ten in-app challenge walkthroughs (' + stepCount + ' steps).');
  }
} else {
  writeFileSync(output, generated, 'utf8');
  console.log('Updated WALKTHROUGH.md from the in-app challenge text (' + stepCount + ' steps).');
}
