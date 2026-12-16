// Start a new FAQ tutorial video, in the same style as the others.
//
//   node new-video.mjs <slug> --title "Add an employee" --summary "Name, IC, position, then Save." [options]
//
// The slug starts with who the video is for, which sets the defaults:
//   admin-*      Company Admin, computer        general-*   everyone (signed out), computer
//   inspector-*  Inspector, phone               manager-*   Manager, phone
//   supervisor-* Supervisor, phone              contractor-* contractor leader link, phone
//   staff-*      worker staff link, phone
// Options: --web / --phone (override), --role <role>, --faq-summary "<longer FAQ text>"
//
// It creates:
//   capture/tutorials/<slug>.mjs                the recording script, from capture/tutorials/_template.mjs
//   remotion/src/tutorials/<slug>.json          an empty step list (filled by the first --submit run)
//   an entry in remotion/src/tutorials/index.ts (title, summary, three tips to fill in)
//   an entry in config/tutorials.php            with 'draft' => true: hidden on the FAQ until uploaded
// Then: write the steps, `node make-video.mjs <slug> --dry`, and `node make-video.mjs <slug> --upload`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const KINDS = {
    admin: { role: 'admin', label: 'Company Admin', folder: 'company-admin', tab: 'company-admin', web: true },
    general: { role: 'guest', label: 'General', folder: 'general', tab: 'general', web: true },
    inspector: { role: 'inspector', label: 'Inspector', folder: 'inspector', tab: 'inspector', web: false },
    manager: { role: 'manager', label: 'Manager', folder: 'manager', tab: 'manager', web: false },
    supervisor: { role: 'supervisor', label: 'Supervisor', folder: 'supervisor', tab: 'supervisor', web: false },
    contractor: { role: 'contractor-leader', label: 'Contractor', folder: 'contractor', tab: 'contractor', web: false },
    staff: { role: 'contractor-staff', label: 'Worker', folder: 'worker', tab: 'contractor', web: false },
};

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const slug = args[0];
const fail = (msg) => { console.error(msg); process.exit(1); };
if (!slug || slug.startsWith('--')) fail('usage: node new-video.mjs <slug> --title "..." --summary "..." [--web|--phone] [--role r] [--faq-summary "..."]');
if (!/^[a-z0-9]+(-[a-z0-9]+)+$/.test(slug)) fail(`slug "${slug}": use lowercase words joined by dashes, e.g. admin-add-employee`);
const kind = KINDS[slug.split('-')[0]] || fail(`slug must start with one of: ${Object.keys(KINDS).join(', ')}`);
const title = opt('title') || fail('--title is required');
const summary = opt('summary') || fail('--summary is required (one short line, shown in the video intro)');
const faqSummary = opt('faq-summary') || summary;
const web = args.includes('--web') ? true : args.includes('--phone') ? false : kind.web;
const role = opt('role') || kind.role;

const paths = {
    script: path.join(here, 'capture/tutorials', `${slug}.mjs`),
    json: path.join(here, 'remotion/src/tutorials', `${slug}.json`),
    index: path.join(here, 'remotion/src/tutorials/index.ts'),
    config: path.join(root, 'config/tutorials.php'),
};
if (fs.existsSync(paths.script)) fail(`${path.relative(root, paths.script)} already exists`);
const index = fs.readFileSync(paths.index, 'utf8');
const config = fs.readFileSync(paths.config, 'utf8');
if (index.includes(`slug: "${slug}"`)) fail(`${slug} is already in remotion/src/tutorials/index.ts`);
if (config.includes(`'slug' => '${slug}'`)) fail(`${slug} is already in config/tutorials.php`);

// 1. the recording script
const php = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const js = (s) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
const script = fs.readFileSync(path.join(here, 'capture/tutorials/_template.mjs'), 'utf8')
    .replaceAll('__SLUG__', slug).replaceAll('__ROLE__', role).replaceAll('__WEB__', String(web))
    .replaceAll('__TITLE__', title).replaceAll('__SUMMARY__', summary).replaceAll('__LABEL__', kind.label)
    .replace(/\n\/\/ Made from tutorials\/_template\.mjs[^\n]*/, '\n// Made with new-video.mjs from tutorials/_template.mjs. The house style, in short:');
fs.writeFileSync(paths.script, script);

// 2. empty step list, so the Remotion project still builds before the first recording
fs.writeFileSync(paths.json, JSON.stringify({ format: web ? 'web' : 'phone', slug, steps: [] }, null, 2) + '\n');

// 3. Remotion entry
const name = slug.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const imports = [...index.matchAll(/^import \w+ from "\.\/[\w-]+\.json";$/gm)];
const lastImport = imports[imports.length - 1];
const at = lastImport.index + lastImport[0].length;
let next = index.slice(0, at) + `\nimport ${name} from "./${slug}.json";` + index.slice(at);
const entry = `  {
    id: "${slug}",
    slug: "${slug}",
    role: "${kind.label}",${web ? '\n    web: true,' : ''}
    title: "${js(title)}",
    summary: "${js(summary)}",
    steps: ${name}.steps as Step[],
    tips: [
      ["TODO tip 1", "One short line."],
      ["TODO tip 2", "One short line."],
      ["TODO tip 3", "One short line."],
    ],
  },
`;
const end = next.lastIndexOf('];');
next = next.slice(0, end) + entry + next.slice(end);
fs.writeFileSync(paths.index, next);

// 4. FAQ entry, hidden until make-video.mjs --upload removes 'draft'
const line = `        ['slug' => '${slug}', 'folder' => '${kind.folder}', 'tab' => '${kind.tab}', 'title' => '${php(title)}', 'summary' => '${php(faqSummary)}', 'seconds' => 0${web ? ", 'web' => true" : ''}, 'draft' => true],`;
const lines = config.split('\n');
let after = -1;
lines.forEach((l, i) => { if (l.includes(`'folder' => '${kind.folder}'`)) after = i; });
if (after < 0) after = lines.findLastIndex((l) => l.trim().startsWith("['slug' =>"));
lines.splice(after + 1, 0, line);
fs.writeFileSync(paths.config, lines.join('\n'));

console.log(`Created ${slug} (${kind.label}, ${web ? 'computer' : 'phone'}, role ${role}):
  video-tutorials/capture/tutorials/${slug}.mjs   <- write the steps here
  video-tutorials/remotion/src/tutorials/index.ts  <- fill in the three tips
  config/tutorials.php                             <- FAQ entry, draft until uploaded
Next:
  node make-video.mjs ${slug} --dry      dry run + contact sheet (changes nothing)
  node make-video.mjs ${slug} --upload   record, render, poster, length, upload, show on the FAQ`);
