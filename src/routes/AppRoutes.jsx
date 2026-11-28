import { Routes, Route, Navigate } from 'react-router-dom'
import { ROLES } from '@/constants/roles'
import ProtectedRoute from './ProtectedRoute'
import RoleRoute from './RoleRoute'

// Layout & Pages
import { MainLayout } from '@/components/layout'
import Login from '@/pages/auth/Login'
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
          <Route
            path="/"
            element={
              <PlaceholderPage
                title="Tableau de bord"
                description="Vue d'ensemble de vos activités, statistiques et alertes documentaires"
              />
            }
          />
          <Route
            path="/documents"
            element={
              <PlaceholderPage
                title="Documents"
                description="Consultez, téléversez et gérez les documents selon vos permissions"
              />
            }
          />
          <Route
            path="/documents/:id"
            element={
              <PlaceholderPage
                title="Détail du document"
                description="Historique des versions, prévisualisation et gestion des accès"
              />
            }
          />
          <Route
            path="/notifications"
            element={
              <PlaceholderPage
                title="Notifications"
                description="Consultez l'historique de vos alertes, demandes de validation et accès"
              />
            }
          />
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
            <Route
              path="/validations"
              element={
                <PlaceholderPage
                  title="Validations"
                  description="Validez ou refusez les documents soumis et les nouvelles versions"
                  badge="Priorité haute"
                />
              }
            />
            <Route
              path="/employees"
              element={
                <PlaceholderPage
                  title="Gestion des Employés"
                  description="Consultez et administrez les comptes des collaborateurs de votre département"
                />
              }
            />
            <Route
              path="/grant-access"
              element={
                <PlaceholderPage
                  title="Attribution d'accès temporaires"
                  description="Accordez des accès temporaires en lecture ou modification avec date d'expiration"
                />
              }
            />
            <Route
              path="/cross-dept"
              element={
                <PlaceholderPage
                  title="Accès inter-département"
                  description="Initiez et suivez les demandes d'accès à des documents d'autres départements"
                />
              }
            />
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
            <Route
              path="/cross-dept-requests"
              element={
                <PlaceholderPage
                  title="Demandes inter-départementales"
                  description="Arbitrez et approuvez les demandes d'accès entre départements"
                />
              }
            />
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
