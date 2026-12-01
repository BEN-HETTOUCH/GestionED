<?php

namespace App\Http\Controllers;

use App\Models\Folder;
use Illuminate\Http\Request;

class FolderController extends Controller
{
    public function index(Request $request)
    {
        $query = Folder::query()->with('department:id,name,code');
        if ($request->user()->role !== 'super_admin') {
            $query->where('department_id', $request->user()->department_id);
        }
        $folders = $query->get()->map(fn (Folder $folder) => [
            ...$folder->toArray(),
            'department_name' => $folder->department?->name,
            'department_code' => $folder->department?->code,
        ]);
        return response()->json(['data' => $folders]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'parent_id' => ['nullable', 'integer', 'exists:folders,id'],
        ]);
        $folder = Folder::create([
            ...$validated,
            'department_id' => $request->user()->department_id,
        ]);
        return response()->json(['data' => $folder, 'message' => 'Dossier créé.'], 201);
    }
}
