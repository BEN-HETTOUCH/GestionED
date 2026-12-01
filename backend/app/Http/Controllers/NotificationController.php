<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request)
    {
        $notifications = Notification::where('user_id', $request->user()->id)->latest()->get()
            ->map(fn (Notification $notification) => [
                ...$notification->toArray(),
                'read' => $notification->read_at !== null,
            ]);
        return response()->json(['data' => $notifications]);
    }

    public function markAllRead(Request $request)
    {
        $validated = $request->validate(['id' => ['sometimes', 'integer']]);
        $query = Notification::where('user_id', $request->user()->id)->whereNull('read_at');
        if (isset($validated['id'])) {
            abort_unless(
                Notification::where('user_id', $request->user()->id)->whereKey($validated['id'])->exists(),
                404,
                'Notification introuvable.'
            );
            $query->whereKey($validated['id'])->update(['read_at' => now()]);
        } else {
            $query->update(['read_at' => now()]);
        }
        return response()->json(['data' => ['success' => true]]);
    }
}
