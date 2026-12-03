import BackLink from '@/Components/shared/BackLink';
import { validFiles } from '@/Helpers/fileCheck';
import { showAlert } from '@/Helpers/alert';
import React, { useState, useEffect } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '@/Pages/Admin/Company/Safety/Layout';
import InspectorLayout from '@/Layouts/InspectorLayout';

// ─── Reusable field components ─────────────────────────────────────────────

const Label = ({ children, required }) => (
  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
    {children} {required && <span className="text-red-500">*</span>}
  </label>
);

const Error = ({ msg }) =>
  msg ? <p className="mt-1 text-xs text-red-500 font-medium">{msg}</p> : null;

const Input = ({ label, required, error, className = '', ...props }) => (
  <div className={className}>
    <Label required={required}>{label}</Label>
    <input
      {...props}
      className={`w-full border rounded-md px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all shadow-sm ${error ? 'border-red-400 bg-red-50' : 'border-slate-200'
        }`}
    />
    <Error msg={error} />
  </div>
);

const Select = ({ label, required, error, children, className = '', ...props }) => (
  <div className={className}>
    <Label required={required}>{label}</Label>
    <select
      {...props}
      className={`w-full border rounded-md px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all bg-white shadow-sm appearance-none ${error ? 'border-red-400 bg-red-50' : 'border-slate-200'
        }`}
      style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: 'right 0.5rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.5em 1.5em', paddingRight: '2.5rem' }}
    >
      {children}
    </select>
    <Error msg={error} />
  </div>
);

const Textarea = ({ label, required, error, className = '', ...props }) => (
  <div className={className}>
    <Label required={required}>{label}</Label>
    <textarea
      {...props}
      rows={3}
      className={`w-full border rounded-md px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all resize-none shadow-sm ${error ? 'border-red-400 bg-red-50' : 'border-slate-200'
        }`}
    />
    <Error msg={error} />
  </div>
);

// ─── Section wrapper ────────────────────────────────────────────────────────

const Section = ({ title, children }) => (
  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
    <div className="flex items-center gap-3 px-6 py-4 bg-slate-50/50 border-b border-slate-200">
      <div className="w-1 h-4 bg-blue-600 rounded-full" />
      <h2 className="text-xs font-bold text-slate-700 uppercase tracking-widest">{title}</h2>
    </div>
    <div className="p-6">{children}</div>
  </div>
);

// ─── Step indicator ─────────────────────────────────────────────────────────

const steps = [
  { label: 'Basic Info' },
  { label: 'Classification' },
  { label: 'Case Details' },
  { label: 'Follow-up' },
  { label: 'Impact' },
];

const MAX_ATTACHMENTS = 5;

// Mandatory fields per step; mirrors the rules in IncidentController@store
const requiredFields = [
  {
    incident_date: 'Please enter the date of the incident.',
    company_id: 'Company is required.',
    project_id: 'Please select the project / site.',
    location: 'Please enter the location.',
    responsible_by: 'Please select the responsible person.',
  },
  { incident_id: 'Please select the incident type.' },
  {
    incident_description: 'Please describe the incident.',
    immediate_cause: 'Please select the immediate cause.',
  },
  { immediate_action: 'Please select the immediate action taken.' },
  {},
];

const missingFields = (step, data) => Object.fromEntries(
  Object.entries(requiredFields[step]).filter(([field]) => !String(data[field] ?? '').trim())
);

// ─── Main Component ─────────────────────────────────────────────────────────

