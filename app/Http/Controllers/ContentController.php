<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;

use App\Support\UploadedAssets;
use App\Models\ComplianceMetrics;
use App\Models\Company;
use App\Models\CompanyStaff;
use App\Models\SubconCompany;
use App\Models\SubconStaff;
use Inertia\Inertia;
use App\Models\Role;
use App\Models\Project;
use App\Models\ProjectAssign;
use App\Models\User;
use App\Models\ToolboxTopic;
use App\Models\ToolboxTalks;
use App\Models\Inspection;
use App\Models\NoConformance;
use App\Models\ClientComplaint;
use App\Models\Incident;
use App\Models\Manhour;
use App\Services\CompanySeatLimits;


use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use illuminate\Http\Request;

class ContentController extends Controller
{
    public function compMetrics()
    {
        $companyId = Auth::user()->company_id;
        $metrics = ComplianceMetrics::where('company_id', $companyId)
            ->orderBy('id')
            ->get(['id', 'title', 'description', 'percent', 'value']);

        return Inertia::render('Admin/Company/Safety/Compliance_Metrics', [
            'title' => 'Compliance & Penalty Settings',
            'metrics' => $metrics,
            'performance' => \App\Models\PerformanceSetting::forCompany($companyId)->snapshot(),
        ]);
    }

    public function manageEmployee()
    {
        $companyId = Auth::user()->company_id;

        // Load staff with role relationship
        $staff = CompanyStaff::with('role')  // Add this to load role relationship
            ->where('company_id', $companyId)
            ->where('role_id', '!=', UserRole::CompanyAdmin->value) // the company admin's own record is not an employee
            ->get();

        // The three working tiers: 1st Manager (3), 2nd Supervisor (4), 3rd Inspector (7).
        // "Project Manager" (8) is no longer offered - it is not one of the tiers.
        $roles = Role::whereIn('id', UserRole::staffIds())
            ->orderByRaw('FIELD(id, 3, 4, 7)')
            ->select('id', 'display_name')->get();

        return Inertia::render('Admin/Company/Safety/Employee', [
            'title' => 'Manage Employee',
            'staff' => $staff,
            'roles' => $roles,
            'seatLimits' => CompanySeatLimits::snapshot((int) $companyId),
        ]);
    }

    public function manageProject()
    {
        $user = Auth::user();

        $projects = Project::where('company_id', $user->company_id)

            ->get();

        return Inertia::render('Admin/Company/Safety/Project', [
            'title'    => 'Project Executor',
            'projects' => $projects,
            'projectTypes' => \App\Models\ProjectType::active()->get(['id', 'name']),
            // active people only: inspectors are company staff with role 7
            'inspectors' => CompanyStaff::where('company_id', $user->company_id)->where('role_id', UserRole::Inspector->value)
                ->active()->orderBy('name')->get(['id', 'name']),
            'contractors' => SubconCompany::where('company_id', $user->company_id)->where('status', 'active')
                ->orderBy('name')->get(['id', 'name']),
        ]);
    }


    public function executor()
    {
        $user = Auth::user();

        // Example: only get projects belonging to the logged-in user's company
        $companies = SubconCompany::where('company_id', $user->company_id)->get()
            ->each(fn ($c) => $c->setAttribute('leader_key', $c->leaderKey()));

        return Inertia::render('Admin/Company/Safety/Executor_Project', [
            'title' => 'Contractor',
            'companies' => $companies, // 👈 send to React
            'executorSeats' => CompanySeatLimits::snapshot((int) $user->company_id)['executors'],
        ]);
    }

    // For SubconCompany staff management
    public function executorStaff($id)
    {
        $company = \App\Support\SubconDetail::find($id, Auth::user()->company_id);
        $detail = \App\Support\SubconDetail::for($company);
        $company->setAttribute('leader_key', $company->leaderKey());

        return Inertia::render('Admin/Company/Safety/Executor_Staff', [
            'title' => $company->name . ' Staff',
            'company' => $company,
        ] + $detail);
    }


