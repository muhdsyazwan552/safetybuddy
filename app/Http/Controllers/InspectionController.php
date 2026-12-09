<?php

namespace App\Http\Controllers;

use App\Support\UploadedAssets;
use App\Support\InspectionApproval;
use App\Models\Inspection;
use App\Models\Incident;
use App\Models\Company;
use App\Models\CompanyStaff;
use App\Models\Project;
use App\Models\SubconCompany;
use App\Models\ToolboxTopic;
use App\Models\ToolboxTalks;
use App\Models\User;
use App\Models\NoConformance;
use App\Models\ClientComplaint;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Illuminate\Support\Facades\Redirect;

class InspectionController extends Controller
{
    public function dashboard(Request $request)
    {

        $companyId = Auth::user()->company_id;

        $selectedProjectId = $request->get('project_id');

        logger('Selected Project ID:', ['project_id' => $selectedProjectId]);


        // Everything on this dashboard is scoped to the logged-in company.
        $companyProjects = Project::where('company_id', $companyId);
        $projectIds = (clone $companyProjects)->pluck('id');


        $inspections = Inspection::with(['project', 'company', 'topic', 'inspector', 'subconCompany'])
            ->whereIn('project_id', $projectIds)
            ->latest();

        // If a project is selected, only load inspections for that project
        if ($selectedProjectId) {
            $inspections->where('project_id', $selectedProjectId);
        }

        $inspections = $inspections->get();

        $projects = Project::where('company_id', $companyId)->get();
        if ($selectedProjectId) {
            $all_companies = SubconCompany::where('company_id', $companyId)
                ->whereHas('inspections', function ($q) use ($selectedProjectId) {
                    $q->where('project_id', $selectedProjectId);
                })->get();
        } else {
            $all_companies = SubconCompany::where('company_id', $companyId)->get();
        }
        $topics = ToolboxTopic::all();

        // Generate chart data
        $executorChartData = $this->getInspectionsByExecutorData($inspections, $all_companies, $selectedProjectId);
        $projectChartData = $this->getInspectionsByProjectData($inspections, $projects);
        $findingsSummary = $this->getFindingsSummary($inspections, $projects);
        $topicChartData = $this->getInspectionsByTopicData($inspections, ToolboxTopic::all());

        $performance = \App\Models\PerformanceSetting::forCompany($companyId)->snapshot();

        return Inertia::render('Admin/Company/Safety/Dashboard_Inspection', [
            'title' => 'Inspections Management',
            'inspections' => $inspections,
            'projects' => $projects,
            'all_companies' => $all_companies,
            'topics' => $topics,
            'inspection_categories' => \App\Models\InspectionCategory::orderBy('sort_order')->get(['id', 'code', 'name']),
            'executor_chart_data' => $executorChartData, // Add this
            'project_chart_data' => $projectChartData,
            'findings_summary' => $findingsSummary,
            'topic_chart_data' => $topicChartData,
            'dashboard_cards' => $this->dashboardCards($companyId, $projectIds),
            'sp_sampling' => $this->safetyPassportSampling($companyId, $projectIds),
            'sp_rating' => [
                'gold_min' => (float) $performance['gold_min'],
                'silver_min' => (float) $performance['silver_min'],
                'show_rank' => (bool) $performance['bspr_on'],
            ],
        ]);
    }

    /** Safety Passport sample of each contractor per project and day, from the toolbox talks. */
    private function safetyPassportSampling(int $companyId, Collection $projectIds): Collection
    {
        $names = SubconCompany::where('company_id', $companyId)->pluck('name', 'id');

        return \App\Support\ReportBuilder::spByDay(ToolboxTalks::whereIn('project_id', $projectIds)->get())
            ->filter(fn ($row) => $names->has($row['subcon_id']))
            ->map(fn ($row) => $row + ['name' => $names[$row['subcon_id']]])
            ->values();
    }

