// Drawn pages for steps that happen outside Safety Buddy (a WhatsApp chat, a bank receipt, a checklist).
// Shown with page.setContent, so the app's cookies stay and the next page.goto returns to the app.
// Everything here is an illustration: the chat is not WhatsApp's own design, the receipt is marked SAMPLE
// and the bank details are blurred, so no account number appears that could be mistaken for a real one.
import { creds } from '../../lib.mjs';

const logo = () => `${creds.baseUrl}/images/sbc-logo.png`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const lines = (s) => esc(s).replace(/\n/g, '<br>');

const page = (body, css = '') => `<!doctype html><html><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.bunny.net"><link href="https://fonts.bunny.net/css?family=figtree:400,500,600,700,800,900" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%}
body{font-family:Figtree,Helvetica,Arial,sans-serif;color:#0f141a;background:#f6f5ef;-webkit-font-smoothing:antialiased}
.blur{filter:blur(6px);user-select:none}
${css}</style></head><body>${body}</body></html>`;

/** Let the web font load before the screenshot. */
export async function show(pg, html) {
    await pg.setContent(html, { waitUntil: 'networkidle' });
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForTimeout(250);
}

// ---------------------------------------------------------------- checklist
export function checklistHtml() {
    const ok = [
        ['Listed on the Training Provider page', 'with the green Verified provider badge.'],
        ['The phone, WhatsApp or e-mail matches', 'the details under View Profile.'],
        ['You pay the company on the profile', 'and the account name is that company.'],
    ];
    const bad = [
        ['Not on the list', 'Safety Buddy has not verified them.'],
        ['A number or e-mail not on the profile', 'even if the name and logo look right.'],
        ['Pay into a personal account', 'or "pay today or lose your place".'],
        ['Asks for your password or OTP code', 'Safety Buddy never asks for these.'],
    ];
    const row = (cls, icon) => ([t, s]) => `<li class="${cls}"><span class="ic">${icon}</span><span><b>${esc(t)}</b><small>${esc(s)}</small></span></li>`;
    return page(`
<main>
  <p class="kicker">Before you pay a Training Provider</p>
  <h1>Is it really them?</h1>
  <div class="cols">
    <section class="card good" id="good"><h2>Safe to continue</h2><ul>${ok.map(row('g', '&#10003;')).join('')}</ul></section>
    <section class="card bad" id="bad"><h2>Stop. Red flags</h2><ul>${bad.map(row('r', '!')).join('')}</ul></section>
  </div>
  <div class="official" id="official"><img src="${logo()}" alt=""><div><b>Not sure? Ask Safety Buddy first.</b>
  <span>Our only numbers: <strong>016-886 5619</strong> (phone &amp; WhatsApp) &middot; <strong>hello@sbcmeri.com</strong></span></div></div>
</main>`, `
main{max-width:1180px;margin:0 auto;padding:54px 40px}
.kicker{font-size:15px;font-weight:800;letter-spacing:.22em;text-transform:uppercase;color:#a16207}
h1{font-size:46px;font-weight:900;letter-spacing:-.02em;margin:8px 0 28px}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:24px}
.card{border-radius:22px;padding:26px 28px;background:#fff;border:2px solid}
.good{border-color:#86efac}.bad{border-color:#fca5a5}
h2{font-size:22px;font-weight:900;margin-bottom:14px}.good h2{color:#15803d}.bad h2{color:#b91c1c}
ul{list-style:none;display:grid;gap:14px}
li{display:flex;gap:14px;align-items:flex-start;font-size:19px;line-height:1.3}
li small{display:block;font-size:16px;color:#5b6470;margin-top:2px}
.ic{flex:none;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:17px;color:#fff}
.g .ic{background:#16a34a}.r .ic{background:#dc2626}
.official{margin-top:24px;display:flex;align-items:center;gap:18px;background:#0f141a;color:#fff;border-radius:22px;padding:20px 26px}
.official img{width:58px;height:58px;border-radius:50%}
.official b{display:block;font-size:21px;color:#facc15}.official span{font-size:18px;color:#d1d5db}.official strong{color:#fff}`);
}

