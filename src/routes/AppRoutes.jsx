import { Routes, Route, Navigate } from 'react-router-dom'
import { ROLES } from '@/constants/roles'
import ProtectedRoute from './ProtectedRoute'
import RoleRoute from './RoleRoute'

// Layout & Pages
import { MainLayout } from '@/components/layout'
import Login from '@/pages/auth/Login'
import Dashboard from '@/pages/shared/Dashboard'
import Documents from '@/pages/shared/Documents'
import DocumentDetail from '@/pages/shared/DocumentDetail'
import MyAccess from '@/pages/shared/MyAccess'
import MyRequests from '@/pages/shared/MyRequests'
import Notifications from '@/pages/shared/Notifications'
import Validations from '@/pages/admin-dept/Validations'
import GrantAccess from '@/pages/admin-dept/GrantAccess'
import CrossDept from '@/pages/admin-dept/CrossDept'
import CrossDeptRequests from '@/pages/super-admin/CrossDeptRequests'
import ForbiddenPage from '@/pages/shared/ForbiddenPage'
import NotFoundPage from '@/pages/shared/NotFoundPage'
import PlaceholderPage from '@/pages/shared/PlaceholderPage'
import DesignSystemPage from '@/pages/shared/DesignSystemPage'

export default function AppRoutes() {
  return (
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
          <Route path="/notifications" element={<Notifications />} />
          <Route
            path="/profile"
            element={
              <PlaceholderPage
                title="Mon Profil"
                description="Paramètres de votre compte et informations d'affectation"
              />
            }
          />

          {/* Design system explorer inside layout */}
          <Route path="/design-system" element={<DesignSystemPage />} />

          {/* Admin routes (admin_dept & super_admin) */}
          <Route
            element={
              <RoleRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN_DEPT]} />
            }
          >
            <Route path="/validations" element={<Validations />} />
            <Route
              path="/employees"
              element={
                <PlaceholderPage
                  title="Gestion des Employés"
                  description="Consultez et administrez les comptes des collaborateurs de votre département"
                />
              }
            />
            <Route path="/grant-access" element={<GrantAccess />} />
            <Route path="/cross-dept" element={<CrossDept />} />
          </Route>

          {/* Super admin only routes */}
          <Route element={<RoleRoute allowedRoles={[ROLES.SUPER_ADMIN]} />}>
            <Route
              path="/departments"
              element={
                <PlaceholderPage
                  title="Gestion des Départements"
                  description="Créez des départements et nommez leurs administrateurs dédiés"
                />
              }
            />
            <Route path="/cross-dept-requests" element={<CrossDeptRequests />} />
            <Route
              path="/audit"
              element={
                <PlaceholderPage
                  title="Journal d'audit global"
                  description="Historique immuable de toutes les actions, connexions et validations"
                />
              }
            />
          </Route>
        </Route>
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  )
}
