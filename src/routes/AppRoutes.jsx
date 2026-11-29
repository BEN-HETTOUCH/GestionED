import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { ROLES } from '@/constants/roles'
import ProtectedRoute from './ProtectedRoute'
import RoleRoute from './RoleRoute'
import RouteFallback from '@/components/ui/RouteFallback'

// Layout (synchronous for immediate frame)
import { MainLayout } from '@/components/layout'

// Public pages
const Login = lazy(() => import('@/pages/auth/Login'))
const ForbiddenPage = lazy(() => import('@/pages/shared/ForbiddenPage'))
const NotFoundPage = lazy(() => import('@/pages/shared/NotFoundPage'))

// Shared authenticated pages (code-split)
const Dashboard = lazy(() => import('@/pages/shared/Dashboard'))
const Documents = lazy(() => import('@/pages/shared/Documents'))
const DocumentDetail = lazy(() => import('@/pages/shared/DocumentDetail'))
const MyAccess = lazy(() => import('@/pages/shared/MyAccess'))
const MyRequests = lazy(() => import('@/pages/shared/MyRequests'))
const Notifications = lazy(() => import('@/pages/shared/Notifications'))
const Trash = lazy(() => import('@/pages/shared/Trash'))
const Profile = lazy(() => import('@/pages/shared/Profile'))
const DesignSystemPage = lazy(() => import('@/pages/shared/DesignSystemPage'))

// Admin pages
const Validations = lazy(() => import('@/pages/admin-dept/Validations'))
const Employees = lazy(() => import('@/pages/admin-dept/Employees'))
const GrantAccess = lazy(() => import('@/pages/admin-dept/GrantAccess'))
const CrossDept = lazy(() => import('@/pages/admin-dept/CrossDept'))
const AuditLog = lazy(() => import('@/pages/shared/AuditLog'))

// Super admin pages
const Departments = lazy(() => import('@/pages/super-admin/Departments'))
const DepartmentAdmins = lazy(() => import('@/pages/super-admin/DepartmentAdmins'))
const CrossDeptRequests = lazy(() => import('@/pages/super-admin/CrossDeptRequests'))

export default function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/403" element={<ForbiddenPage />} />
        <Route path="/404" element={<NotFoundPage />} />

        {/* Protected routes wrapped in MainLayout */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            {/* Shared routes (all authenticated users) */}
            <Route path="/" element={<Dashboard />} />
            <Route path="/documents" element={<Documents />} />
            <Route path="/documents/:id" element={<DocumentDetail />} />
            <Route path="/my-access" element={<MyAccess />} />
            <Route path="/my-requests" element={<MyRequests />} />
            <Route path="/trash" element={<Trash />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile" element={<Profile />} />

            {/* Design system explorer inside layout */}
            <Route path="/design-system" element={<DesignSystemPage />} />

            {/* Admin routes (admin_dept & super_admin) */}
            <Route
              element={
                <RoleRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN_DEPT]} />
              }
            >
              <Route path="/validations" element={<Validations />} />
              <Route path="/employees" element={<Employees />} />
              <Route path="/grant-access" element={<GrantAccess />} />
              <Route path="/cross-dept" element={<CrossDept />} />
              <Route path="/audit" element={<AuditLog />} />
            </Route>

            {/* Super admin only routes */}
            <Route element={<RoleRoute allowedRoles={[ROLES.SUPER_ADMIN]} />}>
              <Route path="/departments" element={<Departments />} />
              <Route path="/department-admins" element={<DepartmentAdmins />} />
              <Route path="/cross-dept-requests" element={<CrossDeptRequests />} />
            </Route>
          </Route>
        </Route>

        {/* Fallback to 404 */}
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
    </Suspense>
  )
}
