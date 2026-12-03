<?php
// app/Http/Controllers/Inspector/DashboardController.php

namespace App\Http\Controllers\Inspector;

use App\Enums\UserRole;

use App\Support\UploadedAssets;
use App\Support\Spgpnc;
use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\Inspection;
use App\Models\SubconCompany;
use App\Models\SubconStaff;
use App\Models\ToolboxTalks;
use App\Models\CompanyStaff;
use App\Models\ProjectAssign;
use App\Models\ToolboxTopic;
use App\Models\NoConformance;
use App\Models\PerformanceSetting;
use App\Models\ClientComplaint;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    /**
     * Show inspector dashboard
     */
    public function index()
    {
        $user = Auth::user();
        $staff = CompanyStaff::where('user_id', $user->id)->first();

        if (!$staff) {
            return $this->renderEmptyDashboard($user);
        }

        // Get assigned project IDs
        $assignedProjectIds = ProjectAssign::where('entity_type', 'staff')
            ->where('entity_id', $staff->id)
            ->pluck('project_id');

        // Get statistics
        $stats = [
            'total_projects' => $assignedProjectIds->count(),
            'active_projects' => Project::whereIn('id', $assignedProjectIds)->where('status', 'active')->count(),
            'total_inspections' => Inspection::whereIn('project_id', $assignedProjectIds)->count(),
            'nonconformance_count' => Inspection::whereIn('project_id', $assignedProjectIds)->where('evaluation', 'nonconformance')->count(),
            'client_complaint_count' => Inspection::whereIn('project_id', $assignedProjectIds)->where('evaluation', 'clientcomplaint')->count(),
            'total_toolbox_talks' => ToolboxTalks::whereIn('project_id', $assignedProjectIds)->count(),
            'active_subcons' => SubconCompany::where('status', 'active')->count(),
        ];

        // Get recent inspections
        $recentInspections = Inspection::with(['project', 'subconCompany', 'topic'])
            ->whereIn('project_id', $assignedProjectIds)
            ->orderBy('inspection_date', 'desc')
            ->limit(5)
            ->get()
            ->map(function ($inspection) {
                return [
                    'id' => $inspection->id,
                    'project_name' => $inspection->project->name ?? 'N/A',
                    'subcon_name' => $inspection->subconCompany->name ?? 'Main Company',
                    'topic' => $inspection->topic->title ?? 'N/A',
                    'evaluation' => $inspection->evaluation,
                    'inspection_date' => $inspection->inspection_date ? $inspection->inspection_date->format('Y-m-d') : 'N/A',
                    'location' => $inspection->location,
                ];
            });

        // Get projects
        $projects = Project::whereIn('id', $assignedProjectIds)
            ->withCount('inspections')
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get()
            ->map(function ($project) {
                return [
                    'id' => $project->id,
                    'name' => $project->name,
                    'location' => $project->location,
                    'status' => $project->status,
                    'progress' => $project->progress,
                    'inspection_count' => $project->inspections_count,
                ];
            });

        // Get evaluation statistics
        $evaluationStats = Inspection::select('evaluation', DB::raw('count(*) as total'))
            ->whereIn('project_id', $assignedProjectIds)
            ->groupBy('evaluation')
            ->get();

        // Get recent toolbox talks
        $recentToolboxTalks = ToolboxTalks::with(['project', 'CompanyStaff'])
            ->whereIn('project_id', $assignedProjectIds)
            ->orderBy('inspection_date', 'desc')
            ->limit(5)
            ->get()
            ->map(function ($talk) {
                return [
                    'id' => $talk->id,
                    'project_name' => $talk->project->name ?? 'N/A',
                    'conducted_by' => $talk->CompanyStaff->name ?? 'N/A',
                    'total_attended' => $talk->total_attended,
                    'inspection_date' => $talk->inspection_date ? $talk->inspection_date->format('Y-m-d') : 'N/A',
                ];
            });

        // ---- Insights (new dashboard widgets) ----
        $inspectionsQuery = fn () => Inspection::whereIn('project_id', $assignedProjectIds);
        $startOfWeek = now()->startOfWeek();
        $totalEvaluated = $inspectionsQuery()->count();
        $goodCount = $inspectionsQuery()->where('evaluation', 'good')->count();
        $performanceSettings = PerformanceSetting::where('company_id', $user->company_id)->first()?->snapshot()
            ?? Spgpnc::DEFAULTS;
        $compliance = Spgpnc::dashboardCompliance($totalEvaluated, $goodCount, $performanceSettings);

        $openNc = NoConformance::where('status', 'open')
            ->whereHas('inspection', fn ($q) => $q->whereIn('project_id', $assignedProjectIds))
            ->count();
        $openCc = ClientComplaint::where('status', 'open')
            ->whereHas('inspection', fn ($q) => $q->whereIn('project_id', $assignedProjectIds))
            ->count();

        $insights = [
            'today_inspections' => $inspectionsQuery()->whereDate('inspection_date', now()->toDateString())->count(),
            'week_inspections' => $inspectionsQuery()->where('inspection_date', '>=', $startOfWeek)->count(),
            'last_week_inspections' => $inspectionsQuery()
                ->whereBetween('inspection_date', [$startOfWeek->copy()->subWeek(), $startOfWeek])
                ->count(),
            'compliance_rate' => $compliance['rate'],
            'compliance_tier' => $compliance['tier'],
            'open_nc' => $openNc,
            'open_cc' => $openCc,
            'toolbox_this_month' => ToolboxTalks::whereIn('project_id', $assignedProjectIds)
                ->whereYear('inspection_date', now()->year)
                ->whereMonth('inspection_date', now()->month)
                ->count(),
        ];

        // Last 7 days activity (inspections per day)
        $perDay = $inspectionsQuery()
            ->where('inspection_date', '>=', now()->subDays(6)->startOfDay())
            ->get(['inspection_date'])
            ->groupBy(fn ($i) => $i->inspection_date->format('Y-m-d'))
            ->map->count();

        $weeklyActivity = collect(range(6, 0))->map(function ($daysAgo) use ($perDay) {
            $date = now()->subDays($daysAgo);
            return [
                'date' => $date->format('Y-m-d'),
                'label' => $date->format('D'),
                'count' => (int) ($perDay[$date->format('Y-m-d')] ?? 0),
                'is_today' => $daysAgo === 0,
            ];
        })->values();

        // Open items that need follow-up (latest first)
        $attention = collect()
            ->merge(
                NoConformance::with('inspection.project', 'inspection.subconCompany')
                    ->where('status', 'open')
                    ->whereHas('inspection', fn ($q) => $q->whereIn('project_id', $assignedProjectIds))
                    ->latest()->limit(5)->get()
                    ->map(fn ($r) => [
                        'type' => 'Non-Conformance',
                        'inspection_id' => $r->inspection_id,
                        'project_name' => $r->inspection->project->name ?? 'N/A',
                        'subcon_name' => $r->inspection->subconCompany->name ?? 'Main Company',
                        'date_open' => $r->date_open ? $r->date_open->format('d M Y') : null,
                        'sort' => optional($r->created_at)->timestamp ?? 0,
                    ])
            )
            ->merge(
                ClientComplaint::with('inspection.project', 'inspection.subconCompany')
                    ->where('status', 'open')
                    ->whereHas('inspection', fn ($q) => $q->whereIn('project_id', $assignedProjectIds))
                    ->latest()->limit(5)->get()
                    ->map(fn ($r) => [
                        'type' => 'Client Complaint',
                        'inspection_id' => $r->inspection_id,
                        'project_name' => $r->inspection->project->name ?? 'N/A',
                        'subcon_name' => $r->inspection->subconCompany->name ?? 'Main Company',
                        'date_open' => $r->date_open ? $r->date_open->format('d M Y') : null,
                        'sort' => optional($r->created_at)->timestamp ?? 0,
                    ])
            )
            ->sortByDesc('sort')->take(5)->values();

        return Inertia::render('Inspector/Dashboard', [
            'stats' => $stats,
            'recentInspections' => $recentInspections,
            'projects' => $projects,
            'evaluationStats' => $evaluationStats,
            'recentToolboxTalks' => $recentToolboxTalks,
            'insights' => $insights,
            'weeklyActivity' => $weeklyActivity,
            'attention' => $attention,
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
                'staff' => $staff,
            ]
        ]);
    }

    protected function renderEmptyDashboard($user)
    {
        return Inertia::render('Inspector/Dashboard', [
            'stats' => [
                'total_projects' => 0,
                'active_projects' => 0,
                'total_inspections' => 0,
                'nonconformance_count' => 0,
                'client_complaint_count' => 0,
                'total_toolbox_talks' => 0,
                'active_subcons' => 0,
            ],
            'recentInspections' => [],
            'projects' => [],
            'evaluationStats' => [],
            'recentToolboxTalks' => [],
            'insights' => [],
            'weeklyActivity' => [],
            'attention' => [],
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
                'staff' => null,
            ]
        ]);
    }

    // ==================== INSPECTION METHODS ====================

    /**
     * Show inspections list page
     */
    public function inspections(Request $request)
    {
        $user = Auth::user();
        $staff = CompanyStaff::where('user_id', $user->id)->first();

        if (!$staff) {
            return redirect()->back()->with('error', 'Staff record not found');
        }

        $assignedProjectIds = ProjectAssign::where('entity_type', 'staff')
            ->where('entity_id', $staff->id)
            ->pluck('project_id');

        $query = Inspection::with(['project', 'subconCompany', 'topic', 'inspector', 'non_conformance', 'client_complaint'])
            ->whereIn('project_id', $assignedProjectIds);

        // This list is only for findings: Non-Conformance (NC) and Client Complaint (CC)
        $findingTypes = ['nonconformance', 'clientcomplaint'];
        $query->whereIn('evaluation', in_array($request->evaluation, $findingTypes, true) ? [$request->evaluation] : $findingTypes);

        if ($request->project_id) {
            $query->where('project_id', $request->project_id);
        }

        if ($request->subcon_company_id) {
            $query->where('subcon_company_id', $request->subcon_company_id);
        }

        if ($request->start_date) {
            $query->whereDate('inspection_date', '>=', $request->start_date);
        }

        if ($request->end_date) {
            $query->whereDate('inspection_date', '<=', $request->end_date);
        }

        $inspections = $query->orderBy('inspection_date', 'desc')->paginate(7);

        // the contractor's reply and the Supervisor / Manager's answer to it, shown on each card
        $inspections->getCollection()->each(function ($i) {
            $c = $i->non_conformance ?: $i->client_complaint;
            $i->setAttribute('case', $c ? [
                'id' => $c->id,
                'type' => $i->non_conformance ? 'nc' : 'cc',
                'code' => $c->code,
                'state' => $c->status === 'closed' ? 'closed' : ($c->return_reason ? 'returned' : ($c->subcon_response ? 'responded' : 'open')),
                'subcon_response' => $c->subcon_response,
                'responded_by' => $c->responded_by,
                'responded_at' => optional($c->responded_at)->format('d M Y, H:i'),
                'return_reason' => $c->return_reason,
                'comment' => $c->comment,
                'date_close' => optional($c->date_close)->format('d M Y'),
            ] : null);
        });

        $projects = Project::whereIn('id', $assignedProjectIds)->select('id', 'name')->get();
        $subconCompanies = SubconCompany::where('status', 'active')->get();
        $evaluations = $findingTypes;

        return Inertia::render('Inspector/Inspections', [
            'inspections' => $inspections,
            'projects' => $projects,
            'subconCompanies' => $subconCompanies,
            'evaluations' => $evaluations,
            'filters' => $request->only(['evaluation', 'project_id', 'subcon_company_id', 'start_date', 'end_date']),
            'me' => $staff->id,
            'user' => $user,
        ]);
    }

    /**
     * Show create inspection form
     */
    public function createInspection()
    {
        $user = Auth::user();
        $staff = CompanyStaff::where('user_id', $user->id)->first();

        if (!$staff) {
            return redirect()->back()->with('error', 'Staff record not found');
        }

        // Get projects assigned to this staff
        $assignedProjectIds = ProjectAssign::where('entity_type', 'staff')
            ->where('entity_id', $staff->id)
            ->pluck('project_id');

        $projects = Project::whereIn('id', $assignedProjectIds)->get()->map(function ($project) {
            // Get subcon companies (compsub type) assigned to this project
            $subconCompanyIds = ProjectAssign::where('entity_type', 'compsub')  // Changed from 'subcon' to 'compsub'
                ->where('project_id', $project->id)
                ->pluck('entity_id')
                ->unique();

            $subconCompanies = SubconCompany::whereIn('id', $subconCompanyIds)
                ->orderBy('name')
                ->select('id', 'name', 'email', 'contact', 'status')
                ->get();

            // Add subcon companies to project object
            $project->subcon_companies = $subconCompanies;

            return $project;
        });

        $categories = \App\Models\InspectionCategory::catalogue();
        $evaluations = Inspection::$evaluationOptions;

        return Inertia::render('Inspector/CreateInspection', [
            'projects' => $projects,
            'categories' => $categories,
            'evaluations' => $evaluations,
            'user' => $user,
            'staffId' => $staff->id,
        ]);
    }

    // ------------------------------------------------------------------ site visit (toolbox + inspection)

    /** Projects (with subcontractors) the logged-in inspector is assigned to. */
    private function visitProjects($staff, bool $allOfCompany = false, $companyId = null)
    {
        $query = $allOfCompany
            ? Project::where('company_id', $companyId)
            : Project::whereIn('id', ProjectAssign::where('entity_type', 'staff')->where('entity_id', $staff->id)->pluck('project_id'));

        // an inactive project accepts no new visits
        return $query->where(fn ($q) => $q->whereNull('status')->orWhere('status', '!=', 'inactive'))->orderBy('name')->get()->map(function ($project) {
            $subconIds = DB::table('project_assign')
                ->where('entity_type', 'compsub')->where('project_id', $project->id)->pluck('entity_id')->unique();

            // inactive companies are inspected too (they may be inactive because of the very findings)
            $project->subcon_companies = SubconCompany::whereIn('id', $subconIds)
                ->orderBy('name')->select('id', 'name', 'status')->get();

            return $project;
        });
    }

    /**
     * One flow for the day on site: toolbox talk first (can be skipped),
     * then the inspections - or the toolbox talk only.
     */
    /**
     * The staff record of the signed-in user. The company admin is not created as an employee, so the first time
     * the admin records a toolbox talk / inspection a staff record is made for them (role Admin, not an employee seat).
     */
    private function currentStaff($user): ?CompanyStaff
    {
        $staff = CompanyStaff::where('user_id', $user->id)->first();
        if ($staff || (int) $user->role_id !== UserRole::CompanyAdmin->value || !$user->company_id) {
            return $staff;
        }

        $email = (string) $user->email;

        return \App\Support\SeriesCodes::createEmployee((int) $user->company_id, [
            'company_id' => $user->company_id,
            'user_id' => $user->id,
            'name' => \Illuminate\Support\Str::limit((string) $user->name, 50, ''),
            'email' => strlen($email) <= 50 ? $email : null,
            'contact' => \Illuminate\Support\Str::limit((string) ($user->phone ?? ''), 50, ''),
            'role_id' => UserRole::CompanyAdmin->value,
            'status' => 'active',
        ]);
    }

    public function createVisit()
    {
        $user = Auth::user();
        $staff = $this->currentStaff($user);
        if (!$staff) {
            return redirect()->back()->with('error', 'Staff record not found');
        }

        // the company admin uses the same flow, on every project of the company
        $isAdmin = (int) $user->role_id === UserRole::CompanyAdmin->value;
        $projects = $this->visitProjects($staff, $isAdmin, $user->company_id);

        return Inertia::render('Inspector/NewVisit', [
            'portal' => $isAdmin ? 'admin' : 'inspector',
            'endpoints' => $isAdmin
                ? ['store' => '/site-visits', 'done' => '/inspection', 'doneToolbox' => '/inspection']
                : ['store' => '/inspector/visits', 'done' => '/inspector/inspections', 'doneToolbox' => '/inspector/toolbox-talks'],
            'projects' => $projects,
            'categories' => \App\Models\InspectionCategory::catalogue(),
            'toolboxCategories' => \App\Models\ToolboxCategory::options(),
            'staffByProject' => \App\Support\ToolboxAttendees::byProject($projects->pluck('id'), $user->company_id),
            'evaluations' => Inspection::$evaluationOptions,
            'user' => $user,
        ]);
    }

    public function storeVisit(Request $request)
    {
        $user = Auth::user();
        $staff = $this->currentStaff($user);
        abort_unless($staff, 404, 'Staff record not found.');

        $toolbox = $request->boolean('toolbox');
        $toolboxOnly = $toolbox && $request->boolean('toolbox_only');

        $rules = [
            'project_id' => 'required|exists:projects,id',
            'visit_date' => 'required|date',
            'toolbox' => 'required|boolean',
        ];
        $conducted = $request->boolean('conducted', true);
        if ($toolbox && $conducted) {
            $rules += [
                'attendees' => 'required|array|min:1',
                'attendees.*' => 'integer',
                'categories' => 'required|array|min:1',
                'categories.*' => 'integer|exists:toolbox_categories,id',
                'img_group' => 'nullable|mimes:jpg,jpeg,png|max:10240',
                'img_attendance' => 'nullable|mimes:jpg,jpeg,png|max:10240',
            ];
        } elseif ($toolbox) {
            // not conducted: attendance + Safety Passport sampling are still recorded
            $rules += [
                'attendees' => 'required|array|min:1',
                'attendees.*' => 'integer',
                'sp_not_registered' => 'nullable|integer|min:0|max:100000',
            ];
        }
        if (!$toolboxOnly) {
            $rules += [
                'inspections' => 'required|array|min:1',
                'inspections.*.subcon_company_id' => 'required|exists:subcon_company,id',
                'inspections.*.topic_id' => 'required|exists:toolbox_topic,id',
                'inspections.*.evaluation' => 'required|in:good,poor,nonconformance,clientcomplaint',
                'inspections.*.inspection_date' => 'required|date',
                'inspections.*.location' => 'required|string|max:50',
                'inspections.*.description' => 'required_unless:inspections.*.evaluation,good|nullable|string|max:255',
                'inspections.*.photos' => 'required_unless:inspections.*.evaluation,good|array',
                'inspections.*.photos.*' => 'mimes:jpg,jpeg,png|max:10240',
            ];
        }
        $request->validate($rules, [
            'attendees.required' => 'Select at least one person for Safety Passport sampling.',
            'attendees.min' => 'Select at least one person for Safety Passport sampling.',
            'inspections.*.description.required_unless' => 'Notes / observations are required for inspection #:position.',
        ]);

        if ((int) $user->role_id === UserRole::CompanyAdmin->value) {
            // company admin: any project of their own company
            abort_unless(
                Project::where('id', $request->project_id)->where('company_id', $user->company_id)->exists(),
                403,
                'This project does not belong to your company.'
            );
        } else {
            // the inspector may only work on the projects they are assigned to
            $isAssigned = ProjectAssign::where('entity_type', 'staff')
                ->where('entity_id', $staff->id)->where('project_id', $request->project_id)->exists();
            abort_unless($isAssigned, 403, 'You are not assigned to this project.');
        }

        // an inactive project accepts no new visits (the form hides it, the server must refuse it too)
        $project = Project::findOrFail($request->project_id);
        if (strtolower((string) $project->status) === 'inactive') {
            throw \Illuminate\Validation\ValidationException::withMessages(['project_id' => 'This project is inactive and cannot accept new visits.']);
        }

        // every inspected contractor must be assigned to this project
        if (!$toolboxOnly) {
            $assigned = DB::table('project_assign')->where('entity_type', 'compsub')
                ->where('project_id', $project->id)->pluck('entity_id')->map(fn ($v) => (int) $v)->all();
            foreach ($request->input('inspections', []) as $n => $item) {
                if (!in_array((int) ($item['subcon_company_id'] ?? 0), $assigned, true)) {
                    throw \Illuminate\Validation\ValidationException::withMessages([
                        "inspections.{$n}.subcon_company_id" => 'Inspection #' . ($n + 1) . ': this contractor is not assigned to the selected project.',
                    ]);
                }
            }
        }

        $result = UploadedAssets::cleanupOnFailure(fn ($upload) => DB::transaction(function () use ($request, $user, $staff, $toolbox, $toolboxOnly, $conducted, $upload) {
            $talk = null;

            if ($toolbox) {
                $attendeeIds = !empty($request->attendees)
                    ? \App\Support\ToolboxAttendees::validIds((int) $request->project_id, $request->attendees, $user->company_id)
                    : [];

                if ($conducted && count($attendeeIds) === 0) {
                    throw \Illuminate\Validation\ValidationException::withMessages(['attendees' => 'Select at least one staff member who attended.']);
                }

                // Safety Passport sampling only for a talk that was NOT conducted
                $spSampled = null;
                $spNotRegistered = null;
                if (!$conducted && count($attendeeIds) > 0) {
                    $spSampled = count($attendeeIds);
                    $spNotRegistered = (int) ($request->sp_not_registered ?? 0);
                    if ($spNotRegistered > $spSampled) {
                        throw \Illuminate\Validation\ValidationException::withMessages([
                            'sp_not_registered' => "Cannot be more than the {$spSampled} worker(s) sampled.",
                        ]);
                    }
                }

                $spPlan = \App\Support\ToolboxSp::plan($attendeeIds, $request->input('sp'), $request->filled('sp_not_registered') ? (int) $request->input('sp_not_registered') : null);

                $talk = ToolboxTalks::create([
                    'project_id' => (int) $request->project_id,
                    'conducted' => $conducted ? 'yes' : 'no',
                    'inspection_by' => $staff->id,
                    'total_attended' => count($attendeeIds),
                    'sp_sampled' => $spSampled,
                    'sp_not_registered' => $spNotRegistered,
                    'inspection_date' => date('Y-m-d', strtotime($request->visit_date)),
                    'img_group' => ($conducted && $request->hasFile('img_group')) ? $upload($request->file('img_group'), 'toolbox-talks/group') : null,
                    'img_attendance' => ($conducted && $request->hasFile('img_attendance')) ? $upload($request->file('img_attendance'), 'toolbox-talks/attendance') : null,
                ]);
                if ($conducted) {
                    $talk->categories()->sync($request->categories);
                }
                if ($attendeeIds) {
                    \App\Support\ToolboxAttendees::sync($talk, $attendeeIds);
                }
                \App\Support\ToolboxSp::persist($talk, $spPlan);
            }

            $saved = 0;
            if (!$toolboxOnly) {
                foreach ($request->inspections as $index => $item) {
                    $paths = [];
                    foreach ($request->file("inspections.{$index}.photos", []) as $photo) {
                        $paths[] = $upload($photo, 'inspections/evidence');
                    }

                    $inspection = Inspection::create([
                        'project_id' => (int) $request->project_id,
                        'company_id' => $user->company_id,
                        'inspection_by' => $staff->id,
                        'toolbox_talk_id' => $talk?->id,
                        'topic_inspection_id' => $item['topic_id'],
                        'inspection_date' => $item['inspection_date'],
                        'location' => $item['location'],
                        'evaluation' => $item['evaluation'],
                        'description' => $item['description'] ?? null,
                        'subcon_company_id' => $item['subcon_company_id'],
                        'inspectee_id' => null,
                        'photo' => $paths ? json_encode($paths, JSON_THROW_ON_ERROR) : null,
                    ]);

                    // NC / CC cases are opened automatically, same as a stand-alone inspection
                    if ($item['evaluation'] === 'nonconformance') {
                        NoConformance::create(['inspection_id' => $inspection->id, 'status' => 'open', 'date_open' => $item['inspection_date']]);
                    }
                    if ($item['evaluation'] === 'clientcomplaint') {
                        ClientComplaint::create(['inspection_id' => $inspection->id, 'status' => 'open', 'date_open' => $item['inspection_date']]);
                    }
                    $saved++;
                }
            }

            return ['toolbox' => (bool) $talk, 'inspections' => $saved];
        }));

        return response()->json(['success' => true] + $result);
    }

    public function getProjectSubconCompanies($projectId)
    {
        $subconCompanyIds = ProjectAssign::where('entity_type', 'subcon')
            ->where('project_id', $projectId)
            ->pluck('entity_id')
            ->unique();

        $subconCompanies = SubconCompany::whereIn('id', $subconCompanyIds)
            ->where('status', 'active')
            ->select('id', 'name', 'email', 'contact')
            ->get();

        return Inertia::location('Inspector/CreateInspection'); // Or return response
    }

    public function storeMultipleInspections(Request $request)
    {
        try {
            // Get the staff ID
            $staff = CompanyStaff::where('user_id', auth()->id())->first();

            if (!$staff) {
                return response()->json([
                    'success' => false,
                    'message' => 'Staff record not found'
                ], 404);
            }

            // Validate the request
            $request->validate([
                'inspections' => 'required|array|min:1',
                'inspections.*.project_id' => 'required|exists:projects,id',
                'inspections.*.subcon_company_id' => 'required|exists:subcon_company,id',
                'inspections.*.topic_id' => 'required|exists:toolbox_topic,id',
                'inspections.*.evaluation' => 'required|in:good,poor,nonconformance,clientcomplaint',
                'inspections.*.inspection_date' => 'required|date',
                'inspections.*.location' => 'required|string|max:50',
                'inspections.*.description' => 'required_unless:inspections.*.evaluation,good|nullable|string|max:255',
                'inspections.*.photos' => 'required_unless:inspections.*.evaluation,good|array',
                'inspections.*.photos.*' => 'mimes:jpg,jpeg,png|max:10240',
            ]);

            $savedInspections = [];
            $validationErrors = [];

            foreach ($request->inspections as $index => $item) {
                try {
                    // Handle photos if any
                    $photoPaths = [];
                    if ($request->hasFile("inspections.{$index}.photos")) {
                        foreach ($request->file("inspections.{$index}.photos") as $photo) {
                            $path = UploadedAssets::store($photo, 'inspections/evidence');
                            $photoPaths[] = $path;
                        }
                    }

                    // Create inspection record
                    $inspection = Inspection::create([
                        'project_id' => $item['project_id'],
                        'company_id' => Auth::user()->company_id,
                        'inspection_by' => $staff->id,
                        'topic_inspection_id' => $item['topic_id'],
                        'inspection_date' => $item['inspection_date'],
                        'location' => $item['location'],
                        'evaluation' => $item['evaluation'],
                        'description' => $item['description'] ?? null,
                        'subcon_company_id' => $item['subcon_company_id'],
                        'inspectee_id' => null,
                        'photo' => $photoPaths ? json_encode($photoPaths, JSON_THROW_ON_ERROR) : null,
                    ]);

                    // Auto-create nonconformance record
                    if ($item['evaluation'] === 'nonconformance') {
                        NoConformance::create([
                            'inspection_id' => $inspection->id,
                            'status' => 'open',
                            'date_open' => $item['inspection_date'],
                            'date_close' => null,
                            'review_by' => null,
                            'comment' => null,
                        ]);
                    }

                    // Auto-create client complaint record
                    if ($item['evaluation'] === 'clientcomplaint') {
                        ClientComplaint::create([
                            'inspection_id' => $inspection->id,
                            'status' => 'open',
                            'date_open' => $item['inspection_date'],
                            'date_close' => null,
                            'review_by' => null,
                            'comment' => null,
                        ]);
                    }

                    $savedInspections[] = $inspection->load(['project', 'subconCompany', 'topic', 'inspector']);
                } catch (\Exception $e) {
                    $validationErrors[] = [
                        'index' => $index,
                        'error' => $e->getMessage()
                    ];
                    Log::error("Error saving inspection at index {$index}: " . $e->getMessage());
                }
            }

            // Check if any inspections were saved
            if (count($savedInspections) === 0) {
                return response()->json([
                    'success' => false,
                    'message' => 'Failed to save any inspections',
                    'errors' => $validationErrors
                ], 500);
            }

            $message = count($savedInspections) . ' inspection(s) created successfully';
            if (count($validationErrors) > 0) {
                $message .= ' but ' . count($validationErrors) . ' failed';
            }

            return response()->json([
                'success' => true,
                'message' => $message,
                'inspections' => $savedInspections,
                'errors' => $validationErrors
            ], 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Error in storeMultipleInspections: ' . $e->getMessage());
            Log::error('Stack trace: ' . $e->getTraceAsString());

            return response()->json([
                'success' => false,
                'message' => 'Failed to create inspections: ' . $e->getMessage()
            ], 500);
        }
    }

    public function showCase(string $type, int $id)
    {
        $user = Auth::user();
        $staff = CompanyStaff::where('user_id', $user->id)->firstOrFail();
        $projects = ProjectAssign::where('entity_type', 'staff')->where('entity_id', $staff->id)->select('project_id');
        $case = \App\Support\CaseFeed::model($type)
            ->whereHas('inspection', fn ($query) => $query->where('company_id', $user->company_id)->whereIn('project_id', $projects))
            ->findOrFail($id);

        return Inertia::render('ManagerSupervisor/CaseShow', [
            'item' => \App\Support\CaseFeed::detail($type, $case),
            'inspector_view' => true,
            'user' => $user,
        ]);
    }

    public function showInspection($id)
{
    try {
        $user = Auth::user();
        $staff = CompanyStaff::where('user_id', $user->id)->first();

        if (!$staff) {
            return redirect()->back()->with('error', 'Staff record not found');
        }

        $assignedProjectIds = ProjectAssign::where('entity_type', 'staff')
            ->where('entity_id', $staff->id)
            ->pluck('project_id');

        $inspection = Inspection::with([
            'project',
            'subconCompany',
            'topic',
            'inspector',
            'verifier:id,name',
            'approver:id,name',
            'non_conformance',
            'client_complaint',
        ])->whereIn('project_id', $assignedProjectIds)
          ->findOrFail($id);

        if (request()->query('view') !== 'inspection') {
            [$type, $case] = match ($inspection->evaluation) {
                'nonconformance' => ['nc', $inspection->non_conformance],
                'clientcomplaint' => ['cc', $inspection->client_complaint],
                default => [null, null],
            };
            if ($case) {
                return redirect()->route('inspector.cases.show', [
                    'type' => $type,
                    'id' => $case->id,
                ]);
            }
        }

        // Debug: Log the data to verify
        \Log::info('Inspection ID: ' . $inspection->id);
        \Log::info('Evaluation: ' . $inspection->evaluation);
        
        if ($inspection->non_conformance) {
            \Log::info('Non-conformance found:', $inspection->non_conformance->toArray());
        }
        if ($inspection->client_complaint) {
            \Log::info('Client complaint found:', $inspection->client_complaint->toArray());
        }

        return Inertia::render('Inspector/ShowInspection', [
            'inspection' => \App\Support\DetailRows::inspection($inspection),
            'can_edit' => $this->canEdit($inspection),
            'user' => $user,
        ]);
        
    } catch (\Exception $e) {
        \Log::error('Error showing inspection: ' . $e->getMessage());
        return redirect()->route('inspector.inspections')
            ->with('error', 'Inspection not found');
    }
}

    /**
     * Store new inspection
     */
    // public function storeInspection(Request $request)
    // {
    //     $user = Auth::user();
    //     $staff = CompanyStaff::where('user_id', $user->id)->first();

    //     $validated = $request->validate([
    //         'project_id' => 'required|exists:projects,id',
    //         'subcon_company_id' => 'nullable|exists:subcon_company,id',
    //         'topic_inspection_id' => 'nullable|exists:toolbox_topics,id',
    //         'evaluation' => 'required|in:good,poor,nonconformance,clientcomplaint',
    //         'description' => 'nullable|string',
    //         'inspection_date' => 'required|date',
    //         'location' => 'nullable|string|max:255',
    //         'inspectee_id' => 'nullable|exists:subcon_staff,id',
    //         'photos' => 'nullable|array',
    //         'photos.*' => 'mimes:jpg,jpeg,png|max:10240',
    //     ]);

    //     $photoPaths = [];
    //     if ($request->hasFile('photos')) {
    //         foreach ($request->file('photos') as $photo) {
    //             $photoPaths[] = $photo->store('inspections', 'public');
    //         }
    //     }

    //     Inspection::create([
    //         'project_id' => $validated['project_id'],
    //         'company_id' => $staff->company_id,
    //         'inspection_by' => $staff->id,
    //         'topic_inspection_id' => $validated['topic_inspection_id'],
    //         'evaluation' => $validated['evaluation'],
    //         'description' => $validated['description'],
    //         'photo' => $photoPaths,
    //         'subcon_company_id' => $validated['subcon_company_id'],
    //         'inspectee_id' => $validated['inspectee_id'] ?? null,
    //         'inspection_date' => $validated['inspection_date'],
    //         'location' => $validated['location'],
    //     ]);

    //     return redirect()->route('inspector.inspections')->with('success', 'Inspection created successfully');
    // }

    /**
     * Show inspection details
     */
    // public function showInspection($id)
    // {
    //     $inspection = Inspection::with([
    //         'project',
    //         'subconCompany',
    //         'topic',
    //         'inspector',
    //     ])->findOrFail($id);

    //     $inspectee = null;
    //     if ($inspection->inspectee_id) {
    //         $inspectee = SubconStaff::find($inspection->inspectee_id);
    //     }

    //     return Inertia::render('Inspector/InspectionDetails', [
    //         'inspection' => $inspection,
    //         'inspectee' => $inspectee,
    //         'user' => Auth::user(),
    //     ]);
    // }

    /**
     * Show edit inspection form
     */
    public function editInspection($id)
    {
        $inspection = Inspection::findOrFail($id);
        $this->authorizeRecordChange($inspection);

        $projects = $this->manageProjects($inspection->project_id);
        $subconCompanies = SubconCompany::where('status', 'active')->get();
        $categories = \App\Models\InspectionCategory::catalogue();
        $evaluations = Inspection::$evaluationOptions;

        return Inertia::render('Inspector/EditInspection', $this->manageContext('inspection', $inspection->id) + [
            'inspection' => array_replace(
                $inspection->load('topic:id,inspection_category_id,name')->toArray(),
                ['photo' => json_encode(UploadedAssets::photoUrls($inspection->photo))]
            ),
            'projects' => $projects,
            'subconCompanies' => $subconCompanies,
            'categories' => $categories,
            'evaluations' => $evaluations,
            'user' => Auth::user(),
        ]);
    }

    /**
     * Update inspection
     */
    public function updateInspection(Request $request, $id)
    {
        $inspection = Inspection::findOrFail($id);
        $this->authorizeRecordChange($inspection);

        $existingPhotos = json_decode((string) $inspection->photo, true);
        $existingPhotos = is_array($existingPhotos) ? $existingPhotos : array_filter([$inspection->photo]);

        $validated = $request->validate([
            'project_id' => 'required|exists:projects,id',
            'subcon_company_id' => 'nullable|exists:subcon_company,id',
            'topic_inspection_id' => 'nullable|exists:toolbox_topic,id',
            'evaluation' => ['sometimes', 'required', \Illuminate\Validation\Rule::in([$inspection->evaluation])],
            'description' => [\Illuminate\Validation\Rule::requiredIf($inspection->evaluation !== 'good'), 'nullable', 'string', 'max:255'],
            'inspection_date' => 'required|date',
            'location' => 'nullable|string|max:50',
            'inspectee_id' => 'nullable|exists:subcon_staff,id',
            'photos' => [\Illuminate\Validation\Rule::requiredIf($inspection->evaluation !== 'good' && count($existingPhotos) === 0), 'array'],
            'photos.*' => 'mimes:jpg,jpeg,png|max:10240',
        ], ['evaluation.in' => 'The evaluation cannot be changed after the inspection is created.']);

        unset($validated['photos'], $validated['evaluation']);

        $this->assertMayUseProject((int) $validated['project_id'], (int) $inspection->project_id);
        if (!empty($validated['subcon_company_id'])
            && (int) $validated['subcon_company_id'] !== (int) $inspection->subcon_company_id) {
            $onProject = DB::table('project_assign')->where('entity_type', 'compsub')
                ->where('project_id', $validated['project_id'])->where('entity_id', $validated['subcon_company_id'])->exists();
            if (!$onProject) {
                throw \Illuminate\Validation\ValidationException::withMessages(['subcon_company_id' => 'This contractor is not assigned to the selected project.']);
            }
        }

        // Append any newly uploaded photos to the existing list
        if ($request->hasFile('photos')) {
            $existing = json_decode((string) $inspection->photo, true);
            $existing = is_array($existing) ? $existing : array_filter([$inspection->photo]);
            foreach ($request->file('photos') as $photo) {
                $existing[] = UploadedAssets::store($photo, 'inspections/evidence');
            }
            $validated['photo'] = json_encode(array_values($existing), JSON_THROW_ON_ERROR);
        }

        // a returned inspection stays returned until the inspector sends the visit back (resubmitVisit);
        // the admin has no send-back step, so for the admin a correction goes straight back into the queue
        if ($inspection->status === Inspection::STATUS_REJECTED && $this->isCompanyAdmin()) {
            $validated['status'] = Inspection::STATUS_PENDING;
        }

        $inspection->update($validated);

        return redirect($this->afterEditUrl('inspection', $inspection))->with('success', 'Inspection updated successfully');
    }

    /** The project a record is moved to must be one the user may work on (unchanged projects always pass). */
    private function assertMayUseProject(int $projectId, int $currentProjectId): void
    {
        if ($projectId === $currentProjectId) {
            return;
        }
        if ($this->isCompanyAdmin()) {
            abort_unless(Project::where('id', $projectId)->where('company_id', Auth::user()->company_id)->exists(), 403, 'This project does not belong to your company.');

            return;
        }
        $staff = CompanyStaff::where('user_id', Auth::id())->first();
        abort_unless($staff && $this->assignedProjectIds($staff)->contains($projectId), 403, 'You are not assigned to this project.');
    }

    /**
     * Delete inspection
     */
    public function destroyInspection($id)
    {
        $inspection = Inspection::findOrFail($id);
        $this->authorizeRecordChange($inspection, deleting: true);
        $done = $this->manageContext('inspection', $inspection->id)['endpoints']['done'];
        DB::transaction(function () use ($inspection) {
            // the NC / CC case opened by this inspection is deleted with it (Inspection::deleting)
            $inspection->delete();
        });

        return redirect($done)->with('success', 'Inspection deleted successfully');
    }

    // ==================== TOOLBOX TALK METHODS ====================

    /**
     * Show toolbox talks list page
     */
    public function toolboxTalks(Request $request)
    {
        $user = Auth::user();
        $staff = CompanyStaff::where('user_id', $user->id)->first();

        if (!$staff) {
            return redirect()->back()->with('error', 'Staff record not found');
        }

        $assignedProjectIds = ProjectAssign::where('entity_type', 'staff')
            ->where('entity_id', $staff->id)
            ->pluck('project_id');

        $query = ToolboxTalks::with(['project', 'CompanyStaff', 'categories:id,name', 'topics' => function ($query) {
            $query->select('toolbox_topic.id', 'toolbox_topic.name'); // legacy topics of old talks
        }])->whereIn('project_id', $assignedProjectIds);

        if ($request->project_id) {
            $query->where('project_id', $request->project_id);
        }

        if ($request->start_date) {
            $query->whereDate('inspection_date', '>=', $request->start_date);
        }

        if ($request->end_date) {
            $query->whereDate('inspection_date', '<=', $request->end_date);
        }

        $toolboxTalks = $query->orderBy('inspection_date', 'desc')->paginate(6);

        // Debug: Log the first item's topics
        \Log::info('Toolbox Talks count: ' . $toolboxTalks->count());
        if ($toolboxTalks->count() > 0) {
            \Log::info('First talk topics: ', $toolboxTalks->first()->topics->toArray());
        }

        $projects = Project::whereIn('id', $assignedProjectIds)->select('id', 'name')->get();

        return Inertia::render('Inspector/ToolboxTalks', [
            'toolboxTalks' => $toolboxTalks,
            'projects' => $projects,
            'filters' => $request->only(['project_id', 'start_date', 'end_date']),
            'user' => $user,
        ]);
    }

    public function showToolboxTalkDetail($id)
    {
        try {
            $user = Auth::user();
            $staff = CompanyStaff::where('user_id', $user->id)->first();

            if (!$staff) {
                return redirect()->back()->with('error', 'Staff record not found');
            }

            $assignedProjectIds = ProjectAssign::where('entity_type', 'staff')
                ->where('entity_id', $staff->id)
                ->pluck('project_id');

            $toolboxTalk = ToolboxTalks::with(['project', 'CompanyStaff', 'categories:id,name', 'attendees:id,name,role,company_id', 'verifier:id,name', 'approver:id,name'])
                ->whereIn('project_id', $assignedProjectIds)
                ->findOrFail($id);

            return Inertia::render('Inspector/ShowToolboxTalk', [
                'talk' => \App\Support\DetailRows::toolbox($toolboxTalk),
                'can_edit' => $this->canEdit($toolboxTalk),
                'user' => $user,
            ]);
        } catch (\Exception $e) {
            \Log::error('Error showing toolbox talk: ' . $e->getMessage());
            return redirect()->route('inspector.toolbox-talks')
                ->with('error', 'Toolbox Talk not found');
        }
    }

    /**
     * Show create toolbox talk form
     */
    public function createToolboxTalk()
    {
        // Get the logged-in user
        $user = Auth::user();

        // Find the staff record for this user
        $staff = CompanyStaff::where('user_id', $user->id)->first();

        if (!$staff) {
            return redirect()->back()->with('error', 'Staff record not found.');
        }




        // Get only projects that are assigned to this staff and are active
        $projects = ProjectAssign::where('entity_type', 'staff')
            ->with('project')
            ->where('entity_id', $staff->id)
            ->get();

        // dd($projects);

        // Get all topics for the form
        $topics = ToolboxTopic::all();

        // dd($topics);

        return inertia('Inspector/CreateToolboxTalk', [
            'projects' => $projects,
            'categories' => \App\Models\ToolboxCategory::options(),
            'staffByProject' => \App\Support\ToolboxAttendees::byProject($projects->pluck('project_id'), $user->company_id),
            'user' => $user,
        ]);
    }

    /**
     * Store new toolbox talk
     */
    public function storeToolboxTalk(Request $request)
    {
        try {
            \Log::info('=== STARTING TOOLBOX TALK CREATION ===');
            \Log::info('Request data:', $request->all());

            $user = Auth::user();
            $staff = CompanyStaff::where('user_id', $user->id)->firstOrFail();

            \Log::info('Staff found: ', ['id' => $staff->id, 'name' => $staff->name]);

            // Validate
            $rules = [
                'project_id' => 'required|exists:projects,id',
                'is_conducted' => 'required|boolean',
                'inspection_date' => 'required|date',
            ];

            // attendance + Safety Passport sampling are recorded even when the talk was not conducted
            $rules['attendees'] = 'required|array|min:1';
            $rules['attendees.*'] = 'integer';
            $rules['sp_not_registered'] = 'nullable|integer|min:0|max:100000';

            if ($request->is_conducted == 1) {
                $rules['conducted'] = 'nullable|string|max:255';
                $rules['attendees'] = 'required|array|min:1';
                $rules['categories'] = 'required|array|min:1';
                $rules['categories.*'] = 'integer|exists:toolbox_categories,id';
                $rules['img_group'] = 'nullable|mimes:jpg,jpeg,png|max:10240';
                $rules['img_attendance'] = 'nullable|mimes:jpg,jpeg,png|max:10240';
            }

            $validated = $request->validate($rules, [
                'attendees.required' => 'Select at least one person for Safety Passport sampling.',
                'attendees.min' => 'Select at least one person for Safety Passport sampling.',
            ]);

            \Log::info('Validation passed', $validated);

            // Convert inspection_date
            $inspectionDate = date('Y-m-d', strtotime($validated['inspection_date']));

            // Prepare data
            $conductedValue = $request->is_conducted == 1 ? 'yes' : 'no';
            // Attendance comes from the ticked subcontractor staff - nobody types a number
            $attendeeIds = !empty($validated['attendees'])
                ? \App\Support\ToolboxAttendees::validIds((int) $validated['project_id'], $validated['attendees'], $user->company_id)
                : [];

            if ($request->is_conducted == 1 && count($attendeeIds) === 0) {
                return redirect()->back()->withErrors(['attendees' => 'Select at least one staff member who attended.'])->withInput();
            }

            $totalAttended = count($attendeeIds);

            // Safety Passport sampling only for a talk that was NOT conducted;
            // workers sampled = the staff ticked as present.
            $spSampled = null;
            $spNotRegistered = null;
            if ($request->is_conducted != 1 && $totalAttended > 0) {
                $spSampled = $totalAttended;
                $spNotRegistered = (int) ($validated['sp_not_registered'] ?? 0);

                if ($spNotRegistered > $spSampled) {
                    return redirect()->back()
                        ->withErrors(['sp_not_registered' => "Cannot be more than the {$spSampled} worker(s) sampled."])
                        ->withInput();
                }
            }

            // Handle file uploads
            $imgGroupPath = null;
            $imgAttendancePath = null;

            if ($request->is_conducted == 1) {
                if ($request->hasFile('img_group')) {
                    $imgGroupPath = UploadedAssets::store($request->file('img_group'), 'toolbox-talks/group');
                    \Log::info('Group photo saved: ' . $imgGroupPath);
                }
                if ($request->hasFile('img_attendance')) {
                    $imgAttendancePath = UploadedAssets::store($request->file('img_attendance'), 'toolbox-talks/attendance');
                    \Log::info('Attendance photo saved: ' . $imgAttendancePath);
                }
            }

            // Create the record
            $insertData = [
                'project_id' => (int)$validated['project_id'],
                'conducted' => $conductedValue,
                'inspection_by' => $staff->id,
                'total_attended' => $totalAttended,
                'sp_sampled' => $spSampled,
                'sp_not_registered' => $spNotRegistered,
                'inspection_date' => $inspectionDate,
                'img_group' => $imgGroupPath,
                'img_attendance' => $imgAttendancePath,
            ];

            \Log::info('Attempting to insert:', $insertData);

            // Safety Passport sampling per subcontractor (validated before anything is saved)
            $spPlan = \App\Support\ToolboxSp::plan($attendeeIds, $request->input('sp'), $request->filled('sp_not_registered') ? (int) $request->input('sp_not_registered') : null);

            $toolboxTalk = ToolboxTalks::create($insertData);

            \Log::info('ToolboxTalk created with ID: ' . $toolboxTalk->id);

            // Attach the selected toolbox categories if conducted is YES
            if ($request->is_conducted == 1 && !empty($validated['categories'])) {
                $toolboxTalk->categories()->sync($validated['categories']);
            }

            if ($attendeeIds) {
                \App\Support\ToolboxAttendees::sync($toolboxTalk, $attendeeIds);
            }
            \App\Support\ToolboxSp::persist($toolboxTalk, $spPlan);

            \Log::info('=== TOOLBOX TALK CREATED SUCCESSFULLY ===');

            return redirect()->route('inspector.toolbox-talks')
                ->with('success', 'Toolbox Talk created successfully');
        } catch (\Illuminate\Validation\ValidationException $e) {
            \Log::error('Validation failed: ', $e->errors());
            return redirect()->back()
                ->withErrors($e->errors())
                ->withInput();
        } catch (\Exception $e) {
            \Log::error('Error creating toolbox talk: ' . $e->getMessage());
            \Log::error('Stack trace: ' . $e->getTraceAsString());

            return redirect()->back()
                ->with('error', 'Failed to create Toolbox Talk: ' . $e->getMessage())
                ->withInput();
        }
    }
    /**
     * Show toolbox talk details
     */
    public function showToolboxTalk($id)
    {
        return $this->showToolboxTalkDetail($id);
    }

    /**
     * Show edit toolbox talk form
     */
    public function editToolboxTalk($id)
    {
        $toolboxTalk = ToolboxTalks::with('topics')->findOrFail($id);
        $this->authorizeRecordChange($toolboxTalk);

        $projects = $this->manageProjects($toolboxTalk->project_id);

        $toolboxTalk->load(['attendees:id', 'categories:id,name']);

        return Inertia::render('Inspector/EditToolboxTalk', $this->manageContext('talk', $toolboxTalk->id) + [
            'toolboxTalk' => array_replace($toolboxTalk->toArray(), [
                'img_group' => UploadedAssets::url($toolboxTalk->img_group),
                'img_attendance' => UploadedAssets::url($toolboxTalk->img_attendance),
            ]),
            'attendeeIds' => $toolboxTalk->attendees->pluck('id')->values(),
            'spByCompany' => (object) \App\Support\ToolboxSp::forTalk($toolboxTalk->id),
            'projects' => $projects,
            'categories' => \App\Models\ToolboxCategory::options(),
            'staffByProject' => \App\Support\ToolboxAttendees::byProject($projects->pluck('id'), Auth::user()->company_id),
            'user' => Auth::user(),
        ]);
    }

    /**
     * Update toolbox talk
     */
    public function updateToolboxTalk(Request $request, $id)
    {
        $toolboxTalk = ToolboxTalks::findOrFail($id);
        $this->authorizeRecordChange($toolboxTalk);

        $conducted = (int) $request->input('is_conducted', 1) === 1;

        $rules = [
            'project_id' => 'required|exists:projects,id',
            'inspection_date' => 'required|date',
            'attendees' => 'required|array|min:1',
            'attendees.*' => 'integer',
            'sp_not_registered' => 'nullable|integer|min:0|max:100000',
        ];

        if ($conducted) {
            $rules['attendees'] = 'required|array|min:1';
            $rules['categories'] = 'required|array|min:1';
            $rules['categories.*'] = 'integer|exists:toolbox_categories,id';
            $rules['img_group'] = 'nullable|mimes:jpg,jpeg,png|max:10240';
            $rules['img_attendance'] = 'nullable|mimes:jpg,jpeg,png|max:10240';
        }

        $validated = $request->validate($rules, [
            'attendees.required' => 'Select at least one person for Safety Passport sampling.',
            'attendees.min' => 'Select at least one person for Safety Passport sampling.',
        ]);

        $this->assertMayUseProject((int) $validated['project_id'], (int) $toolboxTalk->project_id);

        $attendeeIds = !empty($validated['attendees'])
            ? \App\Support\ToolboxAttendees::validIds((int) $validated['project_id'], $validated['attendees'], Auth::user()->company_id)
            : [];

        if ($conducted && count($attendeeIds) === 0) {
            return back()->withErrors(['attendees' => 'Select at least one staff member who attended.']);
        }

        // Safety Passport sampling only for a talk that was NOT conducted
        $spSampled = null;
        $spNotRegistered = null;
        if (!$conducted && count($attendeeIds) > 0) {
            $spSampled = count($attendeeIds);
            $spNotRegistered = (int) ($validated['sp_not_registered'] ?? 0);

            if ($spNotRegistered > $spSampled) {
                return back()->withErrors(['sp_not_registered' => "Cannot be more than the {$spSampled} worker(s) sampled."]);
            }
        }

        $data = [
            'project_id' => $validated['project_id'],
            'inspection_date' => date('Y-m-d', strtotime($validated['inspection_date'])),
            'conducted' => $conducted ? 'yes' : 'no',
            'total_attended' => count($attendeeIds),
            'sp_sampled' => $spSampled,
            'sp_not_registered' => $spNotRegistered,
        ];

        if ($conducted) {
            if ($request->hasFile('img_group')) {
                $data['img_group'] = UploadedAssets::store($request->file('img_group'), 'toolbox-talks/group');
            }
            if ($request->hasFile('img_attendance')) {
                $data['img_attendance'] = UploadedAssets::store($request->file('img_attendance'), 'toolbox-talks/attendance');
            }
        }

        // a returned talk stays returned until the inspector sends the visit back (resubmitVisit);
        // the admin has no send-back step, so for the admin a correction goes straight back into the queue
        if ($toolboxTalk->status === 'rejected' && $this->isCompanyAdmin()) {
            $data['status'] = 'pending_verification';
        }

        $spPlan = \App\Support\ToolboxSp::plan($attendeeIds, $request->input('sp'), $request->filled('sp_not_registered') ? (int) $request->input('sp_not_registered') : null);

        $toolboxTalk->update($data);
        $toolboxTalk->categories()->sync($conducted ? $validated['categories'] : []);
        \App\Support\ToolboxAttendees::sync($toolboxTalk, $attendeeIds);
        \App\Support\ToolboxSp::persist($toolboxTalk, $spPlan);

        return redirect($this->afterEditUrl('talk', $toolboxTalk))->with('success', 'Toolbox Talk updated successfully');
    }

    /** After a save the inspector lands on the visit page (to send it back); the admin on the list. */
    private function afterEditUrl(string $kind, $record): string
    {
        if ($this->isCompanyAdmin()) {
            return $this->manageContext($kind, $record->id)['endpoints']['done'];
        }
        $key = $kind === 'talk'
            ? 'talk-' . $record->id
            : ($record->toolbox_talk_id ? 'talk-' . $record->toolbox_talk_id : 'insp-' . $record->id);

        return '/inspector/visits/' . $key;
    }

    /**
     * The inspector has finished correcting a returned visit: every returned item of it goes
     * back into the verification queue.
     */
    public function resubmitVisit(string $key)
    {
        $staff = CompanyStaff::where('user_id', Auth::id())->firstOrFail();

        if (str_starts_with($key, 'talk-')) {
            $talk = ToolboxTalks::findOrFail((int) substr($key, 5));
            $items = Inspection::where('toolbox_talk_id', $talk->id)->get()->push($talk);
        } else {
            $items = collect([Inspection::findOrFail((int) substr($key, 5))]);
        }

        // only what the inspector recorded themself and that is currently returned
        $mine = $items->filter(fn ($r) => (int) $r->inspection_by === (int) $staff->id && ($r->status === 'rejected'));
        abort_if($mine->isEmpty(), 422, 'Nothing in this visit is waiting to be sent back.');

        foreach ($mine as $record) {
            abort_unless(Project::where('id', $record->project_id)->where('company_id', Auth::user()->company_id)->exists(), 403);
            $record->update(['status' => Inspection::STATUS_PENDING, 'review_comment' => null]);
        }

        return redirect('/inspector/visits/' . $key)->with('success', 'Sent back to the reviewer for verification.');
    }

    /**
     * Delete toolbox talk
     */
    public function destroyToolboxTalk($id)
    {
        $toolboxTalk = ToolboxTalks::findOrFail($id);
        $this->authorizeRecordChange($toolboxTalk, deleting: true);
        $done = $this->manageContext('talk', $toolboxTalk->id)['endpoints']['done'];

        DB::transaction(function () use ($toolboxTalk) {
            $toolboxTalk->topics()->detach();
            $toolboxTalk->categories()->detach();
            $toolboxTalk->attendees()->detach();
            DB::table('toolbox_talk_sp')->where('toolbox_talk_id', $toolboxTalk->id)->delete();
            // inspections of the same visit stay, as stand-alone inspections
            Inspection::where('toolbox_talk_id', $toolboxTalk->id)->update(['toolbox_talk_id' => null]);
            $toolboxTalk->delete();
        });

        return redirect($done)->with('success', 'Toolbox Talk deleted successfully');
    }

    // ==================== PROJECT METHODS ====================

    /**
     * Get projects list
     */
    /** Site visits on the inspector's projects: toolbox talk + inspections together, with review status. */
    public function visits()
    {
        $user = Auth::user();
        $staff = CompanyStaff::where('user_id', $user->id)->first();

        // every visit on the projects the inspector is assigned to; only their own can be edited
        return Inertia::render('Inspector/Visits', [
            'visits' => $staff ? \App\Support\VisitFeed::collect($user->company_id, $this->assignedProjectIds($staff)) : [],
            'me' => $staff?->id,
            'user' => $user,
        ]);
    }

    /**
     * An inspector may change only their own inspections / toolbox talks, and only
     * while they are still waiting for verification or were returned to them.
     */
    private function authorizeRecordChange($record, bool $deleting = false): void
    {
        if ($this->isCompanyAdmin()) {
            // Company admins may manage records belonging to their own company.
            $projectId = $record->project_id ?? null;
            abort_unless(
                $projectId && Project::where('id', $projectId)->where('company_id', Auth::user()->company_id)->exists(),
                403,
                'This record does not belong to your company.'
            );
            abort_if(!$deleting && $record->status === Inspection::STATUS_APPROVED, 403, 'Approved records cannot be edited.');

            return;
        }

        $staff = CompanyStaff::where('user_id', Auth::id())->first();
        abort_unless($staff && (int) $record->inspection_by === (int) $staff->id, 403, 'You can only edit your own records.');
        abort_unless($this->stillEditable($record), 403, 'This record is already verified or approved and can no longer be changed.');
    }

    private function isCompanyAdmin(): bool
    {
        return (int) Auth::user()->role_id === UserRole::CompanyAdmin->value;
    }

    /** Where the edit / delete pages send the user afterwards, and the endpoints they post to. */
    private function manageContext(string $kind, $id): array
    {
        if ($this->isCompanyAdmin()) {
            $base = $kind === 'talk' ? '/site-visits/toolbox-talks/' : '/site-visits/inspections/';

            return ['portal' => 'admin', 'endpoints' => ['update' => $base . $id, 'done' => '/inspection']];
        }
        $base = $kind === 'talk' ? '/inspector/toolbox-talks/' : '/inspector/inspections/';

        return ['portal' => 'inspector', 'endpoints' => ['update' => $base . $id, 'done' => $kind === 'talk' ? '/inspector/toolbox-talks' : '/inspector/inspections']];
    }

    /** Projects the user may move a record to: every project of the company for the admin, else the assigned ones. */
    private function manageProjects($currentProjectId = null)
    {
        $user = Auth::user();
        if ($this->isCompanyAdmin()) {
            $list = $this->visitProjects(null, true, $user->company_id);
        } else {
            $staff = CompanyStaff::where('user_id', $user->id)->first();
            $list = $this->visitProjects($staff);
        }

        // the project the record is on now stays selectable even if it has since been made inactive
        if ($currentProjectId && !$list->contains('id', (int) $currentProjectId)) {
            $current = Project::find($currentProjectId);
            if ($current) {
                $current->subcon_companies = SubconCompany::whereIn('id', DB::table('project_assign')
                    ->where('entity_type', 'compsub')->where('project_id', $current->id)->pluck('entity_id'))
                    ->orderBy('name')->select('id', 'name', 'status')->get();
                $list->push($current);
            }
        }

        return $list;
    }

    private function stillEditable($record): bool
    {
        return in_array($record->status ?: Inspection::STATUS_PENDING, [Inspection::STATUS_PENDING, Inspection::STATUS_REJECTED], true);
    }

    private function canEdit($record): bool
    {
        $staffId = CompanyStaff::where('user_id', Auth::id())->value('id');

        return $staffId && (int) $record->inspection_by === (int) $staffId && $this->stillEditable($record);
    }

    /** A site visit on one of the inspector's projects: toolbox talk, inspections and review progress. */
    public function showVisit(string $key)
    {
        $user = Auth::user();
        $staff = CompanyStaff::where('user_id', $user->id)->first();
        abort_unless($staff, 404);

        $visit = \App\Support\VisitFeed::collect($user->company_id, $this->assignedProjectIds($staff))->firstWhere('key', $key);
        abort_unless($visit, 404);

        return Inertia::render('Inspector/VisitShow', [
            'visit' => $visit,
            'me' => $staff->id,
            'user' => $user,
        ]);
    }

    private function assignedProjectIds(CompanyStaff $staff)
    {
        return ProjectAssign::where('entity_type', 'staff')->where('entity_id', $staff->id)->pluck('project_id');
    }

    /**
     * Daily attendance ticked by the subcontractor leaders - read only for inspectors.
     */
    public function attendance(Request $request)
    {
        $user = Auth::user();
        $staff = CompanyStaff::where('user_id', $user->id)->first();
        $date = $request->query('date', now()->toDateString());

        $assigned = $staff
            ? ProjectAssign::where('entity_type', 'staff')->where('entity_id', $staff->id)->pluck('project_id')
            : collect();

        $projects = Project::where('company_id', $user->company_id)
            ->when($assigned->isNotEmpty(), fn ($q) => $q->whereIn('id', $assigned))
            ->orderBy('name')
            ->get(['id', 'name']);

        $rows = \Illuminate\Support\Facades\DB::table('manhour_attendances as a')
            ->join('subcon_staff as st', 'st.id', '=', 'a.subcon_staff_id')
            ->join('subcon_company as c', 'c.id', '=', 'a.subcon_company_id')
            ->whereIn('a.project_id', $projects->pluck('id'))
            ->where('a.work_date', $date)
            ->orderBy('c.name')->orderBy('st.name')
            ->get(['a.project_id', 'a.subcon_company_id', 'c.name as subcon', 'st.id as staff_id', 'st.name as staff', 'st.role', 'a.hours']);

        // series code of each day's attendance entry (project + subcontractor)
        $codes = \App\Models\Manhour::whereIn('project_id', $projects->pluck('id'))
            ->where('work_date', $date)
            ->get(['project_id', 'subcon_company_id', 'code'])
            ->mapWithKeys(fn ($m) => [$m->project_id . ':' . $m->subcon_company_id => $m->code]);

        $groups = $projects->map(fn ($p) => [
            'project_id' => $p->id,
            'project' => $p->name,
            'subcons' => $rows->where('project_id', $p->id)->groupBy('subcon_company_id')->map(fn ($g, $subconId) => [
                'series_code' => $codes[$p->id . ':' . $subconId] ?? null,
                'name' => $g->first()->subcon,
                'workers' => $g->count(),
                'manhours' => (float) $g->sum('hours'),
                'staff' => $g->map(fn ($r) => ['id' => $r->staff_id, 'name' => $r->staff, 'role' => $r->role])->values(),
            ])->values(),
        ])->values();

        return Inertia::render('Inspector/Attendance', [
            'date' => $date,
            'groups' => $groups,
            'user' => $user,
        ]);
    }

    public function projects(Request $request)
    {
        $user = Auth::user();
        $staff = CompanyStaff::where('user_id', $user->id)->first();

        if (!$staff) {
            return redirect()->back()->with('error', 'Staff record not found');
        }

        $assignedProjectIds = ProjectAssign::where('entity_type', 'staff')
            ->where('entity_id', $staff->id)
            ->pluck('project_id');

        $query = Project::whereIn('id', $assignedProjectIds)
            ->withCount(['inspections', 'toolboxTalks'])
            ->withCount([
                'inspections as open_issue_count' => fn ($q) => $q->whereIn('evaluation', ['nonconformance', 'clientcomplaint']),
            ]);

        if ($request->search) {
            $query->where('name', 'like', "%{$request->search}%");
        }

        if ($request->status) {
            $query->where('status', $request->status);
        }

        $myRoles = ProjectAssign::where('entity_type', 'staff')
            ->where('entity_id', $staff->id)
            ->pluck('role_assignment', 'project_id');

        $statusCounts = Project::whereIn('id', $assignedProjectIds)
            ->select('status', DB::raw('count(*) as total'))
            ->groupBy('status')
            ->pluck('total', 'status');

        $projects = $query->orderBy('created_at', 'desc')->paginate(15);
        $projects->getCollection()->transform(function ($project) use ($myRoles) {
            $project->my_role = $myRoles[$project->id] ?? null;
            return $project;
        });

        return Inertia::render('Inspector/Projects', [
            'projects' => $projects,
            'statusCounts' => $statusCounts,
            'filters' => $request->only(['search', 'status']),
            'user' => $user,
        ]);
    }

    /**
     * Show project details
     */
    public function showProject($id)
    {
        $user = Auth::user();
        $staff = CompanyStaff::where('user_id', $user->id)->first();

        // Only projects assigned to this inspector
        $isAssigned = $staff && ProjectAssign::where('entity_type', 'staff')
            ->where('entity_id', $staff->id)
            ->where('project_id', $id)
            ->exists();

        if (!$isAssigned) {
            return redirect()->route('inspector.projects')->with('error', 'Project not found');
        }

        $project = Project::findOrFail($id);
        // raw rows: the ProjectAssign model rewrites entity_type to class names
        $assigns = DB::table('project_assign')->where('project_id', $id)->get();

        // Main company team (inspectors / site staff)
        $staffAssign = $assigns->where('entity_type', 'staff');
        $team = CompanyStaff::whereIn('id', $staffAssign->pluck('entity_id'))->get()
            ->map(fn ($m) => [
                'id' => $m->id,
                'name' => $m->name,
                'email' => $m->email,
                'contact' => $m->contact,
                'role' => optional($staffAssign->firstWhere('entity_id', $m->id))->role_assignment,
                'is_me' => $m->id === $staff->id,
            ])->values();

        // Subcontractor companies assigned to the project
        $compAssign = $assigns->where('entity_type', 'compsub');
        $subStaffAssign = $assigns->where('entity_type', 'subcon');
        $subStaffAll = SubconStaff::whereIn('id', $subStaffAssign->pluck('entity_id'))->get();

        $inspectionCounts = Inspection::where('project_id', $id)
            ->select('subcon_company_id', DB::raw('count(*) as total'))
            ->groupBy('subcon_company_id')
            ->pluck('total', 'subcon_company_id');

        $subcons = SubconCompany::whereIn('id', $compAssign->pluck('entity_id'))->get()
            ->map(fn ($c) => [
                'id' => $c->id,
                'name' => $c->name,
                'email' => $c->email,
                'contact' => $c->contact,
                'status' => $c->status,
                'scope' => optional($compAssign->firstWhere('entity_id', $c->id))->role_assignment,
                'inspections' => (int) ($inspectionCounts[$c->id] ?? 0),
                'staff' => $subStaffAll->where('company_id', $c->id)->map(fn ($st) => [
                    'id' => $st->id,
                    'name' => $st->name,
                    'role' => optional($subStaffAssign->firstWhere('entity_id', $st->id))->role_assignment ?: $st->role,
                    'contact' => $st->contact,
                ])->values(),
            ])->values();

        $inspections = Inspection::with(['subconCompany', 'topic'])
            ->where('project_id', $id)
            ->orderBy('inspection_date', 'desc')
            ->get();

        $evaluation = [];
        foreach (['good', 'poor', 'nonconformance', 'clientcomplaint'] as $ev) {
            $evaluation[$ev] = $inspections->where('evaluation', $ev)->count();
        }

        $recentInspections = $inspections->take(8)->map(fn ($i) => [
            'id' => $i->id,
            'subcon_name' => $i->subconCompany->name ?? 'Main Company',
            'topic' => $i->topic->name ?? 'N/A',
            'evaluation' => $i->evaluation,
            'inspection_date' => $i->inspection_date ? $i->inspection_date->format('Y-m-d') : null,
            'location' => $i->location,
        ])->values();

        $talks = ToolboxTalks::with('CompanyStaff')
            ->where('project_id', $id)
            ->orderBy('inspection_date', 'desc')
            ->get();

        $recentTalks = $talks->take(5)->map(fn ($t) => [
            'id' => $t->id,
            'conducted' => $t->conducted,
            'total_attended' => $t->total_attended,
            'conducted_by' => $t->CompanyStaff->name ?? null,
            'inspection_date' => $t->inspection_date ? $t->inspection_date->format('Y-m-d') : null,
        ])->values();

        // same data as the manager's project page, so both are laid out alike
        $workersToday = \App\Models\Manhour::where('project_id', $id)->where('work_date', now()->toDateString())
            ->pluck('worker_count', 'subcon_company_id');
        $subconRows = $subcons->map(fn ($c) => [
            'id' => $c['id'],
            'name' => $c['name'],
            'contact' => $c['contact'],
            'status' => $c['status'],
            'scope' => $c['scope'],
            'staff' => $c['staff']->count(),
            'present_today' => (int) ($workersToday[$c['id']] ?? 0),
            'inspections' => $c['inspections'],
        ])->values();

        $visits = \App\Support\VisitFeed::collect($project->company_id, [$project->id])->values();
        $cases = \App\Support\CaseFeed::collect(fn ($q) => $q->whereHas('inspection', fn ($i) => $i->where('project_id', $project->id)))->values();
        $manhours = \App\Models\Manhour::where('project_id', $id)
            ->selectRaw('count(distinct work_date) as days, coalesce(sum(worker_count * working_hours), 0) as total')->first();

        return Inertia::render('Inspector/ProjectDetails', [
            'project' => [
                'id' => $project->id,
                'name' => $project->name,
                'location' => $project->location,
                'status' => $project->status,
                'start_date' => $project->start_date,
                'end_date' => $project->end_date,
            ],
            'myRole' => optional($staffAssign->firstWhere('entity_id', $staff->id))->role_assignment,
            'stats' => [
                'inspections' => $inspections->count(),
                'visits' => $visits->count(),
                'open_cases' => $cases->where('state', '!=', 'closed')->count(),
                'manhours' => round((float) $manhours->total, 2),
                'work_days' => (int) $manhours->days,
            ],
            'evaluation' => $evaluation,
            'team' => $team,
            'subcons' => $subconRows,
            'visits' => $visits,
            'cases' => $cases,
            'user' => $user,
        ]);
    }
    // ==================== SUB CONTRACTOR METHODS ====================

    /**
     * Get subcon companies list
     */
    public function subconCompanies(Request $request)
    {
        $query = SubconCompany::withCount('subconStaff')
            ->when(Auth::user()->company_id, fn ($q, $companyId) => $q->where('company_id', $companyId));

        if ($request->search) {
            $query->where('name', 'like', "%{$request->search}%");
        }

        if ($request->status) {
            $query->where('status', $request->status);
        }

        $companies = $query->orderBy('name')->paginate(15);

        return Inertia::render('Inspector/SubconCompanies', [
            'companies' => $companies,
            'filters' => $request->only(['search', 'status']),
            'user' => Auth::user(),
        ]);
    }

    /**
     * Show subcon company details
     */
    public function showSubconCompany($id)
    {
        $company = \App\Support\SubconDetail::find($id, Auth::user()->company_id);
        $detail = \App\Support\SubconDetail::for($company);
        $company->load(['projects', 'assignments']);

        $inspections = Inspection::with(['project', 'topic'])
            ->where('subcon_company_id', $id)
            ->orderBy('inspection_date', 'desc')
            ->limit(10)
            ->get();

        $stats = [
            'total_staff' => $company->subconStaff->count(),
            'active_projects' => $company->projects->where('status', 'active')->count(),
            'total_inspections' => Inspection::where('subcon_company_id', $id)->count(),
            'nonconformance_count' => Inspection::where('subcon_company_id', $id)
                ->where('evaluation', 'nonconformance')->count(),
        ];

        return Inertia::render('Inspector/SubconCompanyDetails', [
            'company' => $company,
            'inspections' => $inspections,
            'stats' => $stats,
            'user' => Auth::user(),
        ] + $detail);
    }
}
