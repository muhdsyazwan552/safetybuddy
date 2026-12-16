// contact sheet of the frames with their target boxes drawn, for checking
import { launchBrowser } from './browser.mjs';
import { chromium } from 'playwright-core';
import fs from 'node:fs'; import path from 'node:path';
const dir = path.resolve(process.argv[2]);
const data = JSON.parse(fs.readFileSync(path.join(dir, 'steps.json')));
const vw = data.viewport?.width || 390, vh = data.viewport?.height || 844;
const k = (vw > vh ? 400 : 195) / vw; // 8 phone cells or 4 web cells per row
const cells = data.steps.map((s, i) => {
  const b = s.box;
  return `<div style="position:relative;width:${vw*k}px;height:${vh*k}px;display:inline-block;margin:4px;font:10px sans-serif">
  <img src="file:///${path.join(dir, s.image).replace(/\\/g,'/')}" style="width:100%;height:100%">
  ${b ? `<div style="position:absolute;left:${b.x*k}px;top:${b.y*k}px;width:${b.w*k}px;height:${b.h*k}px;border:2px solid red"></div>` : ''}
  <div style="position:absolute;left:0;bottom:0;background:#000c;color:#fff;padding:2px">${i+1}. ${s.caption}</div></div>`;
}).join('');
fs.writeFileSync(path.join(dir, 'sheet.html'), `<body style="margin:0;width:${8*(195+8)}px">${cells}</body>`);
const b = await launchBrowser();
const p = await b.newPage({ viewport: { width: 8*(195+8), height: 900 } });
await p.goto('file:///' + path.join(dir, 'sheet.html').replace(/\\/g,'/'));
await p.waitForTimeout(500);
await p.screenshot({ path: path.join(dir, 'sheet.png'), fullPage: true });
await b.close();