    /** PDF: company details, Safety Passport status and every staff member with their details. */
    public function executorReport($id)
    {
        $company = \App\Support\SubconDetail::find($id, Auth::user()->company_id);
        if (request()->boolean('preview')) {
            return response()->view('pdf.preview')->header('Cache-Control', 'private, no-store');
        }

        $detail = \App\Support\SubconDetail::for($company);

        $filename = 'executor-' . ($company->code ? str_replace('/', '-', $company->code) : $company->id) . '.pdf';

        return \Barryvdh\DomPDF\Facade\Pdf::loadView('pdf.executor_company', [
            'company' => $company,
            'staff' => $detail['staff'],
            'induction' => $detail['induction'],
            'machinery' => $detail['machinery'],
            'generatedAt' => now()->format('d M Y H:i'),
        ])->setPaper('a4', 'landscape')->stream($filename);
    }

    public function executorProjDetails($id)
    {
        // Get project
        $project = Project::findOrFail($id);

        // Get all assignments with eager loading
        $assignmentsStaff = ProjectAssign::where('entity_type', 'staff')
            ->where('project_id', $id)
            ->with('entity')
            ->get();

        $assignmentsSubcon = ProjectAssign::where('entity_type', 'subcon')
            ->where('project_id', $id)
            ->with('entity')
            ->get();

        $assignmentsCompSub = ProjectAssign::where('entity_type', 'compsub')
            ->where('project_id', $id)
            ->with('entity')
            ->get();

        $formattedAssignments = [];

        // Process staff assignments
        foreach ($assignmentsStaff as $assign) {
            $staff = $assign->entity;
            if ($staff) {
                $formattedAssignments[] = [
                    'id' => $assign->id,
                    'entity_type' => 'staff',
                    'entity_id' => $staff->id,
                    'role_assignment' => $assign->role_assignment,
                    'notes' => $assign->notes,
                    'staff_member' => [
                        'id' => $staff->id,
                        'name' => $staff->name,
                        'email' => $staff->email,
                        'role' => $staff->role,
                        'contact' => $staff->contact,
                        'company_id' => $staff->company_id,
                        'company_name' => optional($staff->company)->name ?? 'N/A'
                    ]
                ];
            }
        }

        // Process subcon assignments
        foreach ($assignmentsSubcon as $assign) {
            $subcon = $assign->entity;
            if ($subcon) {
                $formattedAssignments[] = [
                    'id' => $assign->id,
                    'entity_type' => 'subcon',
                    'entity_id' => $subcon->id,
                    'role_assignment' => $assign->role_assignment,
                    'subcon_staff' => [
                        'id' => $subcon->id,
                        'name' => $subcon->name,
                        'email' => $subcon->email,
                        'role' => $subcon->role,
                        'contact' => $subcon->contact,
                        'company_id' => $subcon->company_id,
                        'company_name' => optional($subcon->subconCompany)->name ?? 'N/A'
                    ]
                ];
            }
        }

        // Process company subcontractor assignments (compsub)
        foreach ($assignmentsCompSub as $assign) {
            $compsub = $assign->entity; // This will be a SubconCompany model
            if ($compsub) {
                $formattedAssignments[] = [
                    'id' => $assign->id,
                    'entity_type' => 'compsub',
                    'entity_id' => $compsub->id,
                    'role_assignment' => $assign->role_assignment,
                    'notes' => $assign->notes,
                    'compsub_company' => [ // Changed from compsub_staff to compsub_company
                        'id' => $compsub->id,
                        'name' => $compsub->name,
                        'short_name' => $compsub->short_name,
                        'email' => $compsub->email,
                        'contact' => $compsub->contact,
                        'company_name' => $compsub->name // Company name is the company itself
                    ]
                ];
            }
        }

        // Get available staff (not assigned)
        $assignedStaffIds = ProjectAssign::where('project_id', $id)
            ->where('entity_type', 'staff')
            ->pluck('entity_id')
            ->toArray();

        $availableStaff = CompanyStaff::with('company', 'role')
            ->active()
            ->where('role_id', UserRole::Inspector->value)
            ->whereNotIn('id', $assignedStaffIds)
            ->get();

        // Get available subcon staff (not assigned)
        $assignedSubconIds = ProjectAssign::where('project_id', $id)
            ->where('entity_type', 'subcon')
            ->pluck('entity_id')
            ->toArray();

        $availableSubconStaff = SubconStaff::with('subconCompany')
            ->whereNotIn('id', $assignedSubconIds)
            ->get();

        // Get available company subcontractors (not assigned - compsub)
        $assignedCompSubIds = ProjectAssign::where('project_id', $id)
            ->where('entity_type', 'compsub')
            ->pluck('entity_id')
            ->toArray();

        $availableCompSub = SubconCompany::where('status', 'active')->whereNotIn('id', $assignedCompSubIds)->get();

        return Inertia::render('Admin/Company/Safety/Executor_Project_Details', [
            'project' => [
                'id' => $project->id,
                'name' => $project->name,
                'location' => $project->location,
                'start_date' => $project->start_date,
                'end_date' => $project->end_date,
                'status' => $project->status,
                'progress' => $project->progress,
                'type_name' => $project->project_type_id
                    ? \App\Models\ProjectType::whereKey($project->project_type_id)->value('name')
                    : null,
                'created_at' => $project->created_at,
                'project_type_id' => $project->project_type_id,
                'data_counts' => \App\Http\Controllers\ProjectController::dataCounts($project->id),
            ],
            'projectTypes' => \App\Models\ProjectType::active()->get(['id', 'name']),
            // only inspectors and contractors are managed here
            'assignments' => array_values(array_filter($formattedAssignments, fn ($a) => in_array($a['entity_type'], ['staff', 'compsub'], true))),
            'availableStaff' => $availableStaff,
            'availableSubconStaff' => $availableSubconStaff,
            'availableCompSub' => $availableCompSub,
            'flash' => session('flash'),
        ]);
    }


