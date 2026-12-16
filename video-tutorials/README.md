# Video tutorials

Short how-to videos for the FAQ page (`/faq`). Phone videos (9:16) for the field roles, computer videos
(16:9, in a browser window) for the Company Admin and the General tab. Each step: a zoom on the screen,
the control highlighted, a short caption and one line of explanation; tips at the end.

```
new-video.mjs   starts a video: script from the template + Remotion entry + FAQ entry (draft)
make-video.mjs  records, renders, makes the poster, sets the length, uploads and shows it on the FAQ
capture/        records the steps: signs in with a test account, screenshots each step and its target
remotion/       turns the recorded steps into the video (intro, zoom + highlight per step, tips)
```

## Make a new video (the template)

One-time setup: `cd capture && npm install`, `cd remotion && npm install`, and copy
`capture/creds.example.json` to `capture/creds.json` with the demo accounts (git-ignored: never commit it).

1. **Start it.** The slug begins with who it is for (`admin-`, `general-`, `inspector-`, `manager-`,
   `supervisor-`, `contractor-`, `staff-`), which picks the account, phone or computer, and the FAQ tab:
   ```
   node new-video.mjs admin-add-employee --title "Add an employee" --summary "Name, IC and position, then Save." --faq-summary "Longer text for the FAQ card."
   ```
2. **Write the steps** in `capture/tutorials/<slug>.mjs` (the template shows every pattern) and the three
   tips in `remotion/src/tutorials/index.ts`. To find selectors: `node capture/explore-web.mjs /page` (computer)
   or `node capture/explore.mjs <role> /page` (phone) list the controls and save screenshots.
3. **Check it** (changes nothing in the app):
   ```
   node make-video.mjs <slug> --dry
   ```
   Open `capture/dry/<slug>/sheet.png`: every red box must sit on its target. Fix and repeat.
4. **Make it and put it on the FAQ:**
   ```
   node make-video.mjs <slug> --upload
   ```
   Without `--upload` it stops after rendering (`docs/videos/<slug>.mp4`) so you can watch it first; run
   again with `--no-record --upload` to upload that render. The FAQ entry stays hidden (`'draft' => true`)
   until the upload.
5. **List it** in the table below, then `npm run build` for production.

### House style

- 8 to 14 steps, under ~35 seconds. One `t.shot()` per step.
- Caption: what to do, imperative, about 6 words or fewer ("Click Buy Now"). A step that only shows
  something names it ("Your order number") and has `noTap: true`. The last step has `final: true`.
- Sub: one short sentence: why, or what happens next. English, like the app.
- Tips: three, each a two-word title and one short line.
- Demo data only (the demo company Dasar Jati, `creds.json`). Never use a real customer's account.
- Private details are blurred with `blurPrivate(t)` (`{ wide: true }` for pages full of e-mails or phones).
- A recording saves only with `--submit`; dry runs change nothing. Put the one saving click behind
  `if (SUBMIT)`. Never click Delete, Reopen, Approve or Buy unless the video is about exactly that.
- Steps outside the app (a WhatsApp chat, a bank receipt, a checklist) are drawn with
  `capture/tutorials/shared/mock.mjs`, marked as examples, with bank details blurred.
- A video that has to create a company (e.g. registering) uses a test company on a reserved test domain
  and deletes it afterwards: `capture/tools/test-company.php`, as in `general-pay-whatsapp.mjs`.

## Put an existing video on the FAQ page by hand

1. `docs/videos/<slug>.mp4` and `docs/videos/posters/<slug>.jpg`
   (`npx remotion still <slug> ../../docs/videos/posters/<slug>.jpg --frame=60 --scale=0.5`).
2. An entry in `config/tutorials.php` (folder = S3 folder, tab = FAQ tab, seconds, `'web' => true` for
   computer videos).
3. `php artisan tutorials:upload <slug>`: files go to the private S3 bucket under `tutorials/<folder>/`;
   the FAQ page shows them with signed links. The videos are kept on S3, not in git.

## Videos

