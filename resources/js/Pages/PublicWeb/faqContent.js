// FAQ text for /faq, one tab per role. Each answer is a list of blocks:
// a string is a paragraph, an array of strings is a bullet list.
// Keep it in step with the system: menu names are written exactly as they appear on screen.

export const FAQ_ROLES = [
    {
        key: 'general',
        label: 'General',
        intro: 'Signing in, passwords and the words you will see across Safety Buddy.',
        groups: [
            {
                title: 'Getting started',
                items: [
                    {
                        q: 'What is Safety Buddy?',
                        a: [
                            'Safety Buddy is a safety control, performance measurement and reporting system for companies and their contractors. The Safety (WSIS) module is the working part of the system: site visits, toolbox talks, inspections, NC / CC cases, incidents, manhours and daily / monthly reports.',
                            'The other tiles on the module screen (Products & Services, Careers, Training, News, Assist) are previews and are marked Coming soon.',
                        ],
                    },
                    {
                        q: 'Which roles are there and what does each one do?',
                        a: [[
                            'Company Admin - sets up the company: employees, contractors, projects, Safety Passport rules and penalty settings.',
                            'Inspector - goes to site: site visits, toolbox talks, inspections and incident reports.',
                            'Supervisor - checks the inspector\'s work first (verify or return) and approves contractor staff at the first step.',
                            'Manager - gives the final approval, approves contractor staff at the second step and decides on penalties.',
                            'Contractor - uses a link, not a login: the leader link runs the contractor company, the staff link lets workers register.',
                        ]],
                    },
                    {
                        q: 'How do I start a free trial?',
                        a: [
                            'Choose Create account on the home page and register your company. A new company gets a 1-day free trial, once. It starts when you choose Start free trial. The same phone number cannot start another trial. Buying a package ends the trial.',
                        ],
                    },
                ],
            },
            {
                title: 'Signing in and passwords',
                items: [
                    {
                        q: 'How do I sign in?',
                        a: [
                            'Go to Sign in and enter your email and password. You are taken to the screens for your role automatically.',
                            'If your Company Admin created your account, your first password is your phone number. Any spelling works: 0123456789, 012-345 6789 or +60 12-345 6789.',
                        ],
                    },
                    {
                        q: 'I forgot my password. What do I do?',
                        a: [
                            'Choose Forgot password on the sign-in page and enter your email. We send a temporary password that works for 30 minutes. Your old password keeps working until you sign in with one of them.',
                            'Only one email is sent every few minutes, so check your spam folder before asking again.',
                        ],
                    },
                    {
                        q: 'Sign-in stopped working after a few tries.',
                        a: ['After 5 wrong tries, sign-in is paused for a short while to protect your account. Wait a minute and try again, or use Forgot password.'],
                    },
                    {
                        q: 'How do I change my password or details?',
                        a: ['Open My profile from the menu. To set a new password you need your current one.'],
                    },
                ],
            },
            {
                title: 'Status words',
                items: [
                    {
                        q: 'What do Pending verification, Verified, Approved and Returned mean?',
                        a: [[
                            'Pending verification - the inspector has submitted it; the Supervisor has not checked it yet.',
                            'Verified - the Supervisor checked it; it is waiting for the Manager.',
                            'Approved - the Manager approved it. Approved toolbox talks, inspections and visits can be downloaded as PDF.',
                            'Returned - sent back for correction, with a comment. Fix it and submit again.',
                        ]],
                    },
                    {
                        q: 'What do Active, Inactive and Pending mean for a contractor?',
                        a: [[
                            'Contractor company Active - its leader has acknowledged every Safety Passport rule. Otherwise it is Inactive.',
                            'Contractor staff Pending - registered, waiting for Supervisor and Manager approval.',
                            'Contractor staff Active - both approved. The leader can later set a worker Inactive.',
                        ]],
                    },
                    {
                        q: 'What is SPGPNC and what are Gold, Silver and Bronze?',
                        a: [
                            'SPGPNC is the daily and monthly performance score made from the Safety Passport sample (SP), Good (G), Poor (P), Non-Conformance (N) and Client Complaint (C) counts. The score gives a rank of Gold, Silver or Bronze, and any penalties set by the Company Admin.',
                        ],
                    },
                ],
            },
        ],
    },
    {
        key: 'company-admin',
        label: 'Company Admin',
        intro: 'You set the company up and can see and do everything in the Safety workspace.',
        groups: [
            {
                title: 'Setting up',
                items: [
                    {
                        q: 'What should I set up first?',
                        a: [
                            'Work down this list once:',
                            [
                                'Choose your package so seats are available.',
                                'Employee - add your Managers, Supervisors and Inspectors.',
                                'Contractor - add each contractor company and send them their links.',
                                'Project - add your projects and assign staff and contractors.',
                                'Safety Passport - check the rules contractors must accept.',
                                'Compliance & Penalty - check the scores and penalty amounts.',
                            ],
                        ],
                    },
                    {
                        q: 'How do I add an employee?',
                        a: [
                            'Open Employee and add the person with their name, email, phone and role. Their first password is their phone number.',
                            'Each role uses a seat from your package. When a role is full you cannot add more until you upgrade, buy extra inspector seats, or deactivate someone. Deactivating an employee frees the seat.',
                        ],
                    },
                    {
                        q: 'Can I change the company name?',
                        a: ['Yes, from the company profile, but only 2 times. Check the spelling before you save.'],
                    },
                ],
            },
            {
                title: 'Contractors',
                items: [
                    {
                        q: 'How do I add a contractor company?',
                        a: [
                            'Open Contractor and add the company. You need a package with contractor seats assigned first.',
                            'Each contractor gets two links:',
                            [
                                'Staff link - for workers. They read the Safety Passport and register themselves.',
                                'Leader link - for the contractor\'s leader only. It controls staff, attendance, NC / CC replies and machinery. Keep it private; anyone with it can act as the leader.',
                            ],
                        ],
                    },
                    {
                        q: 'Why is my contractor Inactive?',
                        a: [
                            'A contractor becomes Active only when its leader has acknowledged every active Safety Passport rule. If you add or switch on a rule, contractors become Inactive until their leader acknowledges it too.',
                        ],
                    },
                    {
                        q: 'Who approves contractor staff?',
                        a: ['New contractor staff stay Pending until both the Supervisor and the Manager approve them in Staff approval, in either order.'],
                    },
                ],
            },
            {
                title: 'Safety Passport and penalties',
                items: [
                    {
                        q: 'Can I change the Safety Passport rules?',
                        a: [
                            'Yes. Open Safety Passport to edit a rule\'s content, add your own rules, change the order or switch a rule off. Every company starts with 14 rules. The first rule, Safety Passport Rules Briefing, is fixed and cannot be changed.',
                        ],
                    },
                    {
                        q: 'What does Compliance & Penalty do?',
                        a: ['It sets the compliance scores and penalty amounts that the daily and monthly reports use to calculate SPGPNC, the rank and any penalty.'],
                    },
                ],
            },
            {
                title: 'Daily work and reports',
                items: [
                    {
                        q: 'How are site visits, toolbox talks and inspections recorded?',
                        a: [
                            'In Toolbox & Inspection, start a site visit for a project and date. Inside the visit, record the toolbox talk (optional) and one or more inspections. Each one then goes to the Supervisor and the Manager for review.',
                        ],
                    },
                    {
                        q: 'Where do NC and CC cases come from?',
                        a: [
                            'An inspection marked Non-Conformance or Client Complaint opens a case automatically. The contractor leader replies with what happened and what was done; a reviewer then closes it or returns it. Case PDFs are available after it is closed.',
                        ],
                    },
                    {
                        q: 'Which PDFs can I download, and when?',
                        a: [[
                            'Toolbox talk, inspection and full site visit - after approval.',
                            'NC / CC case - after it is closed.',
                            'Incident, attendance, manhours, daily and monthly reports - at any time.',
                        ]],
                    },
                ],
            },
        ],
    },
    {
        key: 'manager',
        label: 'Manager',
        intro: 'You give the final approval. You work in the review portal after signing in.',
        groups: [
            {
                title: 'Approvals',
                items: [
                    {
                        q: 'What do I need to approve?',
                        a: [[
                            'Toolbox talk & Inspection - visits, toolbox talks and inspections the Supervisor has verified.',
                            'Staff approval - new contractor workers. You and the Supervisor can approve in either order.',
                            'NC / CC replies - cases the contractor has answered. Close them, or return them with a comment.',
                            'Incidents - incidents the Supervisor has reviewed.',
                        ]],
                    },
                    {
                        q: 'Why can I not approve an item yet?',
                        a: ['A toolbox talk or inspection must be verified by the Supervisor first, and an incident must be reviewed by the Supervisor. Items still Pending verification are waiting for the Supervisor. You can still return them.'],
                    },
                    {
                        q: 'How do I send something back?',
                        a: ['Use Return and write what must be fixed. The record shows as Returned so the inspector can correct and resubmit it.'],
                    },
                    {
                        q: 'Can I approve many contractor staff at once?',
                        a: ['Yes. In Staff approval, tick the workers and approve them together. Each worker becomes Active once both the Supervisor and you have approved.'],
                    },
                ],
            },
            {
                title: 'Penalties, incidents and reports',
                items: [
                    {
                        q: 'How do penalties on daily reports work?',
                        a: ['They are worked out automatically. A daily report updates while its records change, and becomes complete once every toolbox talk and inspection in it is approved. Its penalty is then confirmed automatically, with no manual approval.'],
                    },
                    {
                        q: 'Can I reopen a closed incident?',
                        a: ['Yes. Open the incident in Incidents and reopen it if more work is needed.'],
                    },
                    {
                        q: 'Where do I see contractor performance?',
                        a: ['Reports shows daily and monthly SPGPNC scores, ranks and penalties. Subcontractors shows each contractor\'s staff, cases and Safety Passport status.'],
                    },
                ],
            },
        ],
    },
    {
        key: 'supervisor',
        label: 'Supervisor',
        intro: 'You check the inspector\'s work before it goes to the Manager. You work in the review portal.',
        groups: [
            {
                title: 'Reviewing',
                items: [
                    {
                        q: 'What should I check every day?',
                        a: [[
                            'Toolbox talk & Inspection - verify or return new visits, toolbox talks and inspections.',
                            'NC / CC - read the contractor\'s reply and close or return the case.',
                            'Incidents - review and close incidents when the actions are done.',
                            'Staff approval - verify new contractor workers.',
                        ]],
                    },
                    {
                        q: 'What is the difference between Verify and Approve?',
                        a: ['You verify: you check the record is complete and correct. The Manager then approves. A record needs both before its PDF is available.'],
                    },
                    {
                        q: 'When should I return a record?',
                        a: ['When something is missing or wrong, such as photos, location or evaluation. Write a clear comment; the inspector sees it and resubmits.'],
                    },
                    {
                        q: 'Can I verify many contractor workers at once?',
                        a: ['Yes. In Staff approval, tick the workers and verify them together.'],
                    },
                    {
                        q: 'What should I check before verifying a contractor worker?',
                        a: [
                            'Open the worker to see their details, certificates and how the Safety Passport was confirmed: by the worker at registration, or by the leader after a group briefing. Only workers with a confirmed Safety Passport can be verified.',
                        ],
                    },
                ],
            },
            {
                title: 'Reports',
                items: [
                    {
                        q: 'Do I verify monthly reports too?',
                        a: ['Yes. Monthly reports are verified by you first and then approved or returned by the Manager.'],
                    },
                ],
            },
        ],
    },
    {
        key: 'inspector',
        label: 'Inspector',
        intro: 'You record what happens on site. Your screens work on a phone.',
        groups: [
            {
                title: 'On site',
                items: [
                    {
                        q: 'How do I record a site visit?',
                        a: [
                            'Open Toolbox talk & Inspection and start a visit for the project and date. Inside the visit:',
                            [
                                'Record the toolbox talk: who conducted it, topics, attendees and photos.',
                                'Add one inspection for each finding: location, topic, contractor, evaluation, description and photos.',
                            ],
                            'Submit it. It goes to the Supervisor, then the Manager.',
                        ],
                    },
                    {
                        q: 'Which evaluation should I choose?',
                        a: [[
                            'Good - safe work worth recording.',
                            'Poor - unsafe but minor.',
                            'Non-Conformance - breaks a rule; opens an NC case for the contractor to answer.',
                            'Client Complaint - raised by the client; opens a CC case.',
                        ]],
                    },
                    {
                        q: 'My record was Returned. What now?',
                        a: ['Open it, read the reviewer\'s comment, fix what was asked and submit again. You can only edit your own records.'],
                    },
                    {
                        q: 'How do I report an incident?',
                        a: ['Open Incidents and add the date, type, project, location, people involved, injury details and what happened. Attach a file or photo if you have one. The Supervisor reviews and closes it.'],
                    },
                ],
            },
            {
                title: 'Information',
                items: [
                    {
                        q: 'Where can I see who is on site?',
                        a: ['Attendance shows the workers each contractor leader ticked as present, for your assigned projects.'],
                    },
                    {
                        q: 'Can I download PDFs?',
                        a: ['Yes, for your own records: toolbox talks and inspections after approval, NC / CC cases after closing, and incidents at any time.'],
                    },
                ],
            },
        ],
    },
    {
        key: 'contractor',
        label: 'Contractor',
        intro: 'Contractors use links from the company, not a login. The leader link controls everything; the staff link is for workers to register.',
        groups: [
            {
                title: 'Links',
                items: [
                    {
                        q: 'What is the difference between the leader link and the staff link?',
                        a: [[
                            'Leader link - for the leader only. Daily attendance, NC / CC replies, staff, Safety Passport acknowledgement, machinery and reports.',
                            'Staff link - share it with workers. They read the Safety Passport and register themselves.',
                        ], 'Never share the leader link. Anyone who has it can act as the leader.'],
                    },
                    {
                        q: 'Our company shows INACTIVE. How do we fix it?',
                        a: ['The leader opens the Safety Passport tab and acknowledges every rule after briefing the team. The company becomes Active when all are ticked.'],
                    },
                ],
            },
            {
                title: 'Registering workers',
                items: [
                    {
                        q: 'How does a worker register by themselves?',
                        a: [
                            'Open the staff link, tap Register staff, open and read every Safety Passport topic and tick each one, then fill in name, phone and role. A certificate can be added at the same time.',
                        ],
                    },
                    {
                        q: 'How does the leader register many workers at once?',
                        a: [
                            'On the leader link, open Staff and tap Register many:',
                            [
                                'Brief the workers first, then read and tick every Safety Passport topic once for the whole group.',
                                'Add people row by row, or tap Paste list and paste from Excel, Google Sheets or WhatsApp.',
                                'Fix any row marked in red, then tap Register.',
                            ],
                            'Up to 50 people at a time. If one row is wrong, nobody is saved until it is fixed.',
                        ],
                    },
                    {
                        q: 'How should the pasted list look?',
                        a: [
                            'One person per line: Name, Phone, Role, Email. Role and email are optional.',
                            [
                                'Copying the columns straight from Excel or Sheets works best.',
                                'Comma, semicolon, | or just spaces all work: Ahmad 012-345 6789 Welder.',
                                'Numbering (1. 2.) and a title row (Nama, Telefon) are skipped.',
                                'Put the name before the role, and do not put a comma inside a name.',
                                'Do not paste a WhatsApp chat with its time and sender - copy the message text only.',
                                'One Malaysian phone number per person, and nobody twice.',
                            ],
                        ],
                    },
                    {
                        q: 'Why is a new worker still Pending?',
                        a: ['Every new worker must be approved by both the company\'s Supervisor and Manager. They become Active after both have approved.'],
                    },
                    {
                        q: 'A phone number or email is "already registered".',
                        a: ['That person is already in your staff list, or the email is used by someone else. Search the staff list before adding them again.'],
                    },
                ],
            },
            {
                title: 'Daily work (leader)',
                items: [
                    {
                        q: 'How do I record daily attendance?',
                        a: ['Open Daily attendance, choose the project and date, and tick the staff who worked. Hours are calculated for you.'],
                    },
                    {
                        q: 'How do I answer an NC / CC case?',
                        a: [
                            'Open NC / CC cases, read the inspector\'s finding and photos, and write what happened and what you did to fix it. If the reviewer returns it, read their comment and reply again. The case is closed by the reviewer.',
                        ],
                    },
                    {
                        q: 'How do I add machinery?',
                        a: ['Open Machinery and add the machine, its identifier, certificate of fitness with expiry date, and its operator.'],
                    },
                    {
                        q: 'Can I edit or remove a worker?',
                        a: ['Yes, from the leader link only: tap the worker to edit their details, switch them Active or Inactive after approval, or remove them.'],
                    },
                    {
                        q: 'Which PDFs can we download?',
                        a: ['The leader can download the Safety Passport rules from the Safety Passport tab, and generate the staff list for all staff or active staff only from the Staff tab.'],
                    },
                ],
            },
        ],
    },
];
