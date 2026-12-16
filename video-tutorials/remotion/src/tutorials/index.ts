// Every tutorial video: its recorded steps plus the words around them.
// To add one: record it with capture/tutorials/<slug>.mjs --submit, then add an entry here.
import type { Step } from "../theme";
import inspectorCreateInspection from "./inspector-create-inspection.json";
import inspectorReportIncident from "./inspector-report-incident.json";
import inspectorToolboxTalk from "./inspector-toolbox-talk.json";
import contractorPortalTour from "./contractor-portal-tour.json";
import contractorSafetyPassport from "./contractor-safety-passport.json";
import contractorRegisterStaff from "./contractor-register-staff.json";
import contractorEditRemoveStaff from "./contractor-edit-remove-staff.json";
import contractorStaffCertificate from "./contractor-staff-certificate.json";
import contractorAttendance from "./contractor-attendance.json";
import contractorReplyNc from "./contractor-reply-nc.json";
import contractorReplyCc from "./contractor-reply-cc.json";
import contractorAddMachinery from "./contractor-add-machinery.json";
import contractorReports from "./contractor-reports.json";
import staffSelfRegister from "./staff-self-register.json";
import contractorRegisterMany from "./contractor-register-many.json";
import managerPortalTour from "./manager-portal-tour.json";
import managerApproveVisit from "./manager-approve-visit.json";
import managerReturnVisit from "./manager-return-visit.json";
import managerApproveWorker from "./manager-approve-worker.json";
import managerApproveMany from "./manager-approve-many.json";
import managerCloseCase from "./manager-close-case.json";
import managerCloseIncident from "./manager-close-incident.json";
import managerReports from "./manager-reports.json";
import supervisorPortalTour from "./supervisor-portal-tour.json";
import supervisorVerifyVisit from "./supervisor-verify-visit.json";
import supervisorReturnVisit from "./supervisor-return-visit.json";
import supervisorVerifyWorker from "./supervisor-verify-worker.json";
import supervisorVerifyMany from "./supervisor-verify-many.json";
import supervisorCloseCase from "./supervisor-close-case.json";
import supervisorReviewIncident from "./supervisor-review-incident.json";
import supervisorReports from "./supervisor-reports.json";
import generalWhatIs from "./general-what-is.json";
import generalRegister from "./general-register.json";
import generalPlans from "./general-plans.json";
import generalCheckProvider from "./general-check-provider.json";
import generalPayWhatsapp from "./general-pay-whatsapp.json";
import generalSignIn from "./general-sign-in.json";
import generalForgotPassword from "./general-forgot-password.json";
import generalMyProfile from "./general-my-profile.json";
import adminPortalTour from "./admin-portal-tour.json";
import adminContractors from "./admin-contractors.json";
import adminProjectTeam from "./admin-project-team.json";
import adminToolboxInspection from "./admin-toolbox-inspection.json";
import adminNcCc from "./admin-nc-cc.json";
import adminIncidents from "./admin-incidents.json";
import adminManhours from "./admin-manhours.json";
import adminDailyMonthly from "./admin-daily-monthly.json";
import adminPdfReports from "./admin-pdf-reports.json";
import adminMembership from "./admin-membership.json";
import adminCompanyDetails from "./admin-company-details.json";
import adminEmployees from "./admin-employees.json";
import adminCreateProject from "./admin-create-project.json";
import adminSafetyPassport from "./admin-safety-passport.json";
import adminPenalty from "./admin-penalty.json";

export type Tutorial = {
  id: string; // composition id, also the output file name
  slug: string; // frames folder under public/frames
  role: string;
  web?: boolean; // recorded on a computer: a landscape 1920x1080 video
  title: string;
  summary: string;
  steps: Step[];
  tips: [string, string][];
};