    private function dashboardCards(int $companyId, Collection $projectIds): array
    {
        $today = now('Asia/Kuala_Lumpur');
        $tomorrow = $today->copy()->addDay()->toDateString();
        $weekStart = $today->copy()->startOfWeek(CarbonInterface::MONDAY);
        $weekEnd = $weekStart->copy()->endOfWeek(CarbonInterface::SUNDAY);
        $monthStart = $today->copy()->startOfMonth()->toDateString();

        $inspections = Inspection::where('company_id', $companyId)
            ->whereIn('project_id', $projectIds);

        $inspectionTotals = (clone $inspections)
            ->select('project_id')
            ->selectRaw('SUM(CASE WHEN inspection_date >= ? AND inspection_date < ? THEN 1 ELSE 0 END) AS month_total', [$monthStart, $tomorrow])
            ->selectRaw('SUM(CASE WHEN inspection_date >= ? AND inspection_date < ? THEN 1 ELSE 0 END) AS week_total', [$weekStart->toDateString(), $tomorrow])
            ->selectRaw('SUM(CASE WHEN status IS NULL OR status <> ? THEN 1 ELSE 0 END) AS incomplete_total', [Inspection::STATUS_APPROVED])
            ->selectRaw('SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) AS verified_total', [Inspection::STATUS_VERIFIED])
            ->selectRaw('SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) AS returned_total', [Inspection::STATUS_REJECTED])
            ->groupBy('project_id')
            ->get()
            ->keyBy('project_id');

        $openCases = function (string $model) use ($inspections): Collection {
            $case = new $model;
            $table = $case->getTable();
            $hasReturn = "COALESCE({$table}.return_reason, '') <> ''";
            $hasReply = "COALESCE({$table}.subcon_response, '') <> ''";

            return $case->newQuery()
                ->joinSub((clone $inspections)->select('id', 'project_id'), 'case_inspections', 'case_inspections.id', '=', "{$table}.inspection_id")
                ->where(fn ($query) => $query->where("{$table}.status", '!=', 'closed')->orWhereNull("{$table}.status"))
                ->groupBy('case_inspections.project_id')
                ->selectRaw('case_inspections.project_id, COUNT(*) AS total')
                ->selectRaw("SUM(CASE WHEN {$hasReturn} THEN 1 ELSE 0 END) AS returned_total")
                ->selectRaw("SUM(CASE WHEN NOT ({$hasReturn}) AND {$hasReply} THEN 1 ELSE 0 END) AS replied_total")
                ->get()
                ->keyBy('project_id');
        };

        $ncTotals = $openCases(NoConformance::class);
        $ccTotals = $openCases(ClientComplaint::class);
        $incidentStatus = "LOWER(REPLACE(COALESCE(status, ''), ' ', ''))";
        $incidentTotals = Incident::where('company_id', $companyId)
            ->whereIn('project_id', $projectIds)
            ->whereRaw("{$incidentStatus} <> ?", ['closed'])
            ->groupBy('project_id')
            ->selectRaw('project_id, COUNT(*) AS total')
            ->selectRaw("SUM(CASE WHEN {$incidentStatus} = ? THEN 1 ELSE 0 END) AS in_progress_total", ['inprogress'])
            ->get()
            ->keyBy('project_id');

        $byProject = $projectIds->mapWithKeys(function ($projectId) use ($inspectionTotals, $ncTotals, $ccTotals, $incidentTotals) {
            $inspection = $inspectionTotals->get($projectId);
            $nc = $ncTotals->get($projectId);
            $cc = $ccTotals->get($projectId);
            $incident = $incidentTotals->get($projectId);

            return [$projectId => [
                'month' => (int) ($inspection->month_total ?? 0),
                'week' => (int) ($inspection->week_total ?? 0),
                'incomplete' => (int) ($inspection->incomplete_total ?? 0),
                'inspection_verified' => (int) ($inspection->verified_total ?? 0),
                'inspection_returned' => (int) ($inspection->returned_total ?? 0),
                'nc' => (int) ($nc->total ?? 0),
                'cc' => (int) ($cc->total ?? 0),
                'cases_replied' => (int) ($nc->replied_total ?? 0) + (int) ($cc->replied_total ?? 0),
                'cases_returned' => (int) ($nc->returned_total ?? 0) + (int) ($cc->returned_total ?? 0),
                'incidents' => (int) ($incident->total ?? 0),
                'incidents_in_progress' => (int) ($incident->in_progress_total ?? 0),
            ]];
        });

        return [
            'week_label' => $weekStart->format('d/m').' to '.$weekEnd->format('d/m'),
            'month_label' => $today->format('M Y'),
            'all' => [
                'month' => $byProject->sum('month'),
                'week' => $byProject->sum('week'),
                'incomplete' => $byProject->sum('incomplete'),
                'inspection_verified' => $byProject->sum('inspection_verified'),
                'inspection_returned' => $byProject->sum('inspection_returned'),
                'nc' => $byProject->sum('nc'),
                'cc' => $byProject->sum('cc'),
                'cases_replied' => $byProject->sum('cases_replied'),
                'cases_returned' => $byProject->sum('cases_returned'),
                'incidents' => $byProject->sum('incidents'),
                'incidents_in_progress' => $byProject->sum('incidents_in_progress'),
            ],
            'by_project' => $byProject,
        ];
    }