// ---------------------------------------------------------------- chat
/**
 * A phone with a chat to Safety Buddy. `stage`: 'draft' (the filled-in message, not sent yet),
 * 'reply' (sent, Safety Buddy answers with how to pay), 'receipt' (the customer sends the receipt).
 */
export function chatHtml({ message, amount, orderNo, company, stage }) {
    const time = (m) => `<i>10:${m}</i>`;
    const me = (html, m) => `<div class="msg me">${html}${time(m)}</div>`;
    const them = (html, m) => `<div class="msg them">${html}${time(m)}</div>`;
    const sent = me(lines(message), '41');
    const reply = them(`Thank you! Please pay <b>RM ${esc(amount)}</b> to:
        <div class="bank" id="bank"><span>Bank</span><b class="blur">Bank name here</b><span>Account name</span><b class="blur">Company account name</b><span>Account no.</span><b class="blur">0000 0000 0000</b></div>
        Put <b>${esc(orderNo)}</b> as the payment reference, then send the receipt in this chat.`, '43');
    const receipt = me(`<div class="att" id="att"><div class="mini"><span class="tick">&#10003;</span><b>Transfer successful</b><em>RM ${esc(amount)}</em><small>Ref: ${esc(orderNo)}</small><span class="wm">SAMPLE</span></div></div>Payment for ${esc(orderNo)} (${esc(company)}). Receipt attached.`, '52');
    const ack = them('Received, thank you. We will check it and confirm your order in Safety Buddy.', '53');
    const body = stage === 'draft' ? '' : stage === 'reply' ? sent + reply : sent + reply + receipt + ack;
    const input = stage === 'draft'
        ? `<div class="compose" id="compose"><div class="draft">${lines(message)}</div><button id="send" aria-label="Send">&#10148;</button></div>`
        : `<div class="compose"><div class="draft empty">Message</div><button aria-label="Send">&#10148;</button></div>`;
    return page(`
<div class="stage">
  <div class="phone">
    <header id="head"><img src="${logo()}" alt=""><div><b>Safety Buddy</b><small>+60 16-886 5619</small></div><span class="app">WhatsApp</span></header>
    <div class="chat" id="chat"><div class="day">Today</div>${body}</div>
    ${input}
  </div>
</div>`, `
body{background:linear-gradient(135deg,#eef0ec,#e4e7e2)}
.stage{height:100%;display:flex;align-items:center;justify-content:center}
.phone{width:470px;height:860px;border-radius:44px;background:#efeae2;border:12px solid #111;box-shadow:0 30px 80px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden}
header{display:flex;align-items:center;gap:12px;background:#1f2c34;color:#fff;padding:20px 18px 14px}
header img{width:44px;height:44px;border-radius:50%;background:#fff}
header b{display:block;font-size:19px}header small{font-size:14px;color:#cbd5e1}
header .app{margin-left:auto;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;background:#25d36622;color:#86efac;border-radius:999px;padding:4px 10px}
.chat{flex:1;overflow:hidden;padding:14px 14px 6px;display:flex;flex-direction:column;gap:8px;justify-content:flex-end}
.day{align-self:center;background:#fff;color:#54656f;font-size:13px;border-radius:8px;padding:4px 10px;margin-bottom:4px}
.msg{max-width:84%;font-size:16px;line-height:1.38;padding:8px 10px 18px;border-radius:12px;position:relative;box-shadow:0 1px 1px rgba(0,0,0,.08)}
.msg i{position:absolute;right:9px;bottom:4px;font-style:normal;font-size:11px;color:#667781}
.me{align-self:flex-end;background:#e2f5d9;border-top-right-radius:3px}
.them{align-self:flex-start;background:#fff;border-top-left-radius:3px}
.bank{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;background:#f3f4f6;border-radius:8px;padding:8px 10px;margin:6px 0;font-size:15px}
.bank span{color:#667781}
.att{margin:-2px -4px 6px}
.mini{position:relative;overflow:hidden;background:#fff;border-radius:8px;padding:14px;display:grid;gap:2px;text-align:center;border:1px solid #e5e7eb}
.mini .tick{margin:0 auto 4px;width:30px;height:30px;border-radius:50%;background:#16a34a;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900}
.mini b{font-size:15px}.mini em{font-style:normal;font-size:22px;font-weight:900}.mini small{color:#667781;font-size:13px}
.mini .wm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:40px;font-weight:900;color:rgba(220,38,38,.18);transform:rotate(-18deg)}
.compose{display:flex;align-items:flex-end;gap:8px;padding:8px 10px 14px}
.draft{flex:1;background:#fff;border-radius:22px;padding:10px 16px;font-size:16px;line-height:1.38;max-height:330px;overflow:hidden}
.draft.empty{color:#8696a0}
.compose button{flex:none;width:48px;height:48px;border-radius:50%;border:0;background:#00a884;color:#fff;font-size:20px}`);
}