    public function inspection()
    {
        // Get all projects with their assigned compsub companies
        $projects = Project::with(['projectAssign' => function ($query) {
            $query->where('entity_type', 'compsub')->with('entity');
        }])->get()->map(function ($project) {
            // Get all assigned subcontractor companies for this project
            $assignedSubconCompanies = $project->projectAssign->map(function ($assignment) {
                $company = $assignment->entity;
                return $company ? [
                    'id' => $company->id,
                    'name' => $company->name,
                    'short_name' => $company->short_name ?? null,
                    'email' => $company->email,
                    'contact' => $company->contact,
                    'address' => $company->address,
                    'type' => 'compsub'
                ] : null;
            })->filter()->values();

            return [
                'id' => $project->id,
                'name' => $project->name,
                'location' => $project->location,
                'assigned_companies' => $assignedSubconCompanies,
                'start_date' => $project->start_date,
                'end_date' => $project->end_date,
                'status' => $project->status
            ];
        });

        // Get all staff with role_id = 7 (Inspectors)
        // $projectIds = $projects->pluck('id')->toArray();

        // $inspectorRows = ProjectAssign::where('project_assign.entity_type', 'staff')
        //     ->whereIn('project_assign.project_id', $projectIds)
        //     ->join('company_staff', 'project_assign.entity_id', '=', 'company_staff.id')
        //     ->select(
        //         'company_staff.id',
        //         'company_staff.name',
        //         'company_staff.email',
        //         'company_staff.contact',
        //         'company_staff.role_id',
        //         'company_staff.company_id',
        //         'project_assign.project_id',
        //         'project_assign.role_assignment as project_role'
        //     )
        //     ->get();

        // // Group as { project_id: [inspector, ...] }
        // $inspectors = $inspectorRows->groupBy('project_id');

        $user = Auth::user();

        $authStaff = CompanyStaff::where('user_id', $user->id)->first();

        // Prepare auth_inspector data
        $authInspector = $authStaff ? [
            'id'         => $authStaff->id,
            'name'       => $authStaff->name,
            'email'      => $authStaff->email,
            'contact'    => $authStaff->contact,
            'company_id' => $authStaff->company_id,
        ] : null;

        // dd($inspectors);

        // Get all executor companies (active companies) - for Toolbox
        $all_companies = Company::where('status', 'active')->get()->map(function ($company) {
            return [
                'id' => $company->id,
                'name' => $company->name,
                'short_name' => $company->short_name,
                'email' => $company->email,
                'contact' => $company->contact,
                'address' => $company->address
            ];
        });

        // Get all topics
        $topics = ToolboxTopic::all(['id', 'name', 'description']);

        // Get inspections
        $inspections = Inspection::with(['project', 'company', 'topic', 'inspector', 'subconCompany'])
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($inspection) {
                return [
                    'id' => $inspection->id,
                    'series_code' => $inspection->code,
                    'status' => $inspection->status ?: Inspection::STATUS_PENDING,
                    'inspection_name' => $inspection->inspection_name ?? null,
                    'inspection_date' => $inspection->inspection_date,
                    'location' => $inspection->location,
                    'evaluation' => $inspection->evaluation,
                    'description' => $inspection->description,
                    'photo' => json_encode(UploadedAssets::photoUrls($inspection->photo)),
                    'project' => $inspection->project ? [
                        'id' => $inspection->project->id,
                        'name' => $inspection->project->name,
                    ] : null,
                    'company' => $inspection->company ? [
                        'id' => $inspection->company->id,
                        'name' => $inspection->company->name,
                    ] : null,
                    'subconCompany' => $inspection->subconCompany ? [
                        'id' => $inspection->subconCompany->id,
                        'name' => $inspection->subconCompany->name,
                    ] : null,
                    'topic' => $inspection->topic ? [
                        'id' => $inspection->topic->id,
                        'name' => $inspection->topic->name,
                    ] : null,
                    'inspector' => $inspection->inspector ? [
                        'id' => $inspection->inspector->id,
                        'name' => $inspection->inspector->name,
                    ] : null,
                    'created_by' => $inspection->created_by,
                    'created_at' => $inspection->created_at,
                    'updated_at' => $inspection->updated_at,
                ];
            });