    private function getInspectionsByExecutorData($inspections, $all_companies, $selectedProjectId = null)
    {
        $data = [];

        // ✅ Group by subcon_company_id not company_id
        $inspectionsBySubcon = $inspections->groupBy('subcon_company_id');

        foreach ($all_companies as $company) {
            $companyInspections = $inspectionsBySubcon->get($company->id, collect());

            if ($selectedProjectId) {
                $companyInspections = $companyInspections->where('project_id', $selectedProjectId);
            }

            $data[] = [
                'name'            => $company->name,
                'short_name'      => $company->short_name ?? $company->name,
                'count'           => $companyInspections->count(),
                'good'            => $companyInspections->where('evaluation', 'good')->count(),
                'poor'            => $companyInspections->where('evaluation', 'poor')->count(),
                'nonconformance'  => $companyInspections->where('evaluation', 'nonconformance')->count(),
                'clientcomplaint' => $companyInspections->where('evaluation', 'clientcomplaint')->count(),
                'company_id'      => $company->id, // this is now the subcon company id
                'project_ids'     => $companyInspections->pluck('project_id')->unique()->values(),
            ];
        }

        return $data;
    }

    private function getInspectionsByProjectData($inspections, $projects)
    {
        $data = [];

        foreach ($projects as $project) {
            $projectInspections = $inspections->where('project_id', $project->id);
            $inspectionCount = $projectInspections->count();

            // Count evaluations by type (including zeros)
            $evaluations = [
                'good' => $projectInspections->where('evaluation', 'good')->count(),
                'poor' => $projectInspections->where('evaluation', 'poor')->count(),
                'nonconformance' => $projectInspections->where('evaluation', 'nonconformance')->count(),
                'clientcomplaint' => $projectInspections->where('evaluation', 'clientcomplaint')->count(),
            ];

            $data[] = [
                'name' => $project->name,
                'count' => $inspectionCount,
                'project_id' => $project->id,
                'evaluations' => $evaluations,
            ];
        }

        return $data;
    }

    private function getFindingsSummary($inspections, $projects)
    {
        $evaluations = ['good', 'poor', 'nonconformance', 'clientcomplaint'];
        $result = [];

        // "all" — no percent, just count per evaluation across all inspections
        $allSummary = [];
        foreach ($evaluations as $ev) {
            $filtered = $inspections->where('evaluation', $ev);
            $allSummary[$ev] = [
                'topics' => $filtered->pluck('topic.name')->filter()->unique()->values(),
                'count'  => $filtered->count(),
            ];
        }
        $result['all'] = ['summary' => $allSummary];

        // Per project — count per evaluation only within that project
        foreach ($projects as $project) {
            $projectInspections = $inspections->where('project_id', $project->id);
            $projectSummary = [];

            foreach ($evaluations as $ev) {
                $filtered = $projectInspections->where('evaluation', $ev);
                $projectSummary[$ev] = [
                    'topics' => $filtered->pluck('topic.name')->filter()->unique()->values(),
                    'count'  => $filtered->count(), // total per evaluation in this project only
                ];
            }

            $result[$project->id] = [
                'summary'      => $projectSummary,
                'total'        => $projectInspections->count(), // total inspections in this project
                'project_name' => $project->name,
            ];
        }

        return $result;
    }