// ---------------------------------------------------------------- receipt
/** A generic online-banking transfer receipt, watermarked SAMPLE. Not any real bank's design. */
export function receiptHtml({ amount, orderNo, company, date }) {
    const rows = [
        ['Date & time', esc(date)],
        ['Amount', `<b class="amt">RM ${esc(amount)}</b>`],
        ['From', `${esc(company)}<small>Your account</small>`],
        ['To', '<span class="blur">Recipient company name</span><small class="blur">Bank · 0000 0000 0000</small>'],
        ['Recipient reference', `<b class="ref" id="ref">${esc(orderNo)}</b>`],
        ['Payment details', 'Safety Buddy order'],
        ['Transaction ID', '<span class="blur">000000000000</span>'],
    ];
    return page(`
<div class="stage">
  <div class="rc" id="receipt">
    <div class="band">SAMPLE ONLY &middot; FOR ILLUSTRATION</div>
    <div class="top"><span class="tick">&#10003;</span><h1>Transfer successful</h1><p>Online banking &middot; Instant transfer</p></div>
    <dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <p class="foot">Save or screenshot this page, then send it in the WhatsApp chat.</p>
    <span class="wm">SAMPLE</span>
  </div>
</div>`, `
body{background:linear-gradient(135deg,#eef0ec,#e4e7e2)}
.stage{height:100%;display:flex;align-items:center;justify-content:center}
.rc{position:relative;overflow:hidden;width:560px;background:#fff;border-radius:22px;box-shadow:0 30px 80px rgba(0,0,0,.18)}
.band{background:#dc2626;color:#fff;text-align:center;font-size:13px;font-weight:800;letter-spacing:.18em;padding:7px}
.top{text-align:center;padding:26px 30px 18px;border-bottom:1px dashed #d1d5db}
.top .tick{margin:0 auto 10px;width:58px;height:58px;border-radius:50%;background:#16a34a;color:#fff;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:900}
h1{font-size:28px;font-weight:900}.top p{color:#6b7280;font-size:15px;margin-top:2px}
dl{padding:14px 30px}
dl div{display:flex;justify-content:space-between;gap:18px;padding:10px 0;border-bottom:1px solid #f1f2f4;font-size:17px}
dt{color:#6b7280}dd{text-align:right;font-weight:600}dd small{display:block;font-size:13px;color:#9ca3af;font-weight:500}
.amt{font-size:24px;font-weight:900}.ref{background:#fef9c3;border-radius:6px;padding:2px 8px}
.foot{padding:4px 30px 24px;color:#6b7280;font-size:14px;text-align:center}
.wm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:120px;font-weight:900;color:rgba(220,38,38,.10);transform:rotate(-22deg);pointer-events:none}`);
}

// ---------------------------------------------------------------- image viewer
/** Shows a picture (e.g. page 1 of a PDF) the way a PDF viewer would. */
export function viewerHtml(dataUrl, title) {
    return page(`<div class="bar">${esc(title)}</div><div class="wrap"><img id="doc" src="${dataUrl}" alt=""></div>`, `
body{background:#525659}
.bar{height:46px;background:#323639;color:#f1f3f4;font-size:15px;display:flex;align-items:center;padding:0 18px}
.wrap{height:calc(100% - 46px);display:flex;justify-content:center;padding:20px;overflow:hidden}
img{height:100%;box-shadow:0 4px 18px rgba(0,0,0,.4);background:#fff}`);
}
