---
name: safetybuddy-tutorial-video
description: Make, redo or fix a Safety Buddy FAQ tutorial video (the short step-by-step how-to videos on /faq, recorded with Playwright and rendered with Remotion in video-tutorials/). Use it whenever the user asks for a new video, "buat video", "generate video", "jana video", a tutorial or guide video for a role (Company Admin, Inspector, Manager, Supervisor, Contractor, worker, General), to re-record or adjust an existing video, fix a highlight box or caption, or to add or remove a video on the FAQ page, even if they do not say "Remotion" or "template".
---

# Safety Buddy tutorial videos

Every FAQ video follows one template so the set looks like one series: a zoom on the real screen, the
control highlighted, a short caption with one line of explanation, and three tips at the end. The kit
lives in `video-tutorials/`; read `video-tutorials/README.md` (house style, commands) before starting.

## Workflow

1. **Agree the list first.** For more than one video, propose a short table (title, what it shows,
   phone or computer, about how many seconds) and wait for the user's yes. Users here write in Malay:
   answer in Malay, keep the video text in English like the app.
2. **Explore before writing.** Open the pages to learn the real labels and states:
   `node video-tutorials/capture/explore-web.mjs /path` (Company Admin, computer) or
   `node video-tutorials/capture/explore.mjs <role> /path` (phone roles). They are read only and save
   screenshots in `capture/explore/`. Look at the screenshots; do not guess selectors.
3. **Start the video:** `node video-tutorials/new-video.mjs <slug> --title ... --summary ... --faq-summary ...`.
   The slug prefix picks the account, the format and the FAQ tab (see the script header).
4. **Write the steps** in `capture/tutorials/<slug>.mjs` following the template's patterns, and the
   three tips in `remotion/src/tutorials/index.ts`.
5. **Dry run and check every box:** `node video-tutorials/make-video.mjs <slug> --dry`, then look at
   `capture/dry/<slug>/sheet.png`. Every red box must sit on its target. A box in empty space usually
   means the page was still animating or scrolling when it was measured: wait for the list to settle
   (`page.waitForFunction`) before the shot. Admin pages scroll inside `<main>`, not the window.
6. **Make it:** `node video-tutorials/make-video.mjs <slug>`; look at two or three frames
   (`npx remotion still <slug> out/x.jpg --frame=N --scale=0.5` in `remotion/`), then
   `--no-record --upload` to publish. Confirm on `/faq?role=<tab>` that the card, poster and video load.
7. **Report** in Malay: the steps the video shows, its length, what data (if any) changed, and anything
   the user should know (demo text visible, something blurred, a known app issue seen while recording).
   Remind them that nothing is committed and `npm run build` is needed for production.

## Rules that protect the user

- **Data.** Record with the demo company only (`capture/creds.json`, Dasar Jati). Never sign in as, or
  change data of, a real customer, and never use another company's admin account. A dry run must change
  nothing: put the saving click behind `if (SUBMIT)`. If a video can only be made by creating or changing
  real records (an order, a new company), ask the user first and say what will be created and how it is
  cleaned up; `capture/tools/test-company.php` registers-and-deletes a test company on a reserved domain.
- **Privacy.** Never print passwords or contractor links from `creds.json` in chat. Blur personal e-mails,
  phone numbers and secret links in frames (`blurPrivate`). A real business's public contact may stay
  visible only when the video is about checking it; say so to the user.
- **Outside the app** (WhatsApp, a bank, e-mail): draw it with `capture/tutorials/shared/mock.mjs`, mark it
  as an example, blur account numbers, and never invent an official-looking bank account.
- **S3.** Uploading is part of `--upload`. Deleting an object from S3 needs the user's explicit yes.
- **Git.** Do not commit. Videos stay out of git (`docs/videos/` is excluded locally; S3 is the master copy).

## Style in one glance

| Part | Rule | Example |
|---|---|---|
| Steps | 8–14, under ~35 s | |
| Caption | imperative, about 6 words or fewer | "Click Place Order" |
| View step | names what is shown, `noTap: true` | "Your order number" |
| Sub | one sentence, why or what next | "Nothing is sent before this." |
| Last step | `final: true`, the result | "Payment confirmed: Paid" |
| Tips | three, two-word title + one line | ["Order number", "Use it as the payment reference."] |