const IncidentCreate = ({
  title = 'Report Incident',
  portal = 'admin',
  selfStaffId = null,
  attachmentMaxKb = 10240,
  attachmentTotalKb = 51200,
  endpoints = { store: '/incident', assignments: '/incident/project-assignments/', staff: '/incident/subcon-staff/', back: '/incident-statistic' },
  userCompanyId,
  projects = [],
  companies = [],
  subconCompanies = [],
  incidentTypes = [],
  injuryTypes = [],
  bodyParts = [],
  staffList = [],
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [filteredSubconCompanies, setFilteredSubconCompanies] = useState([]);
  const [filteredStaffList, setFilteredStaffList] = useState([]);
  const [isLoadingAssignments, setIsLoadingAssignments] = useState(false);
  const [subconStaff, setSubconStaff] = useState([]);
  const [isLoadingStaff, setIsLoadingStaff] = useState(false);
  const asSize = (kb) => (kb >= 1024 ? `${Number((kb / 1024).toFixed(1))} MB` : `${kb} KB`);
  const attachmentLimit = asSize(attachmentMaxKb);
  const totalLimit = asSize(attachmentTotalKb);
  const isInspector = portal === 'inspector';
  const Layout = isInspector ? InspectorLayout : AppLayout;

  const { data, setData, post, processing, errors, setError, clearErrors, reset } = useForm({
    // Basic Information
    incident_date: '',
    company_id: userCompanyId || '', // Auto-set from auth user's company
    project_id: '',
    subcon_company_id: '',
    location: '',
    reported_by: '', // Will be auto-set on backend
    responsible_by: '',

    // Incident Classification
    incident_id: '',
    injury_id: '',
    body_part: '',

    // LTI fields
    lti_worker_count: '',
    lti_days_lost: '',
    lti_man_hours_lost: '',

    // Case Details
    incident_description: '',
    immediate_cause: '',
    underlying_cause: '',
    attachments: [],

    // Follow-up & Actions
    immediate_action: '',
    corrective: '',

    // Impact & Recording
    manhours_lost: '',

    // Subcontractor staff involved
    staff_ids: [],
  });

  // Fetch project assignments when project changes
  useEffect(() => {
    if (data.project_id) {
      setIsLoadingAssignments(true);
      const url = `${endpoints.assignments}${data.project_id}`;
      console.log('[Incident] Fetching:', url);

      fetch(url)
        .then(res => {
          console.log('[Incident] Response status:', res.status, res.statusText);
          console.log('[Incident] Content-Type:', res.headers.get('content-type'));
          return res.text(); // read as text first so we can log raw body
        })
        .then(text => {
          console.log('[Incident] Raw response body:', text);
          const json = JSON.parse(text);
          console.log('[Incident] Parsed JSON:', json);
          console.log('[Incident] subconCompanies:', json.subconCompanies);
          console.log('[Incident] assignedStaff:', json.assignedStaff);
          setFilteredSubconCompanies(json.subconCompanies);
          setFilteredStaffList(json.assignedStaff);
          setData('subcon_company_id', '');
          setData('responsible_by', selfStaffId ? String(selfStaffId) : '');
          setData('review_by', '');
          if (selfStaffId) clearErrors('responsible_by');
          setIsLoadingAssignments(false);
        })
        .catch(err => {
          console.error('[Incident] Fetch error:', err);
          setIsLoadingAssignments(false);
        });
    } else {
      setFilteredSubconCompanies([]);
      setFilteredStaffList([]);
    }
  }, [data.project_id]);

  // Staff of the chosen subcontractor can be ticked as involved in the incident
  useEffect(() => {
    setData('staff_ids', []);
    if (!data.subcon_company_id) {
      setSubconStaff([]);
      return;
    }
    setIsLoadingStaff(true);
    fetch(`${endpoints.staff}${data.subcon_company_id}`, { headers: { Accept: 'application/json' } })
      .then(res => (res.ok ? res.json() : Promise.reject(res)))
      .then(json => setSubconStaff(json.staff || []))
      .catch(() => setSubconStaff([]))
      .finally(() => setIsLoadingStaff(false));
  }, [data.subcon_company_id]);

  const toggleInvolved = (id) =>
    setData('staff_ids', data.staff_ids.includes(id) ? data.staff_ids.filter(x => x !== id) : [...data.staff_ids, id]);


  const isLastStep = currentStep === steps.length - 1;

  const clearAttachmentErrors = () =>
    clearErrors(...Object.keys(errors).filter(key => key.startsWith('attachments')), 'attachments');
  const attachmentError = Object.entries(errors).find(([key]) => key.startsWith('attachments'))?.[1];

  // Adds the picked files to those already chosen, within the count and total size limits
  const addAttachments = (e) => {
    const picked = validFiles(e.target.files, { maxMB: attachmentMaxKb / 1024, pdf: true, title: 'Attachment not accepted' });
    e.target.value = ''; // so a removed file can be picked again
    const files = [...data.attachments];
    let total = files.reduce((sum, file) => sum + file.size, 0);
    const skipped = [];
    picked.forEach((file) => {
      if (files.length >= MAX_ATTACHMENTS || total + file.size > attachmentTotalKb * 1024) {
        skipped.push(file.name);
        return;
      }
      files.push(file);
      total += file.size;
    });
    if (skipped.length) {
      showAlert.warning(`Not added: ${skipped.join(', ')}. You can attach up to ${MAX_ATTACHMENTS} files, ${totalLimit} in total.`, 'Attachment limit reached');
    }
    clearAttachmentErrors();
    setData('attachments', files);
  };

  const removeAttachment = (index) => {
    clearAttachmentErrors();
    setData('attachments', data.attachments.filter((_, i) => i !== index));
  };

  // Updates a field and drops its error message
  const change = (field) => (e) => {
    setData(field, e.target.value);
    clearErrors(field);
  };

  // Shows the messages for a step's missing fields; true when nothing is missing
  const validateStep = (step) => {
    const missing = missingFields(step, data);
    clearErrors(...Object.keys(requiredFields[step]));
    if (Object.keys(missing).length === 0) return true;
    setError(missing);
    return false;
  };

  // Only the Submit button on the last page sends the report
  const handleSubmit = (e) => {
    // detail > 1: second click of a double-click on "Continue" landing on "Submit"
    if (!isLastStep || processing || e.detail > 1) return;

    const invalidStep = steps.findIndex((_, i) => !validateStep(i));
    if (invalidStep !== -1) {
      setCurrentStep(invalidStep);
      return;
    }

    post(endpoints.store, {
      forceFormData: true,
      onSuccess: () => reset(),
      onError: (submissionErrors) => {
        // Go back to the first step that has a rejected field
        const fieldSteps = [
          ['incident_date', 'company_id', 'project_id', 'subcon_company_id', 'location', 'responsible_by'],
          ['incident_id', 'injury_id', 'body_part'],
          ['staff_ids', 'incident_description', 'immediate_cause', 'underlying_cause', 'attachments'],
          ['immediate_action', 'corrective'],
        ];
        const rejected = Object.keys(submissionErrors).map(key => key.split('.')[0]);
        const step = fieldSteps.findIndex(fields => fields.some(field => rejected.includes(field)));
        if (step !== -1) setCurrentStep(step);
      },
    });
  };

  const goNext = () => {
    if (validateStep(currentStep)) setCurrentStep(s => Math.min(s + 1, steps.length - 1));
  };
  const goPrev = () => setCurrentStep(s => Math.max(s - 1, 0));

  // ── Immediate cause options
  const immediateCauses = [
    'Unsafe Act',
    'Unsafe Condition',
    'Equipment Failure',
    'Procedure Violation',
    'Other',
  ];

  // ── Immediate action options
  const immediateActions = [
    'Work stopped / activity suspended',
    'Area isolated / barricaded',
    'First aid given',
    'Injured person sent for medical treatment',
    'Equipment shut down / power isolated',
    'Hazard removed (spill cleaned, material secured, etc.)',
    'PPE provided/enforced',
    'Unsafe equipment tagged/removed',
    'Reported to supervisor/management',
    'Emergency services contacted',
    'Other',
  ];

  // ── Corrective action options
  const correctiveActions = [
    'Conduct safety briefing / re-induction',
    'Provide additional PPE / enforce correct use',
    'Repair / replace defective equipment',
    'Improve guarding / install safety devices',
    'Revise work procedure / method statement',
    'Conduct retraining for workers',
    'Increase supervision / monitoring',
    'Conduct risk assessment / HIRARC review',
    'Improve housekeeping / site organization',
    'Implement engineering controls (ventilation, barriers, etc.)',
    'Review and update safety policy / SOP',
    'Assign accountability and monitor compliance',
    'Other',
  ];

  // ── Underlying cause options
  const underlyingCauses = [
    'Inadequate training / lack of competency',
    'Poor supervision / insufficient monitoring',
    'Ineffective communication of safety procedures',
    'Lack of enforcement of safety rules',
    'Deficient risk assessment or job hazard analysis',
    'Inadequate work planning / rushed work schedule',
    'Insufficient resources (manpower, time, budget)',
    'Defective or poorly maintained equipment',
    'Inadequate PPE provision or enforcement',
    'Poor housekeeping practices / site layout issues',
    'Inadequate procedures or unclear work instructions',
    'Weak safety culture (low awareness, tolerance of risk)',
    'Failure to learn from past incidents / no follow-up on corrective actions',
    'Lack of management commitment to safety',
    'Subcontractor control failure (poor coordination, oversight)',
    'Fatigue / excessive working hours allowed by management',
    'Unsafe design or engineering controls not implemented',
    'Organizational pressure (cost/time over safety)',
    'Inadequate emergency preparedness',
    'Failure of inspection or audit systems',
    'Other',
  ];

  // ── Body part options
  const bodyPartOptions = bodyParts.length > 0 ? bodyParts : [
    'Head', 'Face', 'Neck', 'Eyes', 'Ears', 'Shoulder', 'Arm', 'Elbow',
    'Wrist', 'Hand', 'Fingers', 'Chest', 'Back', 'Abdomen', 'Hip / Pelvis',
    'Leg / Thigh', 'Knee', 'Ankle', 'Foot', 'Toes',
    'Respiratory System', 'Skin', 'Multiple Body Parts', 'Other (Specify)',
  ];

  // ── Summary shown on the last step: one group per earlier step
  const nameOf = (list, id) => list.find(item => String(item.id) === String(id))?.name ?? '';
  const summary = [
    [
      ['Date of Incident', data.incident_date && new Date(data.incident_date).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })],
      ['Company', nameOf(companies, data.company_id)],
      ['Project / Site Name', nameOf(projects, data.project_id)],
      ['Contractor / Subcontractor', nameOf(filteredSubconCompanies, data.subcon_company_id)],
      ['Location', data.location],
      ['Responsible Person', nameOf(filteredStaffList, data.responsible_by)],
    ],
    [
      ['Incident Type', nameOf(incidentTypes, data.incident_id)],
      ['Injury Type', nameOf(injuryTypes, data.injury_id)],
      ['Body Part Affected', data.body_part],
    ],
    [
      ['Subcontractor staff involved', subconStaff.filter(p => data.staff_ids.includes(p.id)).map(p => p.name).join(', '), true],
      ['Incident Description', data.incident_description, true],
      ['Immediate Cause', data.immediate_cause],
      ['Underlying Cause', data.underlying_cause],
      ['Evidence / Photo Upload', data.attachments.map(file => file.name).join('\n'), true],
    ],
    [
      ['Immediate Action Taken', data.immediate_action],
      ['Corrective / Preventive Action', data.corrective],
    ],
  ];

  return (
    <Layout>
      <Head title={title} />

      <div className={isInspector ? 'px-4 pt-5 pb-28 max-w-3xl mx-auto space-y-6' : 'px-12 max-w-7xl mx-auto space-y-8'}>

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{title}</h1>
            <p className="text-sm text-slate-500 mt-1">
              Provide incident details below. Mandatory fields are marked with <span className="text-red-500 font-bold">*</span>
            </p>
          </div>
          <BackLink href={endpoints.back}
            className="inline-flex items-center text-xs font-bold text-slate-500 hover:text-blue-600 transition-colors uppercase tracking-widest bg-slate-100 px-3 py-2 rounded-md"
          >
            Back
          </BackLink>
        </div>

        {/* Step Indicator */}
        <nav className="flex justify-between items-center bg-slate-50 p-2 rounded-xl border border-slate-200">
          {steps.map((s, i) => (
            <React.Fragment key={s.label}>
              <div
                className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-300 ${i === currentStep
                    ? 'bg-white shadow-sm ring-1 ring-slate-200'
                    : 'opacity-60'
                  }`}
              >
                <span className={`flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-bold ${i === currentStep
                    ? 'bg-blue-600 text-white'
                    : i < currentStep ? 'bg-blue-100 text-blue-600' : 'bg-slate-200 text-slate-500'
                  }`}>
                  {i + 1}
                </span>
                <span className={`text-[11px] font-bold uppercase tracking-wider hidden md:inline ${i === currentStep ? 'text-slate-900' : 'text-slate-500'
                  }`}>
                  {s.label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div className="flex-1 h-px bg-slate-200 mx-2 hidden sm:block" />
              )}
            </React.Fragment>
          ))}
        </nav>

        {/* Enter must never send the report, so native submission is always blocked */}
        <form onSubmit={e => e.preventDefault()} noValidate>

          {/* ── STEP 0: Basic Information ───────────────────────────────── */}
          {currentStep === 0 && (
            <Section title="Basic Information">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Input
                  label="Date of Incident"
                  required
                  type="datetime-local"
                  value={data.incident_date}
                  onChange={change('incident_date')}
                  error={errors.incident_date}
                />

                <Select
                  label="Company"
                  required
                  value={data.company_id}
                  onChange={change('company_id')}
                  error={errors.company_id}
                  disabled
                >
                  {companies.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>

                <Select
                  label="Project / Site Name"
                  required
                  value={data.project_id}
                  onChange={change('project_id')}
                  error={errors.project_id}
                >
                  <option value="">Select Project</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </Select>

                <Select
                  label="Contractor / Subcontractor"
                  value={data.subcon_company_id}
                  onChange={change('subcon_company_id')}
                  error={errors.subcon_company_id}
                  disabled={isLoadingAssignments || !data.project_id}
                >
                  <option value="">Select Contractor</option>
                  {filteredSubconCompanies.map(sc => (
                    <option key={sc.id} value={sc.id}>{sc.name}</option>
                  ))}
                </Select>

                <Input
                  label="Location"
                  required
                  type="text"
                  maxLength={255}
                  placeholder="e.g. Kuching, Level 3 Site Office"
                  value={data.location}
                  onChange={change('location')}
                  error={errors.location}
                />

                <Select
                  label="Responsible Person"
                  required
                  value={data.responsible_by}
                  onChange={change('responsible_by')}
                  error={errors.responsible_by}
                  disabled={isLoadingAssignments || !data.project_id || !!selfStaffId}
                >
                  <option value="">Select Person</option>
                  {filteredStaffList.map(s => (
                    <option key={s.id} value={s.id}>{s.name}{s.role_name ? ` — ${s.role_name}` : ''}</option>
                  ))}
                </Select>

                {/* Reported By field - hidden, auto-set on backend */}
                <div className="hidden">
                  <input type="hidden" name="reported_by" value={data.reported_by} />
                </div>
              </div>

              {isLoadingAssignments && (
                <div className="mt-8 flex justify-center">
                  <div className="flex items-center gap-3 px-4 py-2 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold animate-pulse">
                    Retrieving project assignments...
                  </div>
                </div>
              )}
            </Section>
          )}

          {/* ── STEP 1: Incident Classification ────────────────────────── */}
          {currentStep === 1 && (
            <Section title="Incident Classification">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Select
                  label="Incident Type"
                  required
                  value={data.incident_id}
                  onChange={change('incident_id')}
                  error={errors.incident_id}
                >
                  <option value="">Select Incident Type</option>
                  {incidentTypes.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </Select>

                <Select
                  label="Injury Type"
                  value={data.injury_id}
                  onChange={change('injury_id')}
                  error={errors.injury_id}
                >
                  <option value="">Select Injury Type</option>
                  {injuryTypes.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </Select>

                <Select
                  label="Body Part Affected"
                  value={data.body_part}
                  onChange={change('body_part')}
                  error={errors.body_part}
                >
                  <option value="">Select Body Part</option>
                  {bodyPartOptions.map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </Select>
              </div>
            </Section>
          )}

          {/* ── STEP 2: Case Details ────────────────────────────────────── */}
          {currentStep === 2 && (
            <Section title="Case Details">
              <div className="space-y-6">
                {/* Subcontractor staff involved */}
                <div>
                  <Label>Subcontractor staff involved</Label>
                  {!data.subcon_company_id ? (
                    <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-sm text-slate-500">
                      Choose the contractor / subcontractor in Basic Info to list its staff.
                    </p>
                  ) : isLoadingStaff ? (
                    <p className="text-sm text-slate-500">Loading staff…</p>
                  ) : subconStaff.length === 0 ? (
                    <p className="text-sm text-amber-600">This subcontractor has no staff registered.</p>
                  ) : (
                    <div className="max-h-60 overflow-y-auto rounded-md border border-slate-200 divide-y divide-slate-100 bg-white">
                      {subconStaff.map(person => (
                        <label key={person.id} className="flex cursor-pointer items-center gap-3 px-3 py-3 hover:bg-slate-50">
                          <input
                            type="checkbox"
                            checked={data.staff_ids.includes(person.id)}
                            onChange={() => toggleInvolved(person.id)}
                            className="h-5 w-5 rounded border-slate-300 text-blue-600"
                          />
                          <span className="text-sm font-medium text-slate-800">{person.name}</span>
                          {person.role && <span className="text-xs text-slate-400">{person.role}</span>}
                        </label>
                      ))}
                    </div>
                  )}
                  {data.staff_ids.length > 0 && (
                    <p className="mt-1.5 text-xs font-semibold text-blue-700">{data.staff_ids.length} staff selected</p>
                  )}
                  <Error msg={errors.staff_ids} />
                </div>

                <Textarea
                  label="Incident Description"
                  required
                  placeholder="Provide a chronological description of the event..."
                  value={data.incident_description}
                  onChange={change('incident_description')}
                  error={errors.incident_description}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <Select
                    label="Immediate Cause"
                    required
                    value={data.immediate_cause}
                    onChange={change('immediate_cause')}
                    error={errors.immediate_cause}
                  >
                    <option value="">Select Immediate Cause</option>
                    {immediateCauses.map(c => <option key={c} value={c}>{c}</option>)}
                  </Select>

                  <Select
                    label="Underlying Cause"
                    value={data.underlying_cause}
                    onChange={change('underlying_cause')}
                    error={errors.underlying_cause}
                  >
                    <option value="">Select Underlying Cause (Optional)</option>
                    {underlyingCauses.map(c => <option key={c} value={c}>{c}</option>)}
                  </Select>
                </div>

                {/* Attachments */}
                <div>
                  <Label>Evidence / Photo Upload</Label>
                  <label className="group flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:border-blue-400 hover:bg-blue-50/50 transition-all">
                    <div className="text-center">
                      <div className="mx-auto w-10 h-10 mb-3 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                        <svg className="w-5 h-5 text-slate-400 group-hover:text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                        </svg>
                      </div>
                      <p className="text-sm font-semibold text-slate-600">Choose files or take photos</p>
                      <p className="text-[11px] text-slate-400 mt-1 uppercase tracking-tighter font-bold">Photos or PDF (Up to {MAX_ATTACHMENTS} files, {attachmentLimit} each, {totalLimit} in total)</p>
                    </div>
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      accept="image/*,.heic,.heif,application/pdf,.pdf"
                      onChange={addAttachments}
                    />
                  </label>
                  {data.attachments.length > 0 && (
                    <ul className="mt-2 divide-y divide-slate-100 rounded-md border border-slate-200">
                      {data.attachments.map((file, i) => (
                        <li key={`${file.name}-${i}`} className="flex items-center justify-between gap-3 px-3 py-2">
                          <span className="text-sm text-slate-700 break-all">{file.name}</span>
                          <button type="button" className="text-xs font-semibold text-slate-600 underline" onClick={() => removeAttachment(i)}>
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Error msg={attachmentError} />
                </div>
              </div>
            </Section>
          )}

          {/* ── STEP 3: Follow-up & Actions ────────────────────────────── */}
          {currentStep === 3 && (
            <Section title="Follow-up & Actions">
              <div className="space-y-6">
                <Select
                  label="Immediate Action Taken"
                  required
                  value={data.immediate_action}
                  onChange={change('immediate_action')}
                  error={errors.immediate_action}
                >
                  <option value="">Select Immediate Action</option>
                  {immediateActions.map(a => <option key={a} value={a}>{a}</option>)}
                </Select>

                <Select
                  label="Corrective / Preventive Action"
                  value={data.corrective}
                  onChange={change('corrective')}
                  error={errors.corrective}
                >
                  <option value="">Select Corrective Action</option>
                  {correctiveActions.map(a => <option key={a} value={a}>{a}</option>)}
                </Select>
              </div>
            </Section>
          )}

          {/* ── STEP 4: Impact & Recording ─────────────────────────────── */}
          {currentStep === 4 && (
            <Section title="Impact & Recording">
              {/* <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Manhours Lost"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={data.manhours_lost}
                  onChange={e => setData('manhours_lost', e.target.value)}
                  error={errors.manhours_lost}
                />
              </div> */}

              {/* Summary review before submit */}
              <div className="space-y-6">
                <p className="text-sm text-slate-500">Check every detail below, then press Submit Report.</p>
                {summary.map((group, step) => (
                  <div key={steps[step].label} className="rounded-lg border border-slate-200 overflow-hidden">
                    <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                      <h3 className="text-xs font-bold text-slate-600 uppercase tracking-widest">{steps[step].label}</h3>
                      <button type="button" onClick={() => setCurrentStep(step)} className="text-xs font-bold text-blue-600 underline">
                        Edit
                      </button>
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                      {group.map(([label, value, wide]) => (
                        <div key={label} className={wide ? 'sm:col-span-2' : ''}>
                          <dt className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">{label}</dt>
                          <dd className={`text-sm whitespace-pre-wrap break-words ${value ? 'font-medium text-slate-800' : 'text-slate-400'}`}>
                            {value || 'Not specified'}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {Object.keys(errors).length > 0 && (
            <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <p className="font-bold">Please check the following before continuing:</p>
              <ul className="mt-1 list-disc pl-5">
                {Object.entries(errors).map(([field, msg]) => <li key={field}>{msg}</li>)}
              </ul>
            </div>
          )}

          {/* ── Navigation Buttons ──────────────────────────────────────── */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-slate-200 mt-8">
            <button
              type="button"
              onClick={goPrev}
              disabled={currentStep === 0}
              className="w-full sm:w-auto px-6 py-2.5 border border-slate-300 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:hover:bg-transparent transition-all uppercase tracking-wider"
            >
              Previous
            </button>

            <div className="hidden sm:flex items-center gap-2">
              {steps.map((_, i) => (
                <div key={i} className={`w-1.5 h-1.5 rounded-full transition-colors ${i === currentStep ? 'bg-blue-600' : 'bg-slate-200'}`} />
              ))}
            </div>

            {!isLastStep ? (
              // distinct keys stop React reusing one DOM button for both actions
              <button
                key="continue"
                type="button"
                onClick={goNext}
                className="w-full sm:w-auto px-8 py-2.5 bg-ink-900 text-brand-400 rounded-lg text-sm font-bold hover:bg-ink-800 transition-all shadow-md uppercase tracking-wider"
              >
                Continue
              </button>
            ) : (
              <button
                key="submit"
                type="button"
                onClick={handleSubmit}
                disabled={processing}
                className="w-full sm:w-auto px-8 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-60 flex items-center justify-center gap-3 uppercase tracking-wider"
              >
                {processing ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Processing
                  </>
                ) : 'Submit Report'}
              </button>
            )}
          </div>
        </form>
      </div>
    </Layout>
  );
};

export default IncidentCreate;
