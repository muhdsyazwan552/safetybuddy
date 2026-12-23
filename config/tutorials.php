<?php

// Video tutorials shown on the FAQ page (/faq).
// Each video is made in video-tutorials/ and uploaded with `php artisan tutorials:upload`
// to the S3 bucket under tutorials/<folder>/<slug>.mp4 (poster: <slug>.jpg).
// `tab` is the FAQ role tab the video is listed under.

return [
    'prefix' => 'tutorials',

    // how long a signed video link stays valid after the FAQ page is opened
    'link_hours' => 6,

    'videos' => [
        // General: for everyone. Signed out, except My profile (the demo Inspector).
        // general-status-words is drawn, not recorded (video-tutorials/remotion/src/StatusWords.tsx).
        ['slug' => 'general-what-is', 'folder' => 'general', 'tab' => 'general', 'title' => 'What is Safety Buddy?', 'summary' => 'A quick look around the home page: modules, roles, pricing and help.', 'seconds' => 22, 'web' => true],
        ['slug' => 'general-register', 'folder' => 'general', 'tab' => 'general', 'title' => 'Register your company', 'summary' => 'Create your Company Admin account, then verify your e-mail.', 'seconds' => 27, 'web' => true],
        // hidden (draft): the recording still says the free trial is 3 days. Record it again, then remove 'draft'.
        ['slug' => 'general-plans', 'folder' => 'general', 'tab' => 'general', 'title' => 'Plans and free trial', 'summary' => 'The packages, and the 1-day free trial.', 'seconds' => 24, 'web' => true, 'draft' => true],
        ['slug' => 'general-check-provider', 'folder' => 'general', 'tab' => 'general', 'title' => 'Is this Training Provider real?', 'summary' => 'Check the Verified provider list, and that the phone, WhatsApp or e-mail is really theirs, before you pay.', 'seconds' => 29, 'web' => true],
        ['slug' => 'general-pay-whatsapp', 'folder' => 'general', 'tab' => 'general', 'title' => 'Register, buy a package and pay by WhatsApp', 'summary' => 'New company: register, verify your e-mail, choose a package, place the order, pay by WhatsApp and send the receipt.', 'seconds' => 46, 'web' => true],
        ['slug' => 'general-status-words', 'folder' => 'general', 'tab' => 'general', 'title' => 'Status words explained', 'summary' => 'Pending verification, Verified, Approved, Returned, Active, and the SPGPNC rank.', 'seconds' => 32, 'web' => true],
        ['slug' => 'general-sign-in', 'folder' => 'general', 'tab' => 'general', 'title' => 'Sign in', 'summary' => 'E-mail and password. The first password is your phone number.', 'seconds' => 19],
        ['slug' => 'general-forgot-password', 'folder' => 'general', 'tab' => 'general', 'title' => 'Forgot your password', 'summary' => 'Get a temporary password by e-mail.', 'seconds' => 14],
        ['slug' => 'general-my-profile', 'folder' => 'general', 'tab' => 'general', 'title' => 'Change your password and details', 'summary' => 'My profile: your name, phone and a new password.', 'seconds' => 19],

        // Inspector
        ['slug' => 'inspector-create-inspection', 'folder' => 'inspector', 'tab' => 'inspector', 'title' => 'Create an inspection', 'summary' => 'From Home to submitted: project, Safety Passport sampling, finding, photo.', 'seconds' => 49],
        ['slug' => 'inspector-report-incident', 'folder' => 'inspector', 'tab' => 'inspector', 'title' => 'Report an incident', 'summary' => 'The five parts of the incident form, then Submit Report.', 'seconds' => 49],
        ['slug' => 'inspector-toolbox-talk', 'folder' => 'inspector', 'tab' => 'inspector', 'title' => 'Record a toolbox talk', 'summary' => 'Attendees, topics and a group photo, saved without an inspection.', 'seconds' => 34],

        // Contractor leader
        ['slug' => 'contractor-portal-tour', 'folder' => 'contractor', 'tab' => 'contractor', 'title' => 'Your company page', 'summary' => 'Open the leader link and find Attendance, Cases, Staff, Passport and Machinery.', 'seconds' => 23],
        ['slug' => 'contractor-safety-passport', 'folder' => 'contractor', 'tab' => 'contractor', 'title' => 'Safety Passport', 'summary' => 'Brief your team, then tick every rule so the company is Active.', 'seconds' => 19],
        ['slug' => 'contractor-register-staff', 'folder' => 'contractor', 'tab' => 'contractor', 'title' => 'Register one worker', 'summary' => 'Agree to the Safety Passport topics, then add the worker\'s details.', 'seconds' => 32],
        ['slug' => 'contractor-register-many', 'folder' => 'contractor', 'tab' => 'contractor', 'title' => 'Register many workers', 'summary' => 'Brief the group on the Safety Passport, then paste the list of workers.', 'seconds' => 32],
        ['slug' => 'contractor-edit-remove-staff', 'folder' => 'contractor', 'tab' => 'contractor', 'title' => 'Edit or remove a worker', 'summary' => 'Fix a worker\'s details, or remove someone who left.', 'seconds' => 27],
        ['slug' => 'contractor-staff-certificate', 'folder' => 'contractor', 'tab' => 'contractor', 'title' => 'Add a worker\'s certificate', 'summary' => 'Certificate name, expiry date and the file.', 'seconds' => 24],
        ['slug' => 'contractor-attendance', 'folder' => 'contractor', 'tab' => 'contractor', 'title' => 'Submit daily attendance', 'summary' => 'Tick who worked; manhours are counted for you.', 'seconds' => 24],
        ['slug' => 'contractor-reply-nc', 'folder' => 'contractor', 'tab' => 'contractor', 'title' => 'Reply to an NC case', 'summary' => 'Write the action you took and add a photo of the fix.', 'seconds' => 24],
        ['slug' => 'contractor-reply-cc', 'folder' => 'contractor', 'tab' => 'contractor', 'title' => 'Reply to a CC case', 'summary' => 'Answer a client complaint with your action and a photo.', 'seconds' => 24],
        ['slug' => 'contractor-add-machinery', 'folder' => 'contractor', 'tab' => 'contractor', 'title' => 'Add machinery', 'summary' => 'Machine name, Certificate of Fitness, expiry and operator.', 'seconds' => 29],
        ['slug' => 'contractor-reports', 'folder' => 'contractor', 'tab' => 'contractor', 'title' => 'Download reports', 'summary' => 'The staff list report and the Safety Passport PDF.', 'seconds' => 21],

        // Company Admin: recorded on a computer ('web' => true: a landscape video)
        ['slug' => 'admin-portal-tour', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'Your admin dashboard', 'summary' => 'The dashboard, the side menu and Settings.', 'seconds' => 22, 'web' => true],
        ['slug' => 'admin-safety-passport', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'Safety Passport rules', 'summary' => 'Read and edit the rules every worker agrees to.', 'seconds' => 22, 'web' => true],
        ['slug' => 'admin-penalty', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'Compliance & Penalty', 'summary' => 'Targets, penalty amounts and Gold / Silver ranks.', 'seconds' => 22, 'web' => true],
        ['slug' => 'admin-employees', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'Manage employees', 'summary' => 'Seats for each role, then add or edit staff.', 'seconds' => 27, 'web' => true],
        ['slug' => 'admin-contractors', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'Contractors', 'summary' => 'The list, slots, a contractor\'s details and the share link.', 'seconds' => 24, 'web' => true],
        ['slug' => 'admin-create-project', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'Create a project', 'summary' => 'Dates, status, inspector and contractor.', 'seconds' => 27, 'web' => true],
        ['slug' => 'admin-project-team', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'Manage a project\'s team', 'summary' => 'Assign an inspector or contractor, edit the project, set it inactive.', 'seconds' => 24, 'web' => true],
        ['slug' => 'admin-toolbox-inspection', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'Toolbox & Inspection', 'summary' => 'Every site visit, its status and its review.', 'seconds' => 27, 'web' => true],
        ['slug' => 'admin-nc-cc', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'NC & CC cases', 'summary' => 'Non-Conformance and Client Complaint: the case, the reply, Reopen.', 'seconds' => 27, 'web' => true],
        ['slug' => 'admin-incidents', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'Incident Statistic', 'summary' => 'Incidents, charts, Report Incident and the review.', 'seconds' => 27, 'web' => true],
        ['slug' => 'admin-manhours', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'Company Manhours', 'summary' => 'Daily records, monitoring, Overall view and the report.', 'seconds' => 24, 'web' => true],
        ['slug' => 'admin-daily-monthly', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'Daily & Monthly Reports', 'summary' => 'SPGPNC score, BSPR rank, penalty, and when a report is complete.', 'seconds' => 27, 'web' => true],
        ['slug' => 'admin-pdf-reports', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'Generate a PDF report', 'summary' => 'Which reports have a PDF, and when the Generate Report button appears.', 'seconds' => 29, 'web' => true],
        ['slug' => 'admin-company-details', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'Company details', 'summary' => 'Settings: Personal, then your logo, company name and contact details.', 'seconds' => 24, 'web' => true],
        ['slug' => 'admin-membership', 'folder' => 'company-admin', 'tab' => 'company-admin', 'title' => 'Membership & slots', 'summary' => 'Your package, extra Inspector or Contractor slots and payments.', 'seconds' => 24, 'web' => true],

        // Manager
        ['slug' => 'manager-portal-tour', 'folder' => 'manager', 'tab' => 'manager', 'title' => 'Your review portal', 'summary' => 'Home, the bottom tabs and the More menu.', 'seconds' => 24],
        ['slug' => 'manager-approve-visit', 'folder' => 'manager', 'tab' => 'manager', 'title' => 'Approve a toolbox talk & inspection', 'summary' => 'Open a record the Supervisor has verified and approve it.', 'seconds' => 22],
        ['slug' => 'manager-return-visit', 'folder' => 'manager', 'tab' => 'manager', 'title' => 'Return a record to the inspector', 'summary' => 'Write what must be fixed and send it back.', 'seconds' => 24],
        ['slug' => 'manager-approve-worker', 'folder' => 'manager', 'tab' => 'manager', 'title' => 'Approve a contractor worker', 'summary' => 'Check the worker\'s details and Safety Passport, then approve.', 'seconds' => 22],
        ['slug' => 'manager-approve-many', 'folder' => 'manager', 'tab' => 'manager', 'title' => 'Approve many workers at once', 'summary' => 'Tick the workers and tap Approve selected.', 'seconds' => 19],
        ['slug' => 'manager-close-case', 'folder' => 'manager', 'tab' => 'manager', 'title' => 'Close an NC / CC case', 'summary' => 'Check the contractor\'s reply and photo, then close or return it.', 'seconds' => 27],
        ['slug' => 'manager-close-incident', 'folder' => 'manager', 'tab' => 'manager', 'title' => 'Approve and close an incident', 'summary' => 'Write your reply to an incident the Supervisor has reviewed.', 'seconds' => 24],
        ['slug' => 'manager-reports', 'folder' => 'manager', 'tab' => 'manager', 'title' => 'Contractor performance', 'summary' => 'Daily and monthly reports, and each subcontractor\'s record.', 'seconds' => 27],

        // Supervisor
        ['slug' => 'supervisor-portal-tour', 'folder' => 'supervisor', 'tab' => 'supervisor', 'title' => 'Your review portal', 'summary' => 'Home, the bottom tabs and the More menu.', 'seconds' => 24],
        ['slug' => 'supervisor-verify-visit', 'folder' => 'supervisor', 'tab' => 'supervisor', 'title' => 'Verify a toolbox talk & inspection', 'summary' => 'Check a new record, then verify it for the Manager.', 'seconds' => 22],
        ['slug' => 'supervisor-return-visit', 'folder' => 'supervisor', 'tab' => 'supervisor', 'title' => 'Return a record to the inspector', 'summary' => 'Write what must be fixed and send it back.', 'seconds' => 24],
        ['slug' => 'supervisor-verify-worker', 'folder' => 'supervisor', 'tab' => 'supervisor', 'title' => 'Verify a contractor worker', 'summary' => 'Check the worker\'s details and Safety Passport, then verify.', 'seconds' => 22],
        ['slug' => 'supervisor-verify-many', 'folder' => 'supervisor', 'tab' => 'supervisor', 'title' => 'Verify many workers at once', 'summary' => 'Tick the workers and tap Verify selected.', 'seconds' => 19],
        ['slug' => 'supervisor-close-case', 'folder' => 'supervisor', 'tab' => 'supervisor', 'title' => 'Close an NC / CC case', 'summary' => 'Check the contractor\'s reply and photo, then close or return it.', 'seconds' => 27],
        ['slug' => 'supervisor-review-incident', 'folder' => 'supervisor', 'tab' => 'supervisor', 'title' => 'Review an incident', 'summary' => 'Write your reply and send it to the Manager.', 'seconds' => 24],
        ['slug' => 'supervisor-reports', 'folder' => 'supervisor', 'tab' => 'supervisor', 'title' => 'Contractor performance', 'summary' => 'Daily and monthly reports, and each subcontractor\'s record.', 'seconds' => 27],

        // Contractor worker (staff link)
        ['slug' => 'staff-self-register', 'folder' => 'worker', 'tab' => 'contractor', 'title' => 'Workers: register yourself', 'summary' => 'From the staff link: read the rules, add your details.', 'seconds' => 32],
    ],
];
