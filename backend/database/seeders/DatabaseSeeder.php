<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Department;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $rh = Department::firstOrCreate(['code' => 'RH'], ['name' => 'Ressources Humaines', 'active' => true]);
        $finance = Department::firstOrCreate(['code' => 'FIN'], ['name' => 'Finance & Comptabilité', 'active' => true]);
        $tech = Department::firstOrCreate(['code' => 'TECH'], ['name' => 'Technique & IT', 'active' => true]);

        User::firstOrCreate(['email' => 'superadmin@ged.fr'], [
            'name' => 'Alexandre Dumas', 'password' => 'password', 'role' => 'super_admin', 'department_id' => null, 'active' => true,
        ]);
        User::firstOrCreate(['email' => 'admin.rh@ged.fr'], [
            'name' => 'Isabelle Moreau', 'password' => 'password', 'role' => 'admin_dept', 'department_id' => $rh->id, 'active' => true,
        ]);
        User::firstOrCreate(['email' => 'admin.finance@ged.fr'], [
            'name' => 'Marc Lefebvre', 'password' => 'password', 'role' => 'admin_dept', 'department_id' => $finance->id, 'active' => true,
        ]);
        User::firstOrCreate(['email' => 'pierre.martin@ged.fr'], [
            'name' => 'Pierre Martin', 'password' => 'password', 'role' => 'employe', 'department_id' => $rh->id, 'active' => true,
        ]);
        User::firstOrCreate(['email' => 'alice.bernard@ged.fr'], [
            'name' => 'Alice Bernard', 'password' => 'password', 'role' => 'employe', 'department_id' => $rh->id, 'active' => true,
        ]);
        User::firstOrCreate(['email' => 'thomas.petit@ged.fr'], [
            'name' => 'Thomas Petit', 'password' => 'password', 'role' => 'employe', 'department_id' => $finance->id, 'active' => true,
        ]);
        User::firstOrCreate(['email' => 'sophie.laurent@ged.fr'], [
            'name' => 'Sophie Laurent', 'password' => 'password', 'role' => 'employe', 'department_id' => $tech->id, 'active' => true,
        ]);
        User::firstOrCreate(['email' => 'karim.moreau@ged.fr'], [
            'name' => 'Karim Moreau', 'password' => 'password', 'role' => 'employe', 'department_id' => $finance->id, 'active' => true,
        ]);

        $this->call(FolderSeeder::class);
    }
}
