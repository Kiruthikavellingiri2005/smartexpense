import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import GroupsPage from './pages/GroupsPage';
import GroupDetailPage from './pages/GroupDetailPage';
import ExpensesPage from './pages/ExpensesPage';
import SettlementsPage from './pages/SettlementsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ProfilePage from './pages/ProfilePage';
import VideosPage from './pages/VideosPage';
import VideoUploadPage from './pages/VideoUploadPage';
import VideoWatchPage from './pages/VideoWatchPage';
import LoadingSpinner from './components/LoadingSpinner';

function IndexRoute() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner label="Loading SmartExpense..." />
      </div>
    );
  }
  return isAuthenticated ? <DashboardPage /> : <HomePage />;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            {/* Full-bleed website pages (Video Hero -> Sections -> Footer) */}
            <Route element={<Layout fullBleed />}>
              <Route path="/" element={<IndexRoute />} />
              <Route path="/home" element={<HomePage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Auth pages with unified sticky Header & Footer */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />

            {/* Wide webpage inner workspace pages */}
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/groups" element={<GroupsPage />} />
              <Route path="/groups/:groupId" element={<GroupDetailPage />} />
              <Route path="/expenses" element={<ExpensesPage />} />
              <Route path="/settlements" element={<SettlementsPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/videos" element={<VideosPage />} />
              <Route path="/videos/upload" element={<VideoUploadPage />} />
              <Route path="/videos/:videoId" element={<VideoWatchPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
