<?php


namespace App\Http\Controllers;

use App\Support\UploadedAssets;
use App\Models\PerformanceSetting;
use App\Models\SubconCompany;
use App\Models\SubconStaff;
use App\Models\SubconMachinery;
use App\Support\SubconCompliance;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class SubconPublicController extends Controller
{
    /**
     * Show the public company page with role-based access
     */
    public function show(Request $request, $token)
    {
        // read by name – route parameters are passed to the action by position
        $role = $request->route('role', 'staff');
        $key = $request->route('key');

        // Find company by public token
        $company = SubconCompany::where('public_token', $token)->firstOrFail();

        // Leader access needs the secret leader key – never just the staff token
        if ($role === 'leader' && !$company->isValidLeaderKey($key)) {
            return redirect()->route('subcon.public.staff', ['token' => $token])
                ->with('warning', 'That leader link is not valid. You are viewing the staff page.');
        }

        $accessLevel = $role === 'leader' ? 'full' : 'limited';

        // Active only while every Safety Passport rule is acknowledged
        $progress = SubconCompliance::sync($company);
        $company->refresh();

        $topics = SubconCompliance::topicsFor($company)->map(fn ($t) => [
            'id' => $t->id,
            'title' => $t->title,
            'acked' => in_array((int) $t->id, $progress['acked'], true),
            'items' => $t->items->map(fn ($i) => ['type' => $i->type, 'content' => $i->content])->values(),
        ])->values();

        // The staff link gets no staff data at all – the team and their details are leader-only.
        $staffs = ($role !== 'leader' ? collect() : SubconStaff::with('certifications')
            ->where('company_id', $company->id)
            ->orderBy('id')
            ->get())
            ->map(function ($s) {
                $row = $s->toArray();
                $row['certifications'] = $s->certifications->map(fn ($c) => [
                    'id' => $c->id,
                    'title' => $c->title,
                    'expiry_date' => optional($c->expiry_date)->format('Y-m-d'),
                    'file_url' => UploadedAssets::url($c->file),
                    'original_name' => $c->original_name,
                    'uploaded_at' => optional($c->created_at)->format('Y-m-d'),
                ])->values();

                return $row;
            });

        $operators = $staffs->pluck('name', 'id');

        $machinery = ($role !== 'leader' ? collect() : SubconMachinery::where('subcon_company_id', $company->id)
            ->orderByDesc('id')
            ->get())
            ->map(fn ($m) => [
                'id' => $m->id,
                'name' => $m->name,
                'identifier' => $m->identifier,
                'cf_attached' => (bool) $m->cf_file,
                'cf_url' => $m->cf_file ? UploadedAssets::url($m->cf_file) : null,
                'cf_expiry' => optional($m->cf_expiry)->format('Y-m-d'),
                'operator_id' => $m->operator_id,
                'operator_name' => $operators[$m->operator_id] ?? null,
            ])->values();

        // NC / CC raised against this company - only the leader sees and answers them
        $cases = $role === 'leader'
            ? \App\Support\CaseFeed::collect(fn ($q) => $q->whereHas('inspection', fn ($i) => $i->where('subcon_company_id', $company->id)))
            : collect();

        // projects this company is assigned to - the leader ticks attendance per project and day
        $attendanceProjects = $role === 'leader'
            ? \App\Models\Project::whereIn('id', \Illuminate\Support\Facades\DB::table('project_assign')
                ->where('entity_type', 'compsub')->where('entity_id', $company->id)->pluck('project_id'))
                ->orderBy('name')->get(['id', 'name'])
            : collect();

        // latest performance of this contractor (leader only)
        $performance = null;
        if ($role === 'leader') {
            \App\Support\ReportBuilder::refreshDaily($company->company_id, $company->id);
            $daily = \App\Models\InspectionReport::where('subcon_company_id', $company->id)
                ->where('report_date', '>=', now()->subDays(120)->toDateString())->orderByDesc('report_date')->get();
            $names = \App\Models\Project::whereIn('id', $daily->pluck('project_id'))->pluck('name', 'id');
            $monthly = \App\Models\MonthlyReport::where('subcon_company_id', $company->id)
                ->where('status', 'approved')->orderByDesc('period')->first();

            $performance = [
                'settings' => PerformanceSetting::forCompany($company->company_id)->snapshot(),
                'daily' => $daily->map(fn ($d) => [
                    'id' => $d->id, 'date' => $d->report_date->format('Y-m-d'), 'project' => $names[$d->project_id] ?? '-',
                    'spgpnc' => $d->spgpnc, 'rank' => $d->rank, 'penalty' => (float) $d->penalty_total, 'status' => $d->status,
                    'sp' => $d->sp_score, 'g' => $d->g_score, 'p' => $d->p_score, 'n' => $d->n_score, 'c' => $d->c_score,
                    'penalty_status' => $d->penalty_status,
                ])->values(),
                'monthly' => $monthly ? [
                    'period' => $monthly->period, 'spgpnc' => $monthly->spgpnc, 'rank' => $monthly->rank,
                    'penalty' => (float) $monthly->penalty_total,
                ] : null,
            ];
        }

        return Inertia::render('Contractor/CompanyDetails', [
            'cases' => $cases,
            'performance' => $performance,
            'attendance_projects' => $attendanceProjects,
            'hours_per_worker' => \App\Support\ManhourAttendance::HOURS_PER_WORKER,
            'company' => [
                'id' => $company->id,
                'code' => $company->code,
                'name' => $company->name,
                'email' => $company->email,
                'contact' => $company->contact,
                'address' => $company->address,
                'short_name' => $company->short_name,
                'status' => $company->status,
            ],
            'staffs' => $staffs,
            'induction' => [
                'topics' => $topics,
                'total' => $progress['total'],
                'done' => $progress['done'],
                'complete' => $progress['complete'],
            ],
            'machinery' => $machinery,
            'public_token' => $token,
            'leader_key' => $role === 'leader' ? $key : null,
            'access_level' => $accessLevel,
            'role' => $role,
        ]);
    }

    /**
     * Staff members may add colleagues, but only a leader may edit / remove.
     */
    private function leaderCompany(Request $request, $token): SubconCompany
    {
        $company = SubconCompany::where('public_token', $token)->firstOrFail();

        abort_unless(
            $company->isValidLeaderKey($request->input('leader_key')),
            403,
            'Only the company leader can do this.'
        );

        return $company;
    }

    /**
     * Store new staff member (accessible by both roles)
     */
    public function storeStaff(Request $request, $token)
    {
        $company = SubconCompany::where('public_token', $token)->firstOrFail();

        \App\Support\Phone::normalizeRequest($request, 'contact');

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'nullable|email|max:50|unique:subcon_staff,email',
            'contact' => ['required', new \App\Rules\MalaysianPhone],
            'role' => 'nullable|string|max:100',
            'passport_topics' => 'required|array',
            'passport_topics.*' => 'integer',
            'cert_title' => 'nullable|required_with:cert_file|string|max:255',
            'cert_expiry' => 'nullable|date',
            'cert_file' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:10240'],
        ], [
            'passport_topics.required' => 'Tick every Safety Passport item before registering.',
            'cert_title.required_with' => 'Give the certification a name.',
            'contact.required' => 'Phone number is required.',
        ]);

        $this->ensureAllTopicsTicked($company, $validated['passport_topics']);

        // Generate a temporary password
        $tempPassword = Str::random(10);

        $staff = \App\Support\SeriesCodes::createSubconStaff((int) $company->id, [
            'company_id' => $company->id,
            'name' => $validated['name'],
            'email' => ($validated['email'] ?? null) ?: null,
            'contact' => $validated['contact'],
            'role' => $validated['role'] ?? 'Staff',
            'is_safetypassport' => true,
            'temp_password' => Hash::make($tempPassword),
        ]);

        if ($request->hasFile('cert_file')) {
            $file = $request->file('cert_file');
            \App\Models\SubconStaffCertification::create([
                'subcon_staff_id' => $staff->id,
                'title' => trim($validated['cert_title']),
                'expiry_date' => $validated['cert_expiry'] ?? null,
                'file' => UploadedAssets::store($file, "subcon/{$company->id}/certifications"),
                'original_name' => $file->getClientOriginalName(),
            ]);
        }

        // You can send email with temporary password here
        // Mail::to($staff->email)->send(new StaffInvitation($staff, $tempPassword));

        return redirect()->back()->with('success', 'Staff registered. Status is Pending until the Supervisor and the Manager both approve.');
    }

    /** Most workers one group registration may add. */
    public const BULK_LIMIT = 50;

    /**
     * Register a group of workers at once (leader only). The leader briefs the workers and ticks the
     * Safety Passport once for all of them; every row is saved, or none is.
     */
    public function storeStaffBulk(Request $request, $token)
    {
        $company = $this->leaderCompany($request, $token);

        // phones to +60… before validation, the same way the single form does it
        $rows = $request->input('staff');
        if (is_array($rows)) {
            foreach ($rows as $i => $row) {
                if (! is_array($row)) {
                    continue;
                }
                $contact = $row['contact'] ?? null;
                if (is_string($contact) || $contact === null) {
                    $rows[$i]['contact'] = ! preg_match('/\d/', (string) $contact)
                        ? null
                        : (\App\Support\Phone::normalize($contact) ?? $contact);
                }
                foreach (['name', 'email', 'role'] as $field) {
                    if (isset($row[$field]) && is_string($row[$field])) {
                        $rows[$i][$field] = trim($row[$field]);
                    }
                }
            }
            $request->merge(['staff' => $rows]);
        }

        $validated = $request->validate([
            'leader_key' => 'required|string',
            'passport_topics' => 'required|array',
            'passport_topics.*' => 'integer',
            'staff' => 'required|array|min:1|max:'.self::BULK_LIMIT,
            'staff.*.name' => 'required|string|max:255',
            'staff.*.contact' => ['required', 'distinct', new \App\Rules\MalaysianPhone],
            'staff.*.email' => 'nullable|email|max:50|distinct:ignore_case|unique:subcon_staff,email',
            'staff.*.role' => 'nullable|string|max:100',
        ], [
            'passport_topics.required' => 'Tick every Safety Passport item before registering.',
            'staff.required' => 'Add at least one worker.',
            'staff.min' => 'Add at least one worker.',
            'staff.max' => 'Register at most '.self::BULK_LIMIT.' workers at a time.',
            'staff.*.name.required' => 'Name is required.',
            'staff.*.contact.required' => 'Phone number is required.',
            'staff.*.contact.distinct' => 'This phone number is in the list twice.',
            'staff.*.email.email' => 'Enter a valid email address.',
            'staff.*.email.distinct' => 'This email is in the list twice.',
            'staff.*.email.unique' => 'This email is already registered.',
        ]);

        $this->ensureAllTopicsTicked($company, $validated['passport_topics']);

        // the same phone already registered in this company is most likely the same person
        $taken = SubconStaff::where('company_id', $company->id)
            ->whereIn('contact', array_column($validated['staff'], 'contact'))
            ->toBase()
            ->pluck('contact')
            ->all();
        $dupes = [];
        foreach ($validated['staff'] as $i => $row) {
            if (in_array($row['contact'], $taken, true)) {
                $dupes["staff.{$i}.contact"] = 'This phone number is already registered in your company.';
            }
        }
        if ($dupes) {
            throw \Illuminate\Validation\ValidationException::withMessages($dupes);
        }

        \Illuminate\Support\Facades\DB::transaction(function () use ($company, $validated) {
            foreach ($validated['staff'] as $row) {
                \App\Support\SeriesCodes::createSubconStaff((int) $company->id, [
                    'company_id' => $company->id,
                    'name' => $row['name'],
                    'email' => ($row['email'] ?? null) ?: null,
                    'contact' => $row['contact'],
                    'role' => ($row['role'] ?? null) ?: 'Staff',
                    'is_safetypassport' => true,
                    'passport_method' => 'leader_briefing',
                    'temp_password' => Hash::make(Str::random(10)),
                ]);
            }
        });

        $count = count($validated['staff']);

        return redirect()->back()->with('success', "{$count} staff registered. Status is Pending until the Supervisor and the Manager both approve.");
    }

    /** Every active Safety Passport topic must be in the ticked list. */
    private function ensureAllTopicsTicked(SubconCompany $company, array $ticked): void
    {
        $required = SubconCompliance::topicsFor($company)->pluck('id')->map(fn ($id) => (int) $id);
        if ($required->diff(array_map('intval', $ticked))->isNotEmpty()) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'passport_topics' => 'Tick every Safety Passport item before registering.',
            ]);
        }
    }

    /**
     * Update staff member (leader only)
     */
    public function updateStaff(Request $request, $token, $staffId)
    {
        $company = $this->leaderCompany($request, $token);
        $staff = SubconStaff::where('company_id', $company->id)
            ->where('id', $staffId)
            ->firstOrFail();

        // a status switch leaves the stored phone alone, whatever shape it is in
        if (! $request->boolean('status_only')) {
            \App\Support\Phone::normalizeRequest($request, 'contact');
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'nullable|email|max:50|unique:subcon_staff,email,' . $staff->id,
            // a status switch alone must keep working for older staff records that have no phone yet
            'contact' => $request->boolean('status_only')
                ? ['nullable', 'string', 'max:50']
                : ['required', new \App\Rules\MalaysianPhone],
            'role' => 'nullable|string|max:100',
            'status' => 'sometimes|in:active,inactive',
            'leader_key' => 'required|string',
            'status_only' => 'sometimes|boolean',
        ], [
            'contact.required' => 'Phone number is required.',
        ]);

        if ($request->boolean('status_only')) {
            unset($validated['contact']);
        }
        unset($validated['leader_key'], $validated['status_only']);
        $validated['email'] = ($validated['email'] ?? null) ?: null;
        // a worker stays Pending until the Supervisor and the Manager approve - it cannot be switched by hand
        if ($staff->status === 'pending') {
            unset($validated['status']);
        }
        $staff->update($validated);

        return redirect()->back()->with('success', 'Staff member updated successfully!');
    }

    /**
     * Delete staff member (leader only)
     */
    public function destroyStaff(Request $request, $token, $staffId)
    {
        $company = $this->leaderCompany($request, $token);
        $staff = SubconStaff::where('company_id', $company->id)
            ->where('id', $staffId)
            ->firstOrFail();

        \Illuminate\Support\Facades\DB::table('subcon_briefing_workers')->where('subcon_staff_id', $staff->id)->delete();
        $staff->delete();

        return redirect()->back()->with('success', 'Staff member removed successfully!');
    }
}
