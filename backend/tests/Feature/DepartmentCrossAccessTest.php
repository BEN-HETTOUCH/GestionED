<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\DepartmentAccessGrant;
use App\Models\Document;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DepartmentCrossAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_department_access_request_is_approved_as_a_temporary_department_grant(): void
    {
        $source = Department::create(['name' => 'Ressources Humaines', 'code' => 'RH']);
        $target = Department::create(['name' => 'Finance', 'code' => 'FIN']);
        $requester = User::create([
            'name' => 'Requester',
            'email' => 'requester@example.test',
            'password' => 'password',
            'role' => 'employe',
            'department_id' => $source->id,
            'active' => true,
        ]);
        $owner = User::create([
            'name' => 'Owner',
            'email' => 'owner@example.test',
            'password' => 'password',
            'role' => 'admin_dept',
            'department_id' => $target->id,
            'active' => true,
        ]);
        $superAdmin = User::create([
            'name' => 'Super Admin',
            'email' => 'super@example.test',
            'password' => 'password',
            'role' => 'super_admin',
            'active' => true,
        ]);
        $document = Document::create([
            'title' => 'Budget confidentiel',
            'department_id' => $target->id,
            'owner_id' => $owner->id,
            'status' => 'validated',
        ]);

        $this->actingAs($requester, 'sanctum')
            ->postJson('/api/v1/cross-dept-requests', [
                'scope' => 'department',
                'target_department_id' => $target->id,
                'permission' => 'view',
                'duration_days' => 14,
                'reason' => 'Consultation nécessaire pour un rapport commun.',
            ])
            ->assertCreated()
            ->assertJsonPath('data.document_id', null);

        $requestId = \App\Models\CrossDeptRequest::query()->value('id');
        $this->actingAs($superAdmin, 'sanctum')
            ->postJson("/api/v1/cross-dept-requests/{$requestId}/decide", ['decision' => 'approved'])
            ->assertOk();

        $this->assertDatabaseHas('department_access_grants', [
            'user_id' => $requester->id,
            'department_id' => $target->id,
            'permission' => 'view',
        ]);

        $this->actingAs($requester, 'sanctum')
            ->getJson('/api/v1/documents')
            ->assertOk()
            ->assertJsonFragment(['title' => 'Budget confidentiel']);

        $this->actingAs($requester, 'sanctum')
            ->getJson("/api/v1/documents/{$document->id}")
            ->assertOk()
            ->assertJsonPath('data.access_grants.0.department_scope', true);

        $grant = DepartmentAccessGrant::query()->firstOrFail();
        $this->assertTrue($grant->expires_at->isFuture());
        $this->assertSame($document->department_id, $grant->department_id);
    }

    public function test_department_request_does_not_expose_documents_before_approval(): void
    {
        $source = Department::create(['name' => 'Ressources Humaines', 'code' => 'RH']);
        $target = Department::create(['name' => 'Finance', 'code' => 'FIN']);
        $requester = User::create([
            'name' => 'Requester',
            'email' => 'requester@example.test',
            'password' => 'password',
            'role' => 'employe',
            'department_id' => $source->id,
            'active' => true,
        ]);
        $owner = User::create([
            'name' => 'Owner',
            'email' => 'owner@example.test',
            'password' => 'password',
            'role' => 'admin_dept',
            'department_id' => $target->id,
            'active' => true,
        ]);
        Document::create([
            'title' => 'Document privé',
            'department_id' => $target->id,
            'owner_id' => $owner->id,
            'status' => 'validated',
        ]);

        $this->actingAs($requester, 'sanctum')
            ->postJson('/api/v1/cross-dept-requests', [
                'scope' => 'department',
                'target_department_id' => $target->id,
                'permission' => 'view',
                'duration_days' => 14,
                'reason' => 'Consultation nécessaire pour un rapport commun.',
            ])
            ->assertCreated();

        $this->actingAs($requester, 'sanctum')
            ->getJson('/api/v1/documents')
            ->assertOk()
            ->assertJsonMissing(['title' => 'Document privé']);
    }
}