    private function getInspectionsByTopicData($inspections, $topics)
    {
        $data = [];

        foreach ($topics as $topic) {
            $topicInspections = $inspections->where('topic_id', $topic->id);

            $data[] = [
                'name' => $topic->name,
                'total' => $topicInspections->count(),
                'good' => $topicInspections->where('evaluation', 'good')->count(),
                'poor' => $topicInspections->where('evaluation', 'poor')->count(),
                'nonconformance' => $topicInspections->where('evaluation', 'nonconformance')->count(),
                'clientcomplaint' => $topicInspections->where('evaluation', 'clientcomplaint')->count(),
                'topic_id' => $topic->id
            ];
        }

        return $data;
    }


    // The admin has no stand-alone inspection list / form: everything lives on the Inspection page.
    public function index()
    {
        return redirect('/inspection');
    }

    public function create()
    {
        return redirect('/inspection');
    }

    public function edit(Inspection $inspection)
    {
        return redirect()->route('inspections.show', $inspection);
    }

    /**
     * Store multiple inspection items
     */
    public function storeMultiple(Request $request)
    {
        $staffID = CompanyStaff::where('user_id', auth()->id())->select('id')->first();
        abort_unless($staffID, 422, 'Your account has no staff record, so it cannot record inspections.');

        try {
            $request->validate([
                'project_id'                           => 'required|exists:projects,id',
                'inspection_date'                      => 'required|date',
                'inspection_items'                     => 'required|array|min:1',
                'inspection_items.*.subcon_company_id' => 'required|exists:subcon_company,id',
                'inspection_items.*.location'          => 'required|string|max:255',
                'inspection_items.*.topic_id'          => 'required|exists:toolbox_topic,id',
                'inspection_items.*.evaluation'        => 'required|in:good,poor,nonconformance,clientcomplaint',
                'inspection_items.*.description'       => 'required_unless:inspection_items.*.evaluation,good|string',
                'inspection_items.*.photos'            => 'required_unless:inspection_items.*.evaluation,good|array',
                'inspection_items.*.photos.*'          => 'mimes:jpg,jpeg,png|max:10240',
            ]);

            $savedInspections = [];

            foreach ($request->inspection_items as $index => $item) {
                $inspection = new Inspection();
                $inspection->project_id          = $request->project_id;
                $inspection->company_id          = Auth::user()->company_id;
                $inspection->inspection_by       = $staffID->id;
                $inspection->topic_inspection_id = $item['topic_id'];
                $inspection->inspection_date     = $request->inspection_date;
                $inspection->location            = $item['location'];
                $inspection->evaluation          = $item['evaluation'];
                $inspection->description         = $item['description'] ?? null;
                $inspection->subcon_company_id   = $item['subcon_company_id'];
                $inspection->inspectee_id        = null;

                $paths = [];
                foreach ($request->file("inspection_items.{$index}.photos", []) as $photo) {
                    $paths[] = UploadedAssets::store($photo, 'inspections/evidence');
                }
                $inspection->photo = json_encode($paths);
                $inspection->save();

                // Auto-create nonconformance record
                if ($item['evaluation'] === 'nonconformance') {
                    NoConformance::create([
                        'inspection_id' => $inspection->id,
                        'status'        => 'open',
                        'date_open'     => $request->inspection_date,
                        'date_close'    => null,
                        'review_by'     => null,
                        'comment'      => null,
                    ]);
                }

                // Auto-create client complaint record
                if ($item['evaluation'] === 'clientcomplaint') {
                    ClientComplaint::create([
                        'inspection_id' => $inspection->id,
                        'status'        => 'open',
                        'date_open'     => $request->inspection_date,
                        'date_close'    => null,
                        'review_by'     => null,
                        'comment'      => null,
                    ]);
                }

                $savedInspections[] = $inspection->load(['project', 'company', 'topic', 'inspector']);
            }

            return response()->json([
                'success'     => true,
                'message'     => 'Inspections created successfully',
                'inspections' => $savedInspections
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors'  => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Error in storeMultiple: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Failed to create inspections. Please try again.'
            ], 500);
        }
    }


