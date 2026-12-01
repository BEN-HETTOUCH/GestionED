<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Document;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DocumentCommentTest extends TestCase
{
    use RefreshDatabase;

    public function test_document_comments_are_persisted_and_audited(): void
    {
        $department = Department::create(['name' => 'Ressources Humaines', 'code' => 'RH']);
        $user = User::create([
            'name' => 'Pierre Martin',
            'email' => 'pierre@example.test',
            'password' => 'password',
            'role' => 'employe',
            'department_id' => $department->id,
            'active' => true,
        ]);
        $document = Document::create([
            'title' => 'Contrat de travail',
            'department_id' => $department->id,
            'owner_id' => $user->id,
            'status' => 'validated',
        ]);

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/v1/documents/{$document->id}/comments", ['text' => 'À vérifier.'])
            ->assertCreated()
            ->assertJsonPath('data.text', 'À vérifier.');

        $this->assertDatabaseHas('document_comments', [
            'document_id' => $document->id,
            'user_id' => $user->id,
            'body' => 'À vérifier.',
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'document.comment',
            'entity_type' => Document::class,
            'entity_id' => $document->id,
        ]);
    }

    public function test_users_cannot_comment_on_documents_they_cannot_view(): void
    {
        $department = Department::create(['name' => 'Finance', 'code' => 'FIN']);
        $owner = User::create([
            'name' => 'Owner',
            'email' => 'owner@example.test',
            'password' => 'password',
            'role' => 'employe',
            'department_id' => $department->id,
            'active' => true,
        ]);
        $otherUser = User::create([
            'name' => 'Other',
            'email' => 'other@example.test',
            'password' => 'password',
            'role' => 'employe',
            'department_id' => $department->id,
            'active' => true,
        ]);
        $document = Document::create([
            'title' => 'Document privé',
            'department_id' => $department->id,
            'owner_id' => $owner->id,
            'status' => 'validated',
        ]);

        $this->actingAs($otherUser, 'sanctum')
            ->postJson("/api/v1/documents/{$document->id}/comments", ['text' => 'Accès interdit'])
            ->assertForbidden();

        $this->assertDatabaseCount('document_comments', 0);
    }
}
