<?php

namespace App\Http\Controllers;

use App\Models\Department;
use Illuminate\Http\Request;

class DepartmentController extends Controller
{
    public function index()
    {
        $departments = Department::query()
            ->withCount(['documents' => fn ($query) => $query->where('status', '!=', 'archived')])
            ->get();
        return response()->json(['data' => $departments]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'code' => ['required', 'string', 'max:20', 'unique:departments,code'],
            'description' => ['nullable', 'string'],
        ]);
        $department = Department::create($validated);
        return response()->json(['data' => $department, 'message' => 'Département créé avec succès.'], 201);
    }

    public function update(Request $request, Department $department)
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'code' => ['sometimes', 'required', 'string', 'max:20', 'unique:departments,code,'.$department->id],
            'description' => ['nullable', 'string'],
            'active' => ['sometimes', 'boolean'],
        ]);
        $department->update($validated);
        return response()->json(['data' => $department, 'message' => 'Département mis à jour.']);
    }
    //
}
