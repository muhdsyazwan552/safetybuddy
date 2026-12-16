// Make a FAQ tutorial video from its recording script, all the way to the FAQ page.
//
//   node make-video.mjs <slug> --dry        dry run (nothing is saved in the app) + contact sheet to check
//   node make-video.mjs <slug>              record (--submit), render, poster, length -> config
//   node make-video.mjs <slug> --upload     ...and upload to S3 and show it on the FAQ (removes 'draft')
//   node make-video.mjs <slug> --no-record  render again from the last recording (e.g. after changing tips)
//
// Steps: capture/tutorials/<slug>.mjs --submit -> boxes kept inside the screen -> remotion render
// -> docs/videos/<slug>.mp4 + posters/<slug>.jpg -> 'seconds' in config/tutorials.php -> tutorials:upload.
// Drawn videos (no recording script, e.g. general-status-words): use --no-record.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const capture = path.join(here, 'capture');
const remotion = path.join(here, 'remotion');
const LARAGON_PHP = 'C:/laragon/bin/php/php-8.4.17-Win32-vs17-x64/php.exe';
const PHP = process.env.PHP || (fs.existsSync(LARAGON_PHP) ? LARAGON_PHP : 'php');

const args = process.argv.slice(2);
const slug = args[0];
const has = (f) => args.includes(f);
if (!slug || slug.startsWith('--')) {
    console.error('usage: node make-video.mjs <slug> [--dry | --no-record] [--upload]');
    process.exit(1);
}

const run = (title, cmd, cmdArgs, cwd, { capture: keep = false } = {}) => {
    console.log(`\n== ${title}`);
    const r = spawnSync(cmd, cmdArgs, { cwd, stdio: keep ? ['ignore', 'pipe', 'inherit'] : ['ignore', 'inherit', 'inherit'], shell: cmd === 'npx', encoding: 'utf8' });
    if (r.status !== 0) {
        console.error(`\n${title} failed (exit ${r.status}). Nothing after this step was done.`);
        process.exit(r.status || 1);
    }
    return r.stdout || '';
};
const script = path.join(capture, 'tutorials', `${slug}.mjs`);

// ---- dry run: record without saving, then the contact sheet
if (has('--dry')) {
    if (!fs.existsSync(script)) { console.error(`No ${path.relative(root, script)}`); process.exit(1); }
    run('Dry run (changes nothing)', process.execPath, [script], capture);
    run('Contact sheet', process.execPath, ['sheet.mjs', `dry/${slug}`], capture);
    console.log(`\nCheck every red box sits on its target: ${path.join(capture, 'dry', slug, 'sheet.png')}`);
    process.exit(0);
}

// ---- 1. record
if (!has('--no-record')) {
    if (!fs.existsSync(script)) { console.error(`No ${path.relative(root, script)} (drawn video? use --no-record)`); process.exit(1); }
    run('Record (--submit)', process.execPath, [script, '--submit'], capture);
}

// ---- 2. keep every highlight box inside the screen (a box half off-screen zooms badly)
const jsonPath = path.join(remotion, 'src', 'tutorials', `${slug}.json`);
if (fs.existsSync(jsonPath)) {
    const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    if (!data.steps?.length) { console.error(`${slug}.json has no steps yet: record it first.`); process.exit(1); }
    const { width: W, height: H } = data.viewport;
    let fixed = 0;
    for (const s of data.steps) {
        if (!s.box) continue;
        const x0 = Math.max(0, s.box.x), y0 = Math.max(0, s.box.y);
        const x1 = Math.min(W, s.box.x + s.box.w), y1 = Math.min(H, s.box.y + s.box.h);
        if (x0 !== s.box.x || y0 !== s.box.y || x1 !== s.box.x + s.box.w || y1 !== s.box.y + s.box.h) fixed++;
        s.box = { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
    }
    fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2));
    console.log(`\n== Boxes: ${data.steps.length} steps, ${fixed} box(es) moved back inside the screen`);
}
const index = fs.readFileSync(path.join(remotion, 'src', 'tutorials', 'index.ts'), 'utf8');
const block = index.slice(index.indexOf(`id: "${slug}"`), index.indexOf('},', index.indexOf(`id: "${slug}"`) + 1));
if (block.includes('TODO')) console.warn('\n!! The tips in remotion/src/tutorials/index.ts still say TODO.');

// ---- 3. render, copy, poster
fs.mkdirSync(path.join(root, 'docs', 'videos', 'posters'), { recursive: true });
run('Render', 'npx', ['remotion', 'render', slug, `out/${slug}.mp4`, '--codec=h264', '--crf=20', '--log=error'], remotion);
fs.copyFileSync(path.join(remotion, 'out', `${slug}.mp4`), path.join(root, 'docs', 'videos', `${slug}.mp4`));
run('Poster', 'npx', ['remotion', 'still', slug, `../../docs/videos/posters/${slug}.jpg`, '--frame=60', '--scale=0.5', '--jpeg-quality=82', '--log=error'], remotion);

// ---- 4. length -> config
const list = run('Length', 'npx', ['remotion', 'compositions'], remotion, { capture: true });
const m = list.split('\n').map((l) => l.trim()).find((l) => l.split(/\s+/)[0] === slug)?.match(/\(([\d.]+) sec\)/);
const seconds = m ? Math.round(Number(m[1])) : null;
const configPath = path.join(root, 'config', 'tutorials.php');
let config = fs.readFileSync(configPath, 'utf8');
const lineRe = new RegExp(`^.*'slug' => '${slug}'.*$`, 'm');
if (!lineRe.test(config)) {
    console.warn(`\n!! ${slug} is not in config/tutorials.php: add it (or start videos with new-video.mjs).`);
} else if (seconds) {
    config = config.replace(lineRe, (l) => l.replace(/'seconds' => \d+/, `'seconds' => ${seconds}`));
    fs.writeFileSync(configPath, config);
    console.log(`config/tutorials.php: ${slug} is ${seconds} s`);
}

// ---- 5. upload and publish
if (has('--upload')) {
    run('Upload to S3', PHP, ['artisan', 'tutorials:upload', slug], root);
    config = fs.readFileSync(configPath, 'utf8').replace(lineRe, (l) => l.replace(/, 'draft' => true/, ''));
    fs.writeFileSync(configPath, config);
    console.log('Shown on the FAQ page (draft removed).');
}

console.log(`\nDone: docs/videos/${slug}.mp4 (${seconds ?? '?'} s)${has('--upload') ? ', uploaded' : ' — not uploaded yet (add --upload)'}`);
