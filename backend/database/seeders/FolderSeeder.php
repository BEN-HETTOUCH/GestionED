<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\Folder;
use Illuminate\Database\Seeder;

class FolderSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $defaultFolders = [
            'RH' => 'Dossier de classement RH',
            'FIN' => 'Dossier de classement Finance',
            'TECH' => 'Dossier de classement Technique',
        ];

        foreach ($defaultFolders as $code => $name) {
            $department = Department::where('code', $code)->first();
            if ($department) {
                Folder::firstOrCreate(
                    ['department_id' => $department->id, 'name' => $name],
                    ['parent_id' => null],
                );
            }
        }
    }
}
