<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Roles based on PRD Section 3 & Section 4.2
        $rolesData = [
            [
                'name' => 'admin',
                'label' => 'Administrator',
                'dashboard_url' => '/admin/dashboard',
            ],
            [
                'name' => 'supervisor',
                'label' => 'Infrastructure Supervisor',
                'dashboard_url' => '/supervisor/dashboard',
            ],
            [
                'name' => 'field_officer',
                'label' => 'Field Officer',
                'dashboard_url' => '/field/dashboard',
            ],
            [
                'name' => 'maintenance_officer',
                'label' => 'Maintenance Officer',
                'dashboard_url' => '/maintenance/dashboard',
            ],
            [
                'name' => 'analyst',
                'label' => 'Analyst',
                'dashboard_url' => '/analyst/dashboard',
            ],
        ];

        $roles = [];
        foreach ($rolesData as $rd) {
            $roles[$rd['name']] = Role::firstOrCreate(['name' => $rd['name']], $rd);
        }

        // 2. Core Permissions based on PRD Section 3
        $permissionsData = [
            // Admin
            ['name' => 'users.manage', 'label' => 'Manage system users & roles'],
            ['name' => 'system.config', 'label' => 'Manage system configurations'],
            ['name' => 'models.manage', 'label' => 'Manage AI models'],
            ['name' => 'audit.view', 'label' => 'View system audit logs'],

            // Supervisor
            ['name' => 'events.verify', 'label' => 'Verify and classify detected events'],
            ['name' => 'events.prioritize', 'label' => 'Set final priority score'],
            ['name' => 'maintenance.assign', 'label' => 'Assign maintenance work orders'],
            ['name' => 'repairs.verify', 'label' => 'Verify completed post-repairs'],

            // Field Officer
            ['name' => 'inspections.view', 'label' => 'View assigned field inspections'],
            ['name' => 'observations.create', 'label' => 'Upload image/video observations'],
            ['name' => 'evidence.upload', 'label' => 'Upload field verification evidence'],

            // Maintenance Officer
            ['name' => 'work_orders.view', 'label' => 'View assigned work orders'],
            ['name' => 'work_orders.update', 'label' => 'Update progress & upload before/after photos'],
            ['name' => 'work_orders.submit_verification', 'label' => 'Submit completed repair for verification'],

            // Analyst
            ['name' => 'analytics.view', 'label' => 'View incident trends & geographic distribution'],
            ['name' => 'analytics.export', 'label' => 'Export analytic reports'],
        ];

        $permissions = [];
        foreach ($permissionsData as $pd) {
            $permissions[$pd['name']] = Permission::firstOrCreate(['name' => $pd['name']], $pd);
        }

        // Attach permissions to roles
        $roles['admin']->permissions()->sync(array_column($permissions, 'id'));
        $roles['supervisor']->permissions()->sync([
            $permissions['events.verify']->id,
            $permissions['events.prioritize']->id,
            $permissions['maintenance.assign']->id,
            $permissions['repairs.verify']->id,
            $permissions['analytics.view']->id,
        ]);
        $roles['field_officer']->permissions()->sync([
            $permissions['inspections.view']->id,
            $permissions['observations.create']->id,
            $permissions['evidence.upload']->id,
        ]);
        $roles['maintenance_officer']->permissions()->sync([
            $permissions['work_orders.view']->id,
            $permissions['work_orders.update']->id,
            $permissions['work_orders.submit_verification']->id,
        ]);
        $roles['analyst']->permissions()->sync([
            $permissions['analytics.view']->id,
            $permissions['analytics.export']->id,
        ]);

        // 3. Provision Default Accounts (PRD Section 4.2)
        $usersData = [
            [
                'username' => 'admin',
                'name' => 'System Administrator',
                'email' => 'admin@surabaya.go.id',
                'password' => 'password',
                'role' => 'admin',
            ],
            [
                'username' => 'supervisor',
                'name' => 'Bambang Supriyadi (Supervisor)',
                'email' => 'supervisor@surabaya.go.id',
                'password' => 'password',
                'role' => 'supervisor',
            ],
            [
                'username' => 'field',
                'name' => 'Rahmat Hidayat (Field Officer)',
                'email' => 'field@surabaya.go.id',
                'password' => 'password',
                'role' => 'field_officer',
            ],
            [
                'username' => 'maintenance',
                'name' => 'Tim Reaksi Cepat PU (Maintenance)',
                'email' => 'maintenance@surabaya.go.id',
                'password' => 'password',
                'role' => 'maintenance_officer',
            ],
            [
                'username' => 'analyst',
                'name' => 'Dewi Lestari (Analyst)',
                'email' => 'analyst@surabaya.go.id',
                'password' => 'password',
                'role' => 'analyst',
            ],
        ];

        foreach ($usersData as $ud) {
            $user = User::updateOrCreate(
                ['username' => $ud['username']],
                [
                    'name' => $ud['name'],
                    'email' => $ud['email'],
                    'password' => Hash::make($ud['password']),
                    'is_active' => true,
                ]
            );
            $user->roles()->sync([$roles[$ud['role']]->id]);
        }
    }
}
