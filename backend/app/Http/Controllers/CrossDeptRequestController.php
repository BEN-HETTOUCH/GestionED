<?php

namespace App\Http\Controllers;

use App\Models\CrossDeptRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CrossDeptRequestController extends Controller
{
    public function index(Request $request)
    {
        $query = CrossDeptRequest::query()->with(['document', 'requester', 'sourceDepartment', 'targetDepartment']);
        $user = $request->user();
        if ($user->role === 'admin_dept') {
            $query->where(function ($q) use ($user) {
                $q->where('source_department_id', $user->department_id)
                  ->orWhere('target_department_id', $user->department_id);
            });
        } elseif ($user->role === 'employe') {
            $query->where('requester_id', $user->id);
        }
        $requests = $query->latest()->get()->map(fn (CrossDeptRequest $item) => [
            ...$item->toArray(),
            'scope' => $item->document_id ? 'document' : 'department',
            'document_title' => $item->document?->title,
            'requester_name' => $item->requester?->name,
            'source_department_name' => $item->sourceDepartment?->name,
            'target_department_name' => $item->targetDepartment?->name,
        ]);
        return response()->json(['data' => $requests]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'target_department_id' => ['required', 'integer', 'exists:departments,id'],
            'scope' => ['sometimes', 'in:document,department'],
            'document_id' => ['nullable', 'required_without:scope', 'required_if:scope,document', 'integer', 'exists:documents,id'],
            'reason' => ['required', 'string', 'min:3'],
            'permission' => ['required', 'in:view,edit,delete'],
            'duration_days' => ['sometimes', 'integer', 'min:1', 'max:365'],
        ]);
        $user = $request->user();
        $scope = $validated['scope'] ?? 'document';
        $targetDepartmentId = (int) $validated['target_department_id'];
        abort_unless($user->department_id && $targetDepartmentId !== (int) $user->department_id, 422, 'Le département cible doit être différent du vôtre.');
        $document = $scope === 'document' ? \App\Models\Document::findOrFail($validated['document_id']) : null;
        if ($document) {
            abort_unless((int) $document->department_id === $targetDepartmentId, 422, 'Le département cible ne correspond pas au document.');
        }
        $pending = CrossDeptRequest::where('requester_id', $user->id)
            ->where('target_department_id', $targetDepartmentId)
            ->where('document_id', $document?->id)
            ->where('status', 'pending')
            ->exists();
        abort_if($pending, 409, 'Une demande est déjà en attente pour cette cible.');
        $requestModel = CrossDeptRequest::create([
            ...collect($validated)->except('scope')->all(),
            'requester_id' => $user->id,
            'source_department_id' => $user->department_id,
            'document_id' => $document?->id,
            'duration_days' => $validated['duration_days'] ?? 7,
            'status' => 'pending',
        ]);
        \App\Models\User::where('role', 'super_admin')->get()->each(fn ($admin) => \App\Models\Notification::create([
            'user_id' => $admin->id,
            'title' => 'Demande inter-département',
            'message' => 'Une demande d’accès temporaire nécessite votre décision.',
            'type' => 'access',
            'related_type' => 'cross_dept_request',
            'related_id' => $requestModel->id,
        ]));
        return response()->json(['data' => $requestModel, 'message' => 'Demande inter-département soumise.'], 201);
    }

    public function approve(Request $request, CrossDeptRequest $crossDeptRequest)
    {
        abort_unless($request->user()->role === 'super_admin', 403);
        abort_unless($crossDeptRequest->status === 'pending', 409, 'Cette demande a déjà été traitée.');
        DB::transaction(function () use ($crossDeptRequest, $request) {
            $crossDeptRequest->update(['status' => 'approved', 'decision_comment' => $request->input('comment')]);
            $grantData = [
                'user_id' => $crossDeptRequest->requester_id,
                'granted_by' => $request->user()->id,
                'permission' => $crossDeptRequest->permission,
                'expires_at' => now()->addDays($crossDeptRequest->duration_days),
                'reason' => $crossDeptRequest->reason,
            ];
            if ($crossDeptRequest->document_id) {
                \App\Models\AccessGrant::create([...$grantData, 'document_id' => $crossDeptRequest->document_id]);
            } else {
                \App\Models\DepartmentAccessGrant::create([
                    ...$grantData,
                    'department_id' => $crossDeptRequest->target_department_id,
                ]);
            }
            \App\Models\Notification::create([
                'user_id' => $crossDeptRequest->requester_id,
                'title' => 'Demande inter-département approuvée',
                'message' => 'Votre accès temporaire est maintenant actif.',
                'type' => 'access',
                'related_type' => 'cross_dept_request',
                'related_id' => $crossDeptRequest->id,
            ]);
        });
        return response()->json(['data' => $crossDeptRequest->load(['document', 'requester', 'sourceDepartment', 'targetDepartment']), 'message' => 'Demande approuvée.']);
    }

    public function reject(Request $request, CrossDeptRequest $crossDeptRequest)
    {
        abort_unless($request->user()->role === 'super_admin', 403);
        abort_unless($crossDeptRequest->status === 'pending', 409, 'Cette demande a déjà été traitée.');
        $validated = $request->validate(['comment' => ['required', 'string', 'min:3']]);
        $crossDeptRequest->update(['status' => 'rejected', 'decision_comment' => $validated['comment']]);
        \App\Models\Notification::create([
            'user_id' => $crossDeptRequest->requester_id,
            'title' => 'Demande inter-département refusée',
            'message' => $validated['comment'],
            'type' => 'access',
            'related_type' => 'cross_dept_request',
            'related_id' => $crossDeptRequest->id,
        ]);
        return response()->json(['data' => $crossDeptRequest->load(['document', 'requester', 'sourceDepartment', 'targetDepartment']), 'message' => 'Demande rejetée.']);
    }

    public function decide(Request $request, CrossDeptRequest $crossDeptRequest)
    {
        $validated = $request->validate([
            'decision' => ['required', 'in:approved,rejected'],
            'comment' => ['required_if:decision,rejected', 'nullable', 'string', 'min:3'],
        ]);

        return $validated['decision'] === 'approved'
            ? $this->approve($request, $crossDeptRequest)
            : $this->reject($request, $crossDeptRequest);
    }
}