        // Toolbox talks (first section of the combined page)
        $toolboxTalks = ToolboxTalks::with(['project', 'topics', 'categories', 'CompanyStaff'])
            ->orderBy('inspection_date', 'desc')
            ->get()
            ->map(fn ($talk) => [
                'id'             => $talk->id,
                'series_code'    => $talk->code,
                'review_status'  => $talk->status ?: Inspection::STATUS_PENDING,
                'name'           => $talk->CompanyStaff ? $talk->CompanyStaff->name : 'N/A',
                'date'           => $talk->inspection_date,
                'project'        => $talk->project ? $talk->project->name : 'N/A',
                // categories (new); old talks fall back to their legacy topics
                'topics'         => ($talk->categories->count() ? $talk->categories : $talk->topics)->pluck('name')->values()->toArray(),
                'attendance'     => $talk->total_attended,
                'status'         => $talk->conducted,
                'staffinpection' => $talk->CompanyStaff ? $talk->CompanyStaff->name : 'N/A',
                'sp_compliance'  => $talk->sp_compliance,
            ]);

        // dd($inspections);

        return Inertia::render('Admin/Company/Safety/Inspection', [
            'visits' => \App\Support\VisitFeed::collect($user->company_id),
            'title' => 'Inspection',
            'projects' => $projects,
            'auth_inspector' => $authInspector, // Add inspectors to props
            'all_companies' => $all_companies,
            'topics' => $topics,
            'categories' => \App\Models\InspectionCategory::catalogue(),
            'inspections' => $inspections,
            'toolboxTopics' => $topics,
            // toolbox talks pick from their own category list (not the inspection topics)
            'toolboxCategories' => \App\Models\ToolboxCategory::options(),
            'toolboxTalks' => $toolboxTalks,
            // project_id => subcontractor staff that can be ticked as attendees
            'projectStaff' => \App\Support\ToolboxAttendees::byProject($projects->pluck('id'), $user->company_id),
        ]);
    }


    /** Full detail of one toolbox talk, including its Safety Passport sampling. */
    public function toolboxShow(int $id)
    {
        $talk = ToolboxTalks::with([
                'project:id,name,company_id', 'CompanyStaff:id,name', 'categories:id,name', 'topics:id,name',
                'attendees:id,name,role,company_id', 'inspections.topic:id,name',
            ])
            ->whereHas('project', fn ($q) => $q->where('company_id', Auth::user()->company_id))
            ->findOrFail($id);

        $subcons = SubconCompany::whereIn('id', $talk->attendees->pluck('company_id')->unique())->pluck('name', 'id');
        $staffName = fn ($sid) => $sid ? CompanyStaff::whereKey($sid)->value('name') : null;

        return Inertia::render('Admin/Company/Safety/Toolbox_Show', [
            'talk' => [
                'id' => $talk->id,
                'code' => $talk->code,
                'date' => optional($talk->inspection_date)->format('Y-m-d'),
                'project' => optional($talk->project)->name,
                'by' => optional($talk->CompanyStaff)->name,
                'conducted' => $talk->conducted === 'yes',
                'attended' => (int) $talk->total_attended,
                'status' => $talk->status ?: Inspection::STATUS_PENDING,
                'review_comment' => $talk->review_comment,
                'verifier' => $staffName($talk->verified_by),
                'approver' => $staffName($talk->approved_by),
                'categories' => ($talk->categories->count() ? $talk->categories : $talk->topics)->pluck('name')->values(),
                'sp_sampled' => $talk->sp_sampled,
                'sp_not_registered' => $talk->sp_not_registered,
                'sp_compliance' => $talk->sp_compliance,
                'attendees' => $talk->attendees->map(fn ($a) => [
                    'id' => $a->id, 'name' => $a->name, 'role' => $a->role, 'company' => $subcons[$a->company_id] ?? '-',
                ])->values(),
                'inspections' => $talk->inspections->map(fn ($i) => [
                    'id' => $i->id, 'code' => $i->code, 'topic' => optional($i->topic)->name, 'evaluation' => $i->evaluation,
                ])->values(),
                'img_group' => UploadedAssets::url($talk->img_group),
                'img_attendance' => UploadedAssets::url($talk->img_attendance),
            ],
        ]);
    }

    /** One site visit - toolbox talk first, then its inspections. */
    public function visitShow(string $key)
    {
        $companyId = Auth::user()->company_id;
        $visit = \App\Support\VisitFeed::collect($companyId)->firstWhere('key', $key);
        abort_unless($visit, 404);

        return Inertia::render('Admin/Company/Safety/Visit_Show', ['visit' => $visit]);
    }

    public function nonConformance()
    {
        $companyId = Auth::user()->company_id;

        $nonConformances = NoConformance::with([
            'inspection.project',
            'inspection.topic',
            'inspection.subconCompany',
            'inspection.inspector',
        ])
            ->whereHas('inspection.project', function ($q) use ($companyId) {
                $q->where('company_id', $companyId);
            })
            ->latest()
            ->get()
            ->each(fn ($case) => $case->setAttribute('state', \App\Support\CaseFeed::state($case)));

        return Inertia::render('Admin/Company/Safety/Non_Conformance', [
            'title'           => 'Non-Conformance',
            'nonConformances' => $nonConformances,
        ]);
    }

    public function clientComplaint()
    {
        $companyId = Auth::user()->company_id;

        $clientComplaints = ClientComplaint::with([
            'inspection.project',
            'inspection.topic',
            'inspection.subconCompany',
            'inspection.inspector',
        ])
            ->whereHas('inspection.project', function ($q) use ($companyId) {
                $q->where('company_id', $companyId);
            })
            ->latest()
            ->get()
            ->each(fn ($case) => $case->setAttribute('state', \App\Support\CaseFeed::state($case)));

        return Inertia::render('Admin/Company/Safety/Client_Complaint', [
            'title'            => 'Client Complaint',
            'clientComplaints' => $clientComplaints,
        ]);
    }

    /** One non-conformance / client complaint of the company. */
    public function caseShow(string $type, int $id)
    {
        $case = \App\Support\CaseFeed::model($type)::with('inspection.project')->findOrFail($id);
        abort_unless((int) $case->inspection?->project?->company_id === (int) Auth::user()->company_id, 404);

        return Inertia::render('Admin/Company/Safety/Case_Show', ['item' => \App\Support\CaseFeed::detail($type, $case)]);
    }

    public function inciStatistic(Request $request)
    {
        $query = Incident::query()
            ->with([
                'project:id,name',
                'company:id,name',
                'subcontractor:id,name',
                'incidentType:id,name',
                'injuryType:id,name',
                'reportedBy:id,name,role_id',
                'reportedBy.role:id,name',
                'responsibleBy:id,name,role_id',
                'responsibleBy.role:id,name',
                'involvedStaff:id,name,role',
                'responses',
            ])
            ->where('company_id', Auth::user()->company_id)
            ->when($request->year,  fn($q) => $q->whereYear('incident_date',  $request->year))
            ->when($request->month, fn($q) => $q->whereMonth('incident_date', $request->month));

        $incidents = $query
            ->orderByDesc('incident_date')
            ->get()
            ->map(function (Incident $inc) {
                // Determine which incident-type columns to flag (1 or 0)
                // based on the related IncidentType name.
                $typeName = optional($inc->incidentType)->name ?? '';

                return [
                    'id'                     => $inc->id,
                    'series_code'            => $inc->code,

                    // ── Basic Information ──────────────────────────────────────
                    'incident_year'          => $inc->incident_date?->format('Y'),
                    'incident_month'         => $inc->incident_date?->format('m'),   // '01'–'12'
                    'incident_type'          => $typeName,
                    'injury_type'            => optional($inc->injuryType)->name,
                    'body_part'              => $inc->body_part,
                    'location'               => $inc->location,
                    'project_name'           => optional($inc->project)->name,
                    'company'                => optional($inc->company)->name,
                    'subcon_company'         => optional($inc->subcontractor)->name,
                    // ── Incident Classification counts ─────────────────────────
                    // Each column is 1 if this record matches that type, 0 otherwise.
                    // Adjust the string comparisons to match your IncidentType seed data.
                    'fatality'               => str_contains(strtolower($typeName), 'fatality')               ? 1 : 0,
                    'occup_health_complaint' => str_contains(strtolower($typeName), 'occup')                  ? 1 : 0,
                    'lti'                    => str_contains(strtolower($typeName), 'lost time')               ? 1 : 0,
                    'first_aid_treatment'    => str_contains(strtolower($typeName), 'first aid')               ? 1 : 0,
                    'fire_cases'             => str_contains(strtolower($typeName), 'fire')                    ? 1 : 0,
                    'environmental_issue'    => str_contains(strtolower($typeName), 'environment')             ? 1 : 0,
                    'road_accident'          => str_contains(strtolower($typeName), 'road')                    ? 1 : 0,
                    'total'                  => 1, // each row is 1 incident

                    // ── Personnel ──────────────────────────────────────────────
                    'responsible_person'     => optional($inc->responsibleBy)->name,
                    'position'               => optional(optional($inc->responsibleBy)->role)->name,
                    'reported_by'            => optional($inc->reportedBy)->name,
                    'reporter_position'      => optional(optional($inc->reportedBy)->role)->name,

                    'involved_staff'         => $inc->involvedStaff->map(fn ($x) => ['id' => $x->id, 'name' => $x->name, 'role' => $x->role])->values(),

                    // ── LTI Details ────────────────────────────────────────────
                    'lti_worker_count'       => $inc->lti_worker_count,
                    'lti_days_lost'          => $inc->lti_days_lost,
                    'lti_man_hours_lost'     => $inc->lti_man_hours_lost,

                    // ── Case Details ───────────────────────────────────────────
                    'incident_description'   => $inc->incident_description,
                    'immediate_cause'        => $inc->immediate_cause,
                    'underlying_cause'       => $inc->underlying_cause,

                    // ── Follow-up & Actions ────────────────────────────────────
                    'immediate_action'       => $inc->immediate_action,
                    'corrective'             => $inc->corrective,

                    // ── Impact & Recording ─────────────────────────────────────
                    'lti_man_hours_lost'     => $inc->lti_man_hours_lost,
                    'attachments'            => array_values(array_filter(UploadedAssets::photoUrls($inc->attachment_upload))),

                    // ── Status ─────────────────────────────────────────────────
                    'status'                 => $inc->status, // 'open' | 'in progress' | 'closed'
                    'responses'              => $inc->responses->map(fn ($r) => [
                        'id' => $r->id, 'type' => $r->type, 'message' => $r->message, 'by' => $r->staff_name,
                        'role' => $r->role_label, 'at' => optional($r->created_at)->format('Y-m-d H:i'),
                    ])->values(),
                ];
            });

        return Inertia::render('Admin/Company/Safety/Incident_Statistic', [
            'title'     => 'Incident Statistic',
            'incidents' => $incidents,
        ]);
    }

    public function manHour()
    {
        $staff = CompanyStaff::where('user_id', Auth::id())->first();
        $companyId = $staff?->company_id;

        $projects = Project::where('company_id', $companyId)
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('Admin/Company/Safety/Man_Hour', [
            'title' => 'Company Manhours',
            'projects' => $projects,
            'entries' => $this->manhourEntries($companyId),
        ]);
    }

    public function manHourOverall()
    {
        $staff = CompanyStaff::where('user_id', Auth::id())->first();

        return Inertia::render('Admin/Company/Safety/Man_Hour_Overall', [
            'title' => 'Overall Manhours',
            'entries' => $this->manhourEntries($staff?->company_id),
        ]);
    }

    private function manhourEntries($companyId)
    {
        // who was ticked present, per project / subcontractor / day
        $staffByDay = DB::table('manhour_attendances as a')
            ->join('subcon_staff as s', 's.id', '=', 'a.subcon_staff_id')
            ->whereIn('a.project_id', Project::where('company_id', $companyId)->pluck('id'))
            ->orderBy('s.name')
            ->get(['a.project_id', 'a.subcon_company_id', 'a.work_date', 's.id', 's.name', 's.role'])
            ->groupBy(fn ($r) => $r->project_id . '|' . $r->subcon_company_id . '|' . substr((string) $r->work_date, 0, 10))
            ->map(fn ($rows) => $rows->map(fn ($r) => ['id' => $r->id, 'name' => $r->name, 'role' => $r->role])->values());

        return Manhour::with([
                'project:id,name',
                'subcontractor:id,name',
            ])
            ->where('company_id', $companyId)
            ->latest('created_at')
            ->latest('work_date')
            ->latest('id')
            ->get()
            ->map(fn (Manhour $entry) => [
                'staff' => $staffByDay->get($entry->project_id . '|' . $entry->subcon_company_id . '|' . $entry->work_date->format('Y-m-d'), collect()),
                'id' => $entry->id,
                'series_code' => $entry->code,
                'work_date' => $entry->work_date->format('Y-m-d'),
                'created_at' => $entry->created_at?->format('Y-m-d H:i:s'),
                'project_id' => $entry->project_id,
                'subcon_company_id' => $entry->subcon_company_id,
                'project_name' => $entry->project?->name,
                'subcontractor_name' => $entry->subcontractor?->name,
                'worker_count' => $entry->worker_count,
                'working_hours' => (float) $entry->working_hours,
                'manhours' => round($entry->worker_count * (float) $entry->working_hours, 2),
            ]);
    }

    public function dailyReports()
    {
        return Inertia::render('Admin/Company/Safety/Daily_Reports', [
            'title' => 'Daily Reports',
            // Add any other data you want to pass
            'metrics' => [
                'total_compliance' => 85,
                'pending_items' => 3
            ]
        ]);
    }

    public function monthlyReports()
    {
        return Inertia::render('Admin/Company/Safety/Monthly_Reports', [
            'title' => 'Monthly Reports',
            // Add any other data you want to pass
            'metrics' => [
                'total_compliance' => 85,
                'pending_items' => 3
            ]
        ]);
    }
}
