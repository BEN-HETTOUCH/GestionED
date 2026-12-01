<?php

namespace Tests\Feature;

use App\Models\Notification;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccountAndNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_notifications_are_scoped_to_the_user_and_can_be_marked_read_individually_or_all_at_once(): void
    {
        $user = User::create([
            'name' => 'Employee',
            'email' => 'employee@example.test',
            'password' => 'password',
            'role' => 'employe',
            'active' => true,
        ]);
        $otherUser = User::create([
            'name' => 'Other employee',
            'email' => 'other@example.test',
            'password' => 'password',
            'role' => 'employe',
            'active' => true,
        ]);
        $notification = Notification::create([
            'user_id' => $user->id,
            'title' => 'Validation requise',
            'message' => 'Un document attend une validation.',
            'type' => 'validation_request',
            'related_type' => 'document',
            'related_id' => 42,
        ]);
        $otherNotification = Notification::create([
            'user_id' => $otherUser->id,
            'title' => 'Privée',
            'message' => 'Notification privée.',
            'type' => 'validation_request',
        ]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.read', false)
            ->assertJsonPath('data.0.related_type', 'document')
            ->assertJsonPath('data.0.related_id', 42);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/notifications/read', ['id' => $notification->id])
            ->assertOk();
        $this->assertNotNull($notification->fresh()->read_at);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/notifications/read')
            ->assertOk();
        $this->assertNull($otherNotification->fresh()->read_at);
    }

    public function test_profile_sessions_identify_and_preserve_the_current_session(): void
    {
        $user = User::create([
            'name' => 'Employee',
            'email' => 'sessions@example.test',
            'password' => 'password',
            'role' => 'employe',
            'active' => true,
        ]);
        $currentToken = $user->createToken('current-session');
        $otherToken = $user->createToken('other-session');

        $this->withToken($currentToken->plainTextToken)
            ->getJson('/api/v1/profile/sessions')
            ->assertOk()
            ->assertJsonFragment([
                'is_current' => true,
                'device' => 'current-session',
            ]);

        $this->withToken($currentToken->plainTextToken)
            ->deleteJson('/api/v1/profile/sessions')
            ->assertOk();

        $this->assertDatabaseHas('personal_access_tokens', ['id' => $currentToken->accessToken->id]);
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $otherToken->accessToken->id]);
    }
}