    /**
     * Display the specified resource.
     */
    public function show(Request $request, Inspection $inspection)
    {
        $inspection->load(['project', 'company', 'topic', 'inspector', 'subconCompany']);

        // Keep the JSON response for plain API/ajax callers
        if ($request->wantsJson() && !$request->header('X-Inertia')) {
            return response()->json(['inspection' => $inspection]);
        }

        // A company user may only see inspections of their own projects
        $companyId = Auth::user()->company_id;
        if ($companyId && optional($inspection->project)->company_id != $companyId) {
            abort(404);
        }

        $inspection->load(['non_conformance', 'client_complaint']);

        // `photo` holds either a single path (old rows) or a JSON list of paths
        $photos = json_decode((string) $inspection->photo, true);
        if (!is_array($photos)) {
            $photos = $inspection->photo ? [$inspection->photo] : [];
        }

        $reviewerName = function ($record) {
            if (!$record || !$record->review_by) {
                return null;
            }
            return optional(CompanyStaff::find($record->review_by))->name;
        };

        // Other inspections for the same project / subcon, for quick context
        $related = Inspection::with('topic')
            ->where('project_id', $inspection->project_id)
            ->where('id', '!=', $inspection->id)
            ->when($inspection->subcon_company_id, fn ($q) => $q->where('subcon_company_id', $inspection->subcon_company_id))
            ->orderBy('inspection_date', 'desc')
            ->limit(5)
            ->get()
            ->map(fn ($i) => [
                'id' => $i->id,
                'topic' => $i->topic->name ?? 'N/A',
                'evaluation' => $i->evaluation,
                'inspection_date' => $i->inspection_date ? $i->inspection_date->format('Y-m-d') : null,
            ])->values();

        $roleId = (int) Auth::user()->role_id;
        $inspection->load(['verifier:id,name', 'approver:id,name']);

        return Inertia::render('Admin/Company/Safety/Inspection_Show', [
            'title' => 'Inspection Details',
            'inspection' => $inspection,
            'can' => [
                'verify'  => in_array($roleId, self::VERIFIER_ROLES, true) && $inspection->status === Inspection::STATUS_PENDING,
                'approve' => in_array($roleId, self::APPROVER_ROLES, true) && $inspection->status === Inspection::STATUS_VERIFIED,
                'reject'  => in_array($roleId, self::VERIFIER_ROLES, true)
                    && in_array($inspection->status, [Inspection::STATUS_PENDING, Inspection::STATUS_VERIFIED], true),
            ],
            'photos' => array_map(UploadedAssets::url(...), array_values($photos)),
            'ncReviewer' => $reviewerName($inspection->non_conformance),
            'ccReviewer' => $reviewerName($inspection->client_complaint),
            'related' => $related,
        ]);
    }

    // Role ids: 2 Company Admin, 3 Manager, 4 Supervisor (see the UserRole enum)
    private const VERIFIER_ROLES = [2, 3, 4];
    private const APPROVER_ROLES = [2, 3];

    private function reviewer(array $roles, Inspection $inspection)
    {
        $user = Auth::user();
        abort_unless(in_array((int) $user->role_id, $roles, true), 403);
        if ($user->company_id && optional($inspection->project)->company_id != $user->company_id) {
            abort(404);
        }

        return CompanyStaff::where('user_id', $user->id)->first();
    }

    /** Supervisor verifies a submitted inspection. */
    public function verify(Inspection $inspection)
    {
        $staff = $this->reviewer(self::VERIFIER_ROLES, $inspection);
        abort_unless($inspection->status === Inspection::STATUS_PENDING, 422, 'Inspection is not awaiting verification.');
        InspectionApproval::assertCasesClosed([$inspection]);

        $inspection->update([
            'status' => Inspection::STATUS_VERIFIED,
            'verified_by' => $staff?->id,
            'verified_at' => now(),
            'review_comment' => null,
        ]);

        return back()->with('success', 'Inspection verified.');
    }

    /** Manager gives final approval to a verified inspection. */
    public function approve(Inspection $inspection)
    {
        $staff = $this->reviewer(self::APPROVER_ROLES, $inspection);

        DB::transaction(function () use ($inspection, $staff) {
            $current = Inspection::query()->lockForUpdate()->findOrFail($inspection->id);
            abort_unless($current->status === Inspection::STATUS_VERIFIED, 422, 'Inspection must be verified first.');
            InspectionApproval::approve($current, $staff?->id, now());
        });

        return back()->with('success', 'Inspection approved.');
    }

