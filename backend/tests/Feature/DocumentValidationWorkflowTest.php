<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Document;
use App\Models\DocumentVersion;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DocumentValidationWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_employee_upload_requires_department_then_super_admin_approval(): void
    {
        [$department, $employee, $departmentAdmin, $superAdmin] = $this->createReviewUsers();
        $document = $this->createPendingDocument($department, $employee);
        $version = $this->createPendingVersion($document, $employee);

        $this->actingAs($departmentAdmin, 'sanctum')
            ->getJson('/api/v1/validations/pending')
            ->assertOk()
            ->assertJsonPath('data.0.review_stage', 'department')
            ->assertJsonPath('data.0.submitted_by_name', $employee->name);

        $this->actingAs($superAdmin, 'sanctum')
            ->getJson('/api/v1/validations/pending')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->actingAs($superAdmin, 'sanctum')
            ->postJson("/api/v1/validations/{$version->id}/approve")
            ->assertForbidden();

        $this->actingAs($departmentAdmin, 'sanctum')
            ->postJson("/api/v1/validations/{$version->id}/approve")
            ->assertOk()
            ->assertJsonPath('data.status', 'pending');

        $this->assertDatabaseHas('document_versions', [
            'id' => $version->id,
            'status' => 'pending',
            'department_approved_by' => $departmentAdmin->id,
        ]);
        $this->assertDatabaseHas('documents', ['id' => $document->id, 'status' => 'pending']);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $superAdmin->id,
            'type' => 'validation_request',
            'related_id' => $document->id,
        ]);

        $this->actingAs($superAdmin, 'sanctum')
            ->getJson('/api/v1/validations/pending')
            ->assertOk()
            ->assertJsonPath('data.0.review_stage', 'super_admin');

        $this->actingAs($superAdmin, 'sanctum')
            ->postJson("/api/v1/validations/{$version->id}/approve")
            ->assertOk()
            ->assertJsonPath('data.status', 'official');

        $this->assertDatabaseHas('documents', ['id' => $document->id, 'status' => 'validated']);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $employee->id,
            'type' => 'document_validated',
            'related_id' => $document->id,
        ]);
    }

    public function test_rejection_requires_a_concise_reason_and_notifies_uploader(): void
    {
        [$department, $employee, $departmentAdmin, $superAdmin] = $this->createReviewUsers();
        $document = $this->createPendingDocument($department, $employee);
        $version = $this->createPendingVersion($document, $employee);

        $this->actingAs($departmentAdmin, 'sanctum')
            ->postJson("/api/v1/validations/{$version->id}/approve")
            ->assertOk();

        $this->actingAs($superAdmin, 'sanctum')
            ->postJson("/api/v1/validations/{$version->id}/reject", ['reason' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('reason');

        $this->actingAs($superAdmin, 'sanctum')
            ->postJson("/api/v1/validations/{$version->id}/reject", ['reason' => "Motif suffisamment long.\nDeuxième ligne.\nTroisième ligne."])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('reason');

        $reason = 'Le document est incomplet, veuillez ajouter la pièce justificative.';
        $this->actingAs($superAdmin, 'sanctum')
            ->postJson("/api/v1/validations/{$version->id}/reject", ['reason' => $reason])
            ->assertOk();

        $this->assertDatabaseHas('document_versions', [
            'id' => $version->id,
            'status' => 'rejected',
            'rejection_reason' => $reason,
        ]);
        $this->assertDatabaseHas('documents', ['id' => $document->id, 'status' => 'rejected']);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $employee->id,
            'type' => 'document_rejected',
            'related_id' => $document->id,
        ]);
    }

    public function test_department_admin_cannot_review_documents_from_another_department(): void
    {
        [$department, $employee, ,] = $this->createReviewUsers();
        $otherDepartment = Department::create(['name' => 'Finance', 'code' => 'FIN']);
        $otherAdmin = $this->createUser('Other Admin', 'other-admin@example.test', 'admin_dept', $otherDepartment);
        $document = $this->createPendingDocument($department, $employee);
        $version = $this->createPendingVersion($document, $employee);

        $this->actingAs($otherAdmin, 'sanctum')
            ->getJson('/api/v1/validations/pending')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->actingAs($otherAdmin, 'sanctum')
            ->postJson("/api/v1/validations/{$version->id}/approve")
            ->assertForbidden();
    }

    public function test_rejecting_a_new_version_preserves_the_previous_official_version(): void
    {
        [$department, $employee, $departmentAdmin, $superAdmin] = $this->createReviewUsers();
        $document = $this->createPendingDocument($department, $employee);
        $officialVersion = DocumentVersion::create([
            'document_id' => $document->id,
            'submitted_by' => $employee->id,
            'file_name' => 'previous.pdf',
            'file_path' => 'documents/previous.pdf',
            'version_number' => 1,
            'status' => 'official',
        ]);
        $pendingVersion = DocumentVersion::create([
            'document_id' => $document->id,
            'submitted_by' => $employee->id,
            'file_name' => 'updated.pdf',
            'file_path' => 'documents/updated.pdf',
            'version_number' => 2,
            'status' => 'pending',
        ]);

        $this->actingAs($departmentAdmin, 'sanctum')
            ->postJson("/api/v1/validations/{$pendingVersion->id}/approve")
            ->assertOk();
        $this->actingAs($superAdmin, 'sanctum')
            ->postJson("/api/v1/validations/{$pendingVersion->id}/reject", [
                'reason' => 'La nouvelle version contient une erreur de date.',
            ])
            ->assertOk();

        $this->assertDatabaseHas('document_versions', ['id' => $officialVersion->id, 'status' => 'official']);
        $this->assertDatabaseHas('document_versions', ['id' => $pendingVersion->id, 'status' => 'rejected']);
        $this->assertDatabaseHas('documents', ['id' => $document->id, 'status' => 'validated']);
    }

    public function test_super_admin_can_finalize_department_admin_uploads_directly(): void
    {
        [$department, , $departmentAdmin, $superAdmin] = $this->createReviewUsers();
        $document = $this->createPendingDocument($department, $departmentAdmin);
        $version = $this->createPendingVersion($document, $departmentAdmin);

        $this->actingAs($departmentAdmin, 'sanctum')
            ->getJson('/api/v1/validations/pending')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->actingAs($superAdmin, 'sanctum')
            ->getJson('/api/v1/validations/pending')
            ->assertOk()
            ->assertJsonPath('data.0.review_stage', 'super_admin');

        $this->actingAs($superAdmin, 'sanctum')
            ->postJson("/api/v1/validations/{$version->id}/approve")
            ->assertOk();

        $this->assertDatabaseHas('documents', ['id' => $document->id, 'status' => 'validated']);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $departmentAdmin->id,
            'type' => 'document_validated',
            'related_id' => $document->id,
        ]);
    }

    private function createReviewUsers(): array
    {
        $department = Department::create(['name' => 'Ressources Humaines', 'code' => 'RH']);
        $employee = $this->createUser('Employee', 'employee@example.test', 'employe', $department);
        $departmentAdmin = $this->createUser('Department Admin', 'admin@example.test', 'admin_dept', $department);
        $superAdmin = $this->createUser('Super Admin', 'super@example.test', 'super_admin');

        return [$department, $employee, $departmentAdmin, $superAdmin];
    }

    private function createUser(string $name, string $email, string $role, ?Department $department = null): User
    {
        return User::create([
            'name' => $name,
            'email' => $email,
            'password' => 'password',
            'role' => $role,
            'department_id' => $department?->id,
            'active' => true,
        ]);
    }

    private function createPendingDocument(Department $department, User $owner): Document
    {
        return Document::create([
            'title' => 'Document à valider',
            'department_id' => $department->id,
            'owner_id' => $owner->id,
            'status' => 'pending',
            'type' => 'pdf',
        ]);
    }

    private function createPendingVersion(Document $document, User $submitter): DocumentVersion
    {
        return DocumentVersion::create([
            'document_id' => $document->id,
            'submitted_by' => $submitter->id,
            'file_name' => 'document.pdf',
            'file_path' => 'documents/document.pdf',
            'mime_type' => 'application/pdf',
            'size' => 1024,
            'version_number' => 1,
            'status' => 'pending',
        ]);
    }
}
