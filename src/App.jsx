import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Login            from './pages/Login';
import Register         from './pages/Register';
import Onboarding       from './pages/Onboarding';
import Dashboard        from './pages/Dashboard';
import ExpertsPage      from './pages/ExpertsPage';
import ConsultationPage from './pages/ConsultationPage';
import CalendarPage     from './pages/CalendarPage';
import EmergencyPage    from './pages/EmergencyPage';
import ProfilePage      from './pages/ProfilePage';
import ExpertDashboard  from './pages/ExpertDashboard';
import ChatConsultation from './pages/ChatConsultation';
import ApiKeyDashboard  from './pages/ApiKeyDashboard';
import AdminDashboard   from './pages/AdminDashboard';
import AdminLogin       from './pages/AdminLogin';

function ProtectedRoute() {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
}

function AchieverRoute() {
  const { role } = useAuthStore();
  return role === 'achiever' ? <Outlet /> : <Navigate to="/expert-dashboard" replace />;
}

function ExpertRoute() {
  const { role, isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/admin/login" replace />;
  return role === 'expert' ? <Outlet /> : <Navigate to="/admin/login" replace />;
}

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-900 via-[#060e1f] to-dark-900 text-white">
      <Routes>
        {/* Public */}
        <Route path="/login"      element={<Login />} />
        <Route path="/register"   element={<Register />} />
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Protected */}
        <Route element={<ProtectedRoute />}>
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/profile"    element={<ProfilePage />} />
          <Route path="/api-keys"   element={<ApiKeyDashboard />} />
          <Route path="/consult/:consultationId/chat" element={<ChatConsultation />} />

          {/* Achiever routes */}
          <Route element={<AchieverRoute />}>
            <Route path="/"          element={<Dashboard />} />
            <Route path="/experts"   element={<ExpertsPage />} />
            <Route path="/consult"   element={<ConsultationPage />} />
            <Route path="/consult/:expertId" element={<ConsultationPage />} />
            <Route path="/consult/:consultationId/chat" element={<ChatConsultation />} />
            <Route path="/calendar"  element={<CalendarPage />} />
            <Route path="/emergency" element={<EmergencyPage />} />
          </Route>

          {/* Expert routes */}
          <Route element={<ExpertRoute />}>
            <Route path="/expert-dashboard" element={<ExpertDashboard />} />
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
  );
}