    /** Send an inspection back to the inspector with a reason. */
    public function reject(Request $request, Inspection $inspection)
    {
        $this->reviewer(self::VERIFIER_ROLES, $inspection);
        abort_unless(in_array($inspection->status, [Inspection::STATUS_PENDING, Inspection::STATUS_VERIFIED], true), 422);
        $data = $request->validate(['comment' => 'required|string|max:1000']);

        $inspection->update([
            'status' => Inspection::STATUS_REJECTED,
            'review_comment' => $data['comment'],
            'verified_by' => null,
            'verified_at' => null,
        ]);

        return back()->with('success', 'Inspection returned to the inspector.');
    }

    /**
     * Update the specified resource.
     */
    public function update(Request $request, Inspection $inspection)
    {
        abort_if($inspection->status === Inspection::STATUS_APPROVED, 403, 'Approved inspections cannot be edited.');

        $currentPhotos = json_decode((string) $inspection->photo, true);
        $currentPhotos = is_array($currentPhotos) ? $currentPhotos : array_filter([$inspection->photo]);
        $request->validate([
            'project_id' => 'required|exists:projects,id',
            'topic_inspection_id' => 'required|exists:toolbox_topic,id',
            'inspection_name' => 'required|string|max:255',
            'inspection_date' => 'required|date',
            'location' => 'required|string|max:50',
            'evaluation' => ['sometimes', 'required', \Illuminate\Validation\Rule::in([$inspection->evaluation])],
            'description' => [\Illuminate\Validation\Rule::requiredIf($inspection->evaluation !== 'good'), 'nullable', 'string', 'max:255'],
            'new_photos' => [\Illuminate\Validation\Rule::requiredIf($inspection->evaluation !== 'good' && count($currentPhotos) === 0), 'array'],
            'new_photos.*' => 'mimes:jpg,jpeg,png|max:10240',
        ], ['evaluation.in' => 'The evaluation cannot be changed after the inspection is created.']);

        try {
            $inspection->update($request->only([
                'project_id',
                'topic_inspection_id',
                'inspection_name',
                'inspection_date',
                'location',
                'description'
            ]));

            // Handle new photo uploads
            if ($request->hasFile('new_photos')) {
                $newPhotoPaths = [];

                foreach ($request->file('new_photos') as $photo) {
                    $path = UploadedAssets::store($photo, 'inspections/evidence');
                    $newPhotoPaths[] = $path;
                }

                $inspection->photo = json_encode(array_merge($currentPhotos, $newPhotoPaths));
                $inspection->save();
            }

            return response()->json([
                'success' => true,
                'message' => 'Inspection updated successfully',
                'inspection' => $inspection->load(['project', 'subconCompany', 'topic'])
            ]);
        } catch (\Exception $e) {
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Failed to update inspection. Please try again.'
            ], 500);
        }
    }

    /**
     * Remove the specified resource.
     */
    public function destroy(Inspection $inspection)
    {
        try {
            // Delete associated photos
            // the photo column holds a JSON list (older rows: a single path string)
            $paths = json_decode((string) $inspection->photo, true);
            $paths = is_array($paths) ? $paths : array_filter([(string) $inspection->photo]);
            \Illuminate\Support\Facades\DB::transaction(function () use ($inspection) {
                // the NC / CC case opened by this inspection is deleted with it (Inspection::deleting)
                $inspection->delete();
            });

            foreach ($paths as $photoPath) {
                rescue(fn () => UploadedAssets::delete($photoPath));
            }

            return response()->json([
                'success' => true,
                'message' => 'Inspection deleted successfully'
            ]);
        } catch (\Exception $e) {
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete inspection. Please try again.'
            ], 500);
        }
    }

    /**
     * Remove specific photos from an inspection
     */
    public function removePhotos(Inspection $inspection, Request $request)
    {
        abort_if($inspection->status === Inspection::STATUS_APPROVED, 403, 'Approved inspections cannot be edited.');

        $request->validate([
            'photo_paths' => 'required|array',
            'photo_paths.*' => 'string'
        ]);

        try {
            $currentPhotos = json_decode((string) $inspection->photo, true);
            $currentPhotos = is_array($currentPhotos) ? $currentPhotos : array_filter([$inspection->photo]);
            $photosToRemove = array_intersect($currentPhotos, $request->photo_paths);

            if ($inspection->evaluation !== 'good' && count(array_diff($currentPhotos, $photosToRemove)) === 0) {
                return response()->json(['success' => false, 'message' => 'At least one evidence photo is required.'], 422);
            }

            // Delete files from storage
            foreach ($photosToRemove as $photoPath) {
                UploadedAssets::delete($photoPath);
            }

            // Remove from array
            $updatedPhotos = array_diff($currentPhotos, $photosToRemove);
            $inspection->photo = json_encode(array_values($updatedPhotos));
            $inspection->save();

            return response()->json([
                'success' => true,
                'message' => 'Photos removed successfully',
                'inspection' => $inspection
            ]);
        } catch (\Exception $e) {
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Failed to remove photos. Please try again.'
            ], 500);
        }
    }

    public function storeToolbox(Request $request)
    {

        $userID = Auth::user()->id;
        $staffID = CompanyStaff::where('user_id', $userID)->select('id')->first();
        abort_unless($staffID, 422, 'Your account has no staff record, so it cannot record toolbox talks.');

        $validated = $request->validate([
            'project_id'       => 'required|exists:projects,id',
            'inspection_by'    => 'required|exists:company_staff,id',
            'inspection_date'  => 'required|date',
            'conducted'        => 'required|in:yes,no',
            'attendee_ids'     => 'required|array|min:1',
            'attendee_ids.*'   => 'integer',
            'sp_not_registered' => 'nullable|integer|min:0|max:100000',
            'categories'       => 'nullable|array',
            'categories.*'     => 'integer|exists:toolbox_categories,id',
            'attendance_photo' => 'nullable|mimes:jpg,jpeg,png|max:10240',
            'group_photo'      => 'nullable|mimes:jpg,jpeg,png|max:10240',
        ], [
            'attendee_ids.required' => 'Select at least one person for Safety Passport sampling.',
            'attendee_ids.min' => 'Select at least one person for Safety Passport sampling.',
        ]);

        // Additional validation if conducted is 'yes'
        if ($validated['conducted'] === 'yes') {
            $request->validate([
                'attendee_ids' => 'required|array|min:1',
                'categories'   => 'required|array|min:1',
            ], [
                'attendee_ids.required' => 'Select at least one staff member who attended.',
                'categories.required'   => 'Select at least one toolbox topic.',
            ]);
        }

        // Attendance = the ticked subcontractor staff (only staff that belong to this project)
        $attendeeIds = !empty($validated['attendee_ids'])
            ? \App\Support\ToolboxAttendees::validIds((int) $validated['project_id'], $validated['attendee_ids'], Auth::user()->company_id)
            : [];

        if ($validated['conducted'] === 'yes' && count($attendeeIds) === 0) {
            return back()->withErrors(['attendee_ids' => 'The selected staff do not belong to this project.']);
        }

        // Handle file uploads
        $attendancePhotoPath = null;
        $groupPhotoPath      = null;

        if ($request->hasFile('attendance_photo')) {
            $attendancePhotoPath = UploadedAssets::store($request->file('attendance_photo'), 'toolbox-talks/attendance');
        }

        if ($request->hasFile('group_photo')) {
            $groupPhotoPath = UploadedAssets::store($request->file('group_photo'), 'toolbox-talks/group');
        }

        $spSampled = null;
        $spNotRegistered = null;
        if ($validated['conducted'] === 'no' && count($attendeeIds) > 0) {
            $spSampled = count($attendeeIds);
            $spNotRegistered = (int) ($validated['sp_not_registered'] ?? 0);

            if ($spNotRegistered > $spSampled) {
                return back()->withErrors(['sp_not_registered' => "Cannot be more than the {$spSampled} worker(s) sampled."]);
            }
        }

        $spPlan = \App\Support\ToolboxSp::plan($attendeeIds, $request->input('sp'), $request->filled('sp_not_registered') ? (int) $request->input('sp_not_registered') : null);

        // Create the toolbox talk
        $toolboxTalk = ToolboxTalks::create([
            'project_id'      => $validated['project_id'],
            'inspection_by'   => $staffID->id,
            'inspection_date' => $validated['inspection_date'],
            'conducted'       => $validated['conducted'],
            'total_attended'  => count($attendeeIds),
            // Safety Passport sampling only applies to a talk that was NOT conducted;
            // workers sampled = the staff ticked as present.
            'sp_sampled'      => $spSampled,
            'sp_not_registered' => $spNotRegistered,
            'img_attendance'  => $attendancePhotoPath,
            'img_group'       => $groupPhotoPath,
        ]);

        // Attach the selected categories (only when the talk was conducted)
        if ($validated['conducted'] === 'yes' && !empty($validated['categories'])) {
            $toolboxTalk->categories()->sync($validated['categories']);
        }

        if ($attendeeIds) {
            \App\Support\ToolboxAttendees::sync($toolboxTalk, $attendeeIds);
        }
        \App\Support\ToolboxSp::persist($toolboxTalk, $spPlan);

        return redirect()->back()->with('success', 'Toolbox talk created successfully!');
    }

    /**
     * Strict NC / CC rule: a case closes only after the contractor replied (and no returned reply is pending),
     * and a case cannot be reopened once its inspection is already verified or approved.
     */
    private function assertCaseStatusChange($case, string $status): void
    {
        if ($status === 'closed' && (!$case->subcon_response || $case->return_reason)) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'status' => 'The contractor must submit a corrective action before this case can be closed.',
            ]);
        }

        if ($status === 'open' && in_array(optional($case->inspection)->status, [Inspection::STATUS_VERIFIED, Inspection::STATUS_APPROVED], true)) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'status' => 'This case cannot be reopened because its inspection is already verified or approved.',
            ]);
        }
    }

    public function updateNonConformanceStatus(Request $request, NoConformance $nonConformance)
    {
        try {
            $request->validate([
                'status' => 'required|in:open,closed', // Using 'closed' to match your frontend
                'comment' => 'nullable|string|max:1000' // Added comment support
            ]);

            $this->assertCaseStatusChange($nonConformance, $request->status);

            $userID = Auth::user()->id;
            $staffID = CompanyStaff::where('user_id', $userID)->select('id')->first();

            if (!$staffID) {
                return response()->json([
                    'success' => false,
                    'message' => 'Staff not found'
                ], 404);
            }

            $nonConformance->status = $request->status;
            $nonConformance->date_close = $request->status === 'closed' ? now() : null;
            $nonConformance->review_by = $staffID->id;

            // Update comment if provided
            if ($request->has('comment') && !empty($request->comment)) {
                $nonConformance->comment = $request->comment;
            }

            $nonConformance->save();

            // Prepare success message
            $message = $request->status === 'closed'
                ? 'Non-conformance has been closed successfully'
                : 'Non-conformance has been reopened successfully';

            if ($request->comment) {
                $message .= ' with comment';
            }

            // return response()->json([
            //     'success' => true,
            //     'message' => $message,
            //     'status' => $request->status
            // ]);

            return back()->with('success', $message);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'An error occurred. Please try again.'
            ], 500);
        }
    }

    public function updateClientComplaintStatus(Request $request, ClientComplaint $clientComplaint)
    {
        try {
            $request->validate([
                'status' => 'required|in:open,closed',
                'comment' => 'nullable|string|max:1000'
            ]);

            $this->assertCaseStatusChange($clientComplaint, $request->status);

            $userID = Auth::user()->id;
            $staffID = CompanyStaff::where('user_id', $userID)->select('id')->first();

            if (!$staffID) {
                return response()->json([
                    'success' => false,
                    'message' => 'Staff not found'
                ], 404);
            }

            $oldStatus = $clientComplaint->status;
            $clientComplaint->status = $request->status;
            $clientComplaint->date_close = $request->status === 'closed' ? now() : null;
            $clientComplaint->review_by = $staffID->id;

            // Update comment if provided
            if ($request->has('comment') && !empty($request->comment)) {
                $clientComplaint->comment = $request->comment;
            }

            $clientComplaint->save();

            // Prepare success message
            $message = $request->status === 'closed'
                ? 'Complaint has been closed successfully'
                : 'Complaint has been reopened successfully';

            if ($request->comment) {
                $message .= ' with comment';
            }

            // Return JSON response for Inertia
            // return response()->json([
            //     'success' => true,
            //     'message' => $message,
            //     'status' => $request->status,
            //     'comment' => $request->comment
            // ]);

            return back()->with('success', $message);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'An error occurred. Please try again.'
            ], 500);
        }
    }
}