| Role      | Video                 | Script                                        |
|-----------|-----------------------|-----------------------------------------------|
| Inspector | Create an inspection  | `capture/tutorials/inspector-create-inspection.mjs` |
| Inspector | Report an incident    | `capture/tutorials/inspector-report-incident.mjs`   |
| Inspector | Record a toolbox talk | `capture/tutorials/inspector-toolbox-talk.mjs`      |
| Contractor | Your company page     | `capture/tutorials/contractor-portal-tour.mjs` |
| Contractor | Safety Passport       | `capture/tutorials/contractor-safety-passport.mjs` |
| Contractor | Register one worker   | `capture/tutorials/contractor-register-staff.mjs` |
| Contractor | Register many workers | `capture/tutorials/contractor-register-many.mjs` |
| Contractor | Edit or remove a worker | `capture/tutorials/contractor-edit-remove-staff.mjs` |
| Contractor | Add a worker's certificate | `capture/tutorials/contractor-staff-certificate.mjs` |
| Contractor | Submit daily attendance | `capture/tutorials/contractor-attendance.mjs` |
| Contractor | Reply to an NC case   | `capture/tutorials/contractor-reply-nc.mjs` |
| Contractor | Reply to a CC case    | `capture/tutorials/contractor-reply-cc.mjs` |
| Contractor | Add machinery         | `capture/tutorials/contractor-add-machinery.mjs` |
| Contractor | Download reports      | `capture/tutorials/contractor-reports.mjs` |
| Worker    | Register yourself     | `capture/tutorials/staff-self-register.mjs` |
| Manager   | Your review portal | `capture/tutorials/manager-portal-tour.mjs` |
| Manager   | Approve a toolbox talk & inspection | `capture/tutorials/manager-approve-visit.mjs` |
| Manager   | Return a record | `capture/tutorials/manager-return-visit.mjs` |
| Manager   | Approve a contractor worker | `capture/tutorials/manager-approve-worker.mjs` |
| Manager   | Approve many workers | `capture/tutorials/manager-approve-many.mjs` |
| Manager   | Close an NC / CC case | `capture/tutorials/manager-close-case.mjs` |
| Manager   | Approve and close an incident | `capture/tutorials/manager-close-incident.mjs` |
| Manager   | Contractor performance | `capture/tutorials/manager-reports.mjs` |
| Supervisor | Your review portal | `capture/tutorials/supervisor-portal-tour.mjs` |
| Supervisor | Verify a toolbox talk & inspection | `capture/tutorials/supervisor-verify-visit.mjs` |
| Supervisor | Return a record | `capture/tutorials/supervisor-return-visit.mjs` |
| Supervisor | Verify a contractor worker | `capture/tutorials/supervisor-verify-worker.mjs` |
| Supervisor | Verify many workers | `capture/tutorials/supervisor-verify-many.mjs` |
| Supervisor | Close an NC / CC case | `capture/tutorials/supervisor-close-case.mjs` |
| Supervisor | Review an incident | `capture/tutorials/supervisor-review-incident.mjs` |
| Supervisor | Contractor performance | `capture/tutorials/supervisor-reports.mjs` |
| Company Admin | Your admin dashboard | `capture/tutorials/admin-portal-tour.mjs` |
| Company Admin | Company details | `capture/tutorials/admin-company-details.mjs` |
| Company Admin | Manage employees | `capture/tutorials/admin-employees.mjs` |
| Company Admin | Create a project | `capture/tutorials/admin-create-project.mjs` |
| Company Admin | Safety Passport rules | `capture/tutorials/admin-safety-passport.mjs` |
| Company Admin | Compliance & Penalty | `capture/tutorials/admin-penalty.mjs` |
| Company Admin | Contractors | `capture/tutorials/admin-contractors.mjs` |
| Company Admin | Manage a project's team (saves nothing) | `capture/tutorials/admin-project-team.mjs` |
| Company Admin | Toolbox & Inspection | `capture/tutorials/admin-toolbox-inspection.mjs` |
| Company Admin | NC & CC cases (Reopen is not clicked) | `capture/tutorials/admin-nc-cc.mjs` |
| Company Admin | Incident Statistic | `capture/tutorials/admin-incidents.mjs` |
| Company Admin | Company Manhours | `capture/tutorials/admin-manhours.mjs` |
| Company Admin | Daily & Monthly Reports | `capture/tutorials/admin-daily-monthly.mjs` |
| Company Admin | Generate a PDF report (when the button appears) | `capture/tutorials/admin-pdf-reports.mjs` |
| Company Admin | Membership & slots (buys nothing) | `capture/tutorials/admin-membership.mjs` |
| General | What is Safety Buddy? (computer) | `capture/tutorials/general-what-is.mjs` |
| General | Register your company (computer, stops before Create account) | `capture/tutorials/general-register.mjs` |
| General | Plans and free trial (computer) | `capture/tutorials/general-plans.mjs` |
| General | Is this Training Provider real? (computer) | `capture/tutorials/general-check-provider.mjs` |
| General | Register, buy a package and pay by WhatsApp (computer). **Changes data:** registers the test company admin@kenyalang.example and places one real order, then `tools/test-company.php cleanup` deletes them. Chat and bank receipt are drawn by `shared/mock.mjs` (receipt marked SAMPLE; also saves `docs/videos/samples/sample-payment-receipt.png`) | `capture/tutorials/general-pay-whatsapp.mjs` |
| General | Sign in | `capture/tutorials/general-sign-in.mjs` |
| General | Forgot your password (stops before Send) | `capture/tutorials/general-forgot-password.mjs` |
| General | Change your password and details (saves nothing) | `capture/tutorials/general-my-profile.mjs` |
| General | Status words explained (drawn, no recording) | `remotion/src/StatusWords.tsx` |

## Notes

- Manager, Supervisor and Company Admin videos use `accounts.manager` / `accounts.supervisor` / `accounts.admin` in `creds.json`.
- Role `guest` in `startTutorial(slug, 'guest', { start: '/login' })` records signed out (the General videos).
- Company Admin videos are recorded on a computer: `startTutorial(slug, role, { web: true })` records a 1440x900 browser, the entry in `remotion/src/tutorials/index.ts` has `web: true` (a 1920x1080 video in a browser window, `src/Browser.tsx`) and the entry in `config/tutorials.php` has `'web' => true` (a landscape card and player on the FAQ page).
- Company Admin videos blur the demo accounts' e-mails and phone numbers and the contractors' secret links (`blurPrivate` in `capture/tutorials/shared/admin.mjs`): a new account's first password is its phone number. Company details and Safety Passport stop before Save on purpose. Pages of the review portal: `capture/tutorials/shared/review.mjs`.
- Recording uses Chrome, or Edge when Chrome cannot start (`capture/browser.mjs`).
- Contractors sign in with a link, not a password: `creds.json` holds the demo company's leader and staff
  links under `contractor` (see `creds.example.json`).

- Needs Google Chrome installed (the capture uses the system Chrome through `playwright-core`).
- Remotion is free for individuals and companies of up to 3 people; larger companies need a company
  licence (remotion.pro).