export const TUTORIALS: Tutorial[] = [
  {
    id: "inspector-create-inspection",
    slug: "inspector-create-inspection",
    role: "Inspector",
    title: "Create an inspection",
    summary: "From Home to submitted",
    steps: inspectorCreateInspection.steps as Step[],
    tips: [
      ["More findings?", 'Tap "Add another" before you submit.'],
      ["Returned?", "Read the comment, fix it and submit again."],
      ["Next", "Your Supervisor verifies, then the Manager approves."],
    ],
  },
  {
    id: "inspector-report-incident",
    slug: "inspector-report-incident",
    role: "Inspector",
    title: "Report an incident",
    summary: "Five short parts, then submit",
    steps: inspectorReportIncident.steps as Step[],
    tips: [
      ["Someone hurt?", "Fill in Injury Type and Body Part Affected."],
      ["Have photos?", "Add them in Case Details as evidence."],
      ["Made a mistake?", "On the last page, tap Edit on any part."],
    ],
  },
  {
    id: "inspector-toolbox-talk",
    slug: "inspector-toolbox-talk",
    role: "Inspector",
    title: "Record a toolbox talk",
    summary: "Attendees, topics, photo, save",
    steps: inspectorToolboxTalk.steps as Step[],
    tips: [
      ["Also inspected?", "Tap Continue to inspection instead of Toolbox talk only."],
      ["Attendance sheet", "Snap the signed sheet under Attendance sheet."],
      ["Next", "Your Supervisor verifies, then the Manager approves."],
    ],
  },
  {
    id: "contractor-portal-tour",
    slug: "contractor-portal-tour",
    role: "Contractor",
    title: "Your company page",
    summary: "Open the leader link, find your way",
    steps: contractorPortalTour.steps as Step[],
    tips: [
      ["Keep the link private", "Anyone with it can manage your company."],
      ["Lost the link?", "Ask your client's admin to send it again."],
      ["Next", "Each part has its own short video."],
    ],
  },
  {
    id: "contractor-safety-passport",
    slug: "contractor-safety-passport",
    role: "Contractor",
    title: "Safety Passport",
    summary: "Brief your team, tick every rule",
    steps: contractorSafetyPassport.steps as Step[],
    tips: [
      ["Brief first", "Explain each rule to your team before you tick it."],
      ["Inactive?", "One unticked rule keeps the whole company inactive."],
      ["Need the PDF?", "Download it from the Passport page."],
    ],
  },
  {
    id: "contractor-register-staff",
    slug: "contractor-register-staff",
    role: "Contractor",
    title: "Register one worker",
    summary: "Safety Passport, then details",
    steps: contractorRegisterStaff.steps as Step[],
    tips: [
      ["Many workers?", "Use Many to register a group at once."],
      ["Worker has a phone?", "Send them the staff link to register themselves."],
      ["Next", "Supervisor and Manager approve each new worker."],
    ],
  },
  {
    id: "contractor-edit-remove-staff",
    slug: "contractor-edit-remove-staff",
    role: "Contractor",
    title: "Edit or remove a worker",
    summary: "Fix details, remove who left",
    steps: contractorEditRemoveStaff.steps as Step[],
    tips: [
      ["Wrong phone?", "Edit it here. It must be a Malaysian mobile number."],
      ["Left the company?", "Remove them so they drop off attendance."],
      ["Can't undo", "A removed worker must be registered again."],
    ],
  },
  {
    id: "contractor-staff-certificate",
    slug: "contractor-staff-certificate",
    role: "Contractor",
    title: "Add a worker's certificate",
    summary: "Name, expiry date, file",
    steps: contractorStaffCertificate.steps as Step[],
    tips: [
      ["Expiring soon?", "A warning shows 60 days before the expiry date."],
      ["Renewed?", "Upload the new one and delete the old one."],
      ["Your client sees it", "Keep certificates up to date."],
    ],
  },
  {
    id: "contractor-attendance",
    slug: "contractor-attendance",
    role: "Contractor",
    title: "Submit daily attendance",
    summary: "Tick who worked, submit",
    steps: contractorAttendance.steps as Step[],
    tips: [
      ["Every work day", "Submit before you leave site."],
      ["Made a mistake?", "Tap Edit under Saved attendance."],
      ["Manhours", "Each ticked worker counts as 8 hours."],
    ],
  },
  {
    id: "contractor-reply-nc",
    slug: "contractor-reply-nc",
    role: "Contractor",
    title: "Reply to an NC case",
    summary: "Action taken + photo",
    steps: contractorReplyNc.steps as Step[],
    tips: [
      ["Be specific", "Say what you fixed and how you stop it happening again."],
      ["Returned?", "Read the comment, fix it and resubmit."],
      ["Next", "The inspector verifies, then the Manager closes it."],
    ],
  },
  {
    id: "contractor-reply-cc",
    slug: "contractor-reply-cc",
    role: "Contractor",
    title: "Reply to a CC case",
    summary: "Client complaint: action + photo",
    steps: contractorReplyCc.steps as Step[],
    tips: [
      ["Reply soon", "Your client is waiting for your answer."],
      ["Returned?", "Read the comment, fix it and resubmit."],
      ["Next", "The inspector verifies, then the Manager closes it."],
    ],
  },
  {
    id: "contractor-add-machinery",
    slug: "contractor-add-machinery",
    role: "Contractor",
    title: "Add machinery",
    summary: "Name, CF, expiry, operator",
    steps: contractorAddMachinery.steps as Step[],
    tips: [
      ["CF renewed?", "Tap the pencil to upload the new CF."],
      ["Not approval", "Adding a machine does not mean it is approved."],
      ["Operator", "Pick the worker who drives it."],
    ],
  },
  {
    id: "contractor-reports",
    slug: "contractor-reports",
    role: "Contractor",
    title: "Download reports",
    summary: "Staff list and Safety Passport PDF",
    steps: contractorReports.steps as Step[],
    tips: [
      ["Active only", "Choose Active staff only for site access lists."],
      ["Share it", "Save the PDF and send it to your client."],
      ["Up to date", "Reports always show today's data."],
    ],
  },
  {
    id: "staff-self-register",
    slug: "staff-self-register",
    role: "Worker",
    title: "Register yourself",
    summary: "Read the rules, add your details",
    steps: staffSelfRegister.steps as Step[],
    tips: [
      ["No link?", "Ask your company leader for the staff link."],
      ["Pending?", "Wait for the Supervisor and Manager to approve you."],
      ["Wrong details?", "Ask your leader to fix them."],
    ],
  },
  {
    id: "contractor-register-many",
    slug: "contractor-register-many",
    role: "Contractor",
    title: "Register many workers",
    summary: "Brief the group, paste the list",
    steps: contractorRegisterMany.steps as Step[],
    tips: [
      ["Brief first", "Explain every topic to the whole group before you tick it."],
      ["Fix red rows", "Check each row after Add to list. Red means something is missing."],
      ["Up to 50", "Register up to 50 workers in one go."],
    ],
  },
  {
    id: "manager-portal-tour",
    slug: "manager-portal-tour",
    role: "Manager",
    title: "Your review portal",
    summary: "Home, tabs and the More menu",
    steps: managerPortalTour.steps as Step[],
    tips: [
      ["Start on Home", "Needs your approval lists everything waiting for you."],
      ["Red numbers", "The badges on the tabs count what is waiting."],
      ["Next", "Each task has its own short video."],
    ],
  },
  {
    id: "manager-approve-visit",
    slug: "manager-approve-visit",
    role: "Manager",
    title: "Approve a toolbox talk & inspection",
    summary: "Verified by the Supervisor, then you",
    steps: managerApproveVisit.steps as Step[],
    tips: [
      ["Verified first", "You can approve only after the Supervisor has verified it."],
      ["Check every part", "One approval covers the toolbox talk and all its inspections."],
      ["Something wrong?", "Write a reason and tap Return to inspector."],
    ],
  },
  {
    id: "manager-return-visit",
    slug: "manager-return-visit",
    role: "Manager",
    title: "Return a record to the inspector",
    summary: "Say what must be fixed",
    steps: managerReturnVisit.steps as Step[],
    tips: [
      ["Be clear", "Write exactly what to fix so it comes back right."],
      ["Any time before approval", "You can return a record that is pending or verified."],
      ["Next", "The inspector fixes it and submits it again."],
    ],
  },
  {
    id: "manager-approve-worker",
    slug: "manager-approve-worker",
    role: "Manager",
    title: "Approve a contractor worker",
    summary: "Check the details, then approve",
    steps: managerApproveWorker.steps as Step[],
    tips: [
      ["Both approve", "The worker becomes Active after you and the Supervisor approve."],
      ["Any order", "You can approve before or after the Supervisor."],
      ["Safety Passport", "Check the worker agreed to every topic."],
    ],
  },
  {
    id: "manager-approve-many",
    slug: "manager-approve-many",
    role: "Manager",
    title: "Approve many workers at once",
    summary: "Tick, Approve selected, OK",
    steps: managerApproveMany.steps as Step[],
    tips: [
      ["Select all", "Tick everyone on the list with one tap."],
      ["Check first", "Open a name to see the details before you approve."],
      ["Next", "Each becomes Active once the Supervisor approves too."],
    ],
  },
  {
    id: "manager-close-case",
    slug: "manager-close-case",
    role: "Manager",
    title: "Close an NC / CC case",
    summary: "Check the reply and the photo",
    steps: managerCloseCase.steps as Step[],
    tips: [
      ["Not fixed?", "Write why and tap Return to subcon."],
      ["Comment", "Optional when you close, needed when you return."],
      ["Closed", "The contractor sees the case as Closed."],
    ],
  },
  {
    id: "manager-close-incident",
    slug: "manager-close-incident",
    role: "Manager",
    title: "Approve and close an incident",
    summary: "Reviewed by the Supervisor first",
    steps: managerCloseIncident.steps as Step[],
    tips: [
      ["Reviewed first", "The Supervisor reviews an incident before you can close it."],
      ["Your reply", "The inspector who reported it can read your reply."],
      ["Reopen", "Open a closed incident and tap Reopen if more work is needed."],
    ],
  },
  {
    id: "manager-reports",
    slug: "manager-reports",
    role: "Manager",
    title: "Contractor performance",
    summary: "Reports and Subcontractors",
    steps: managerReports.steps as Step[],
    tips: [
      ["Automatic", "Scores and penalties are worked out from the approved records."],
      ["Not complete?", "A report completes once its records are approved."],
      ["One contractor", "Subcontractors shows a company's full record."],
    ],
  },
  {
    id: "supervisor-portal-tour",
    slug: "supervisor-portal-tour",
    role: "Supervisor",
    title: "Your review portal",
    summary: "Home, tabs and the More menu",
    steps: supervisorPortalTour.steps as Step[],
    tips: [
      ["Start on Home", "Needs your verification lists everything waiting for you."],
      ["Red numbers", "The badges on the tabs count what is waiting."],
      ["Next", "Each task has its own short video."],
    ],
  },
  {
    id: "supervisor-verify-visit",
    slug: "supervisor-verify-visit",
    role: "Supervisor",
    title: "Verify a toolbox talk & inspection",
    summary: "You check first, then the Manager",
    steps: supervisorVerifyVisit.steps as Step[],
    tips: [
      ["You are first", "The Manager can approve only after you verify."],
      ["Check every part", "One tap covers the toolbox talk and all its inspections."],
      ["Something wrong?", "Write a reason and tap Return to inspector."],
    ],
  },
  {
    id: "supervisor-return-visit",
    slug: "supervisor-return-visit",
    role: "Supervisor",
    title: "Return a record to the inspector",
    summary: "Say what must be fixed",
    steps: supervisorReturnVisit.steps as Step[],
    tips: [
      ["Be clear", "Say exactly what to fix, e.g. retake the PPE photo."],
      ["Reason needed", "Return stays off until you write a reason."],
      ["After the fix", "The record comes back to you to verify."],
    ],
  },
  {
    id: "supervisor-verify-worker",
    slug: "supervisor-verify-worker",
    role: "Supervisor",
    title: "Verify a contractor worker",
    summary: "Check the details, then verify",
    steps: supervisorVerifyWorker.steps as Step[],
    tips: [
      ["Safety Passport", "Every topic must be agreed before you verify."],
      ["Two approvals", "The worker is Active once you and the Manager approve."],
      ["Wrong details?", "Ask the company leader to fix them first."],
    ],
  },
  {
    id: "supervisor-verify-many",
    slug: "supervisor-verify-many",
    role: "Supervisor",
    title: "Verify many workers at once",
    summary: "Tick, then Verify selected",
    steps: supervisorVerifyMany.steps as Step[],
    tips: [
      ["Select all", "Select all ticks every worker in the list."],
      ["Filter first", "Pick one subcontractor to shorten the list."],
      ["Check first", "Open a name to see the details before you tick it."],
    ],
  },
  {
    id: "supervisor-close-case",
    slug: "supervisor-close-case",
    role: "Supervisor",
    title: "Close an NC / CC case",
    summary: "Check the reply, then close it",
    steps: supervisorCloseCase.steps as Step[],
    tips: [
      ["Look at the photo", "The photo should show the fix on site."],
      ["Not fixed?", "Write a comment and tap Return to subcon."],
      ["Awaiting reply", "Cases the contractor has not answered yet."],
    ],
  },
  {
    id: "supervisor-review-incident",
    slug: "supervisor-review-incident",
    role: "Supervisor",
    title: "Review an incident",
    summary: "Your reply goes to the Manager",
    steps: supervisorReviewIncident.steps as Step[],
    tips: [
      ["Check the facts", "Read the details and photos before you reply."],
      ["Reply needed", "Write at least 3 characters to verify."],
      ["Next step", "The Manager approves and closes it."],
    ],
  },
  {
    id: "supervisor-reports",
    slug: "supervisor-reports",
    role: "Supervisor",
    title: "Contractor performance",
    summary: "Reports and each subcontractor",
    steps: supervisorReports.steps as Step[],
    tips: [
      ["Daily reports", "Made from approved toolbox talks and inspections."],
      ["Monthly", "Monthly reports add up the whole month."],
      ["One contractor", "Subcontractors shows a company's full record."],
    ],
  },
  // General: for everyone. "general-status-words" is drawn, not recorded (src/StatusWords.tsx).
  {
    id: "general-what-is",
    slug: "general-what-is",
    role: "General",
    web: true,
    title: "What is Safety Buddy?",
    summary: "A quick look around the home page",
    steps: generalWhatIs.steps as Step[],
    tips: [
      ["Phone or computer", "Safety Buddy works on both."],
      ["Contractors", "They use a link, not a login."],
      ["Help", "The FAQ has answers and videos by role."],
    ],
  },
  {
    id: "general-register",
    slug: "general-register",
    role: "General",
    web: true,
    title: "Register your company",
    summary: "Create your Company Admin account",
    steps: generalRegister.steps as Step[],
    tips: [
      ["Check your inbox", "Verify your e-mail before you sign in."],
      ["Free trial", "3 days, once per company and phone number."],
      ["Next", "Add your team, contractors and projects."],
    ],
  },
  {
    id: "general-plans",
    slug: "general-plans",
    role: "General",
    web: true,
    title: "Plans and free trial",
    summary: "The packages and how to try first",
    steps: generalPlans.steps as Step[],
    tips: [
      ["Free trial", "3 days, once. Buying a package ends it."],
      ["Who buys", "Only the Company Admin can choose a package."],
      ["Questions?", "Call the number on the home page."],
    ],
  },
  {
    id: "general-check-provider",
    slug: "general-check-provider",
    role: "General",
    web: true,
    title: "Is this Training Provider real?",
    summary: "Check the list before you pay",
    steps: generalCheckProvider.steps as Step[],
    tips: [
      ["Listed and Verified", "Only verified providers are on the Training Provider page."],
      ["Same contact", "The phone, WhatsApp or e-mail must match View Profile."],
      ["Safety Buddy", "016-886 5619 · hello@sbcmeri.com. We never ask for passwords."],
    ],
  },
  {
    id: "general-pay-whatsapp",
    slug: "general-pay-whatsapp",
    role: "General",
    web: true,
    title: "Register, buy and pay by WhatsApp",
    summary: "From your first sign-up to payment",
    steps: generalPayWhatsapp.steps as Step[],
    tips: [
      ["Order number", "Use it as the payment reference."],
      ["Right number", "The WhatsApp link only opens 016-886 5619."],
      ["Package starts", "As soon as we confirm your payment."],
    ],
  },
  {
    id: "general-sign-in",
    slug: "general-sign-in",
    role: "General",
    title: "Sign in",
    summary: "E-mail and password",
    steps: generalSignIn.steps as Step[],
    tips: [
      ["First time", "Your password is your phone number."],
      ["Any spelling", "0123456789, 012-345 6789 or +60 12-345 6789."],
      ["5 wrong tries", "Sign-in pauses. Wait a minute, then try again."],
    ],
  },
  {
    id: "general-forgot-password",
    slug: "general-forgot-password",
    role: "General",
    title: "Forgot your password",
    summary: "Get a temporary password",
    steps: generalForgotPassword.steps as Step[],
    tips: [
      ["30 minutes", "The temporary password works for 30 minutes."],
      ["Old password", "It keeps working until you use one of them."],
      ["No e-mail?", "Check spam. One e-mail every few minutes."],
    ],
  },
  {
    id: "general-my-profile",
    slug: "general-my-profile",
    role: "General",
    title: "Change your password and details",
    summary: "My profile",
    steps: generalMyProfile.steps as Step[],
    tips: [
      ["Current password", "You need it to set a new one."],
      ["E-mail", "It is your login and cannot be changed."],
      ["Shared phone?", "Turn off Stay signed in."],
    ],
  },
  {
    id: "admin-portal-tour",
    slug: "admin-portal-tour",
    role: "Company Admin",
    web: true,
    title: "Your admin dashboard",
    summary: "The dashboard and the menu",
    steps: adminPortalTour.steps as Step[],
    tips: [
      ["Phone or computer", "The same menu works on both."],
      ["Set up first", "Safety Passport, Employee, Contractor, then Project."],
      ["Next", "Each task has its own short video."],
    ],
  },
  {
    id: "admin-company-details",
    slug: "admin-company-details",
    role: "Company Admin",
    web: true,
    title: "Company details",
    summary: "Logo, name and contact details",
    steps: adminCompanyDetails.steps as Step[],
    tips: [
      ["On every report", "Reports and PDFs show these details."],
      ["Company name", "It can be changed only a few times."],
      ["Logo", "Use a square picture for the best look."],
    ],
  },
  {
    id: "admin-employees",
    slug: "admin-employees",
    role: "Company Admin",
    web: true,
    title: "Manage employees",
    summary: "Seats, adding and editing staff",
    steps: adminEmployees.steps as Step[],
    tips: [
      ["First password", "A new employee signs in with their phone number."],
      ["Seats", "Each role has its own number of seats."],
      ["Left the company?", "Tap the red bin to deactivate them."],
    ],
  },
  {
    id: "admin-create-project",
    slug: "admin-create-project",
    role: "Company Admin",
    web: true,
    title: "Create a project",
    summary: "Dates, inspector and contractor",
    steps: adminCreateProject.steps as Step[],
    tips: [
      ["Assign later", "Tap Manage on a project to add more people."],
      ["Finished?", "Set it inactive. Its records are kept."],
      ["Status", "Use In Progress once work starts."],
    ],
  },
  {
    id: "admin-safety-passport",
    slug: "admin-safety-passport",
    role: "Company Admin",
    web: true,
    title: "Safety Passport rules",
    summary: "The rules every worker agrees to",
    steps: adminSafetyPassport.steps as Step[],
    tips: [
      ["Topic 1", "The briefing topic is locked."],
      ["Hide a topic", "Untick Show this topic to contractors."],
      ["Preview", "Contractor preview shows what they read."],
    ],
  },
  {
    id: "admin-penalty",
    slug: "admin-penalty",
    role: "Company Admin",
    web: true,
    title: "Compliance & Penalty",
    summary: "Targets, penalties and ranks",
    steps: adminPenalty.steps as Step[],
    tips: [
      ["Old reports", "Existing reports keep their old settings."],
      ["No penalties?", "Turn Penalties off."],
      ["Ranks", "Gold and Silver need the scores you set."],
    ],
  },
  {
    id: "admin-contractors",
    slug: "admin-contractors",
    role: "Company Admin",
    web: true,
    title: "Contractors",
    summary: "The list, a contractor's details and the links",
    steps: adminContractors.steps as Step[],
    tips: [
      ["Active", "The leader agreed to every Safety Passport rule."],
      ["Slots full?", "Add Contractor Slot buys more."],
      ["Two links", "Staff link for workers, leader link for the boss."],
    ],
  },
  {
    id: "admin-project-team",
    slug: "admin-project-team",
    role: "Company Admin",
    web: true,
    title: "Manage a project's team",
    summary: "Inspector, contractor, edit and finish",
    steps: adminProjectTeam.steps as Step[],
    tips: [
      ["+ Assign", "Add another inspector or contractor."],
      ["Finished?", "Set inactive: the records stay."],
      ["Empty project", "Only a project without records can be deleted."],
    ],
  },
  {
    id: "admin-toolbox-inspection",
    slug: "admin-toolbox-inspection",
    role: "Company Admin",
    web: true,
    title: "Toolbox & Inspection",
    summary: "Every site visit and its checks",
    steps: adminToolboxInspection.steps as Step[],
    tips: [
      ["Statuses", "Pending verification, Verified, Approved, Returned."],
      ["Checks", "Supervisor first, then Manager."],
      ["PDF", "Once the Manager approves it."],
    ],
  },
  {
    id: "admin-nc-cc",
    slug: "admin-nc-cc",
    role: "Company Admin",
    web: true,
    title: "NC & CC cases",
    summary: "Non-Conformance and Client Complaint",
    steps: adminNcCc.steps as Step[],
    tips: [
      ["Awaiting reply", "The contractor has not answered yet."],
      ["Closed", "The Manager accepted the reply."],
      ["Reopen", "Not fixed? Reopen with a comment."],
    ],
  },
  {
    id: "admin-incidents",
    slug: "admin-incidents",
    role: "Company Admin",
    web: true,
    title: "Incident Statistic",
    summary: "Incidents, charts and their review",
    steps: adminIncidents.steps as Step[],
    tips: [
      ["Filter", "By project, year and month."],
      ["Review", "Supervisor, then Manager."],
      ["PDF", "Once the Manager approves it."],
    ],
  },
  {
    id: "admin-manhours",
    slug: "admin-manhours",
    role: "Company Admin",
    web: true,
    title: "Company Manhours",
    summary: "Workers and hours, day by day",
    steps: adminManhours.steps as Step[],
    tips: [
      ["Daily", "Add one record per day, project and contractor."],
      ["LTIFR", "Manhours feed the monthly report."],
      ["PDF", "Follows your dates and filters."],
    ],
  },
  {
    id: "admin-daily-monthly",
    slug: "admin-daily-monthly",
    role: "Company Admin",
    web: true,
    title: "Daily & Monthly Reports",
    summary: "SPGPNC score, BSPR rank and penalty",
    steps: adminDailyMonthly.steps as Step[],
    tips: [
      ["Automatic", "Made from approved toolbox talks and inspections."],
      ["Complete", "Every record of the day (or month) is approved."],
      ["Learn more", "How the score and penalties work."],
    ],
  },
  {
    id: "admin-pdf-reports",
    slug: "admin-pdf-reports",
    role: "Company Admin",
    web: true,
    title: "Generate a PDF report",
    summary: "Which reports have a PDF, and when",
    steps: adminPdfReports.steps as Step[],
    tips: [
      ["Approved first", "Most PDFs appear once the work is approved or closed."],
      ["Any time", "Manhours and contractor reports."],
      ["Signatures", "Show who verified and approved it."],
    ],
  },
  {
    id: "admin-membership",
    slug: "admin-membership",
    role: "Company Admin",
    web: true,
    title: "Membership & slots",
    summary: "Your package, extra slots and payments",
    steps: adminMembership.steps as Step[],
    tips: [
      ["Time left", "Shown on Membership."],
      ["More people", "Buy extra Inspector or Contractor slots."],
      ["Receipts", "In Payment history."],
    ],
  },
];
