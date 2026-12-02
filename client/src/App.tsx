import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { usePlatform } from './context/PlatformContext';
import { HomePage } from './pages/public/HomePage';
import { CourseDetailsPage } from './pages/public/CourseDetailsPage';
import {
  CertificateVerifyPage,
  CoursesCatalogPage,
} from './pages/public/PublicPages';
import { LearningPathsPage } from './pages/public/LearningPathsPage';
import { BlogPage } from './pages/public/BlogPage';
import {
  ContactAndHelpPage,
  PricingPage,
} from './pages/public/MorePublicPages';
import { CheckoutPage } from './pages/public/CheckoutPage';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/auth/AuthPages';
import { ProfileSettingsPage } from './pages/account/ProfileSettingsPage';
import { CoursePlayerPage, StudentDashboardPage } from './pages/dashboards/StudentPortal';
import { InstructorHubPage } from './pages/dashboards/InstructorHubPage';
import { AdminDashboardPage } from './pages/dashboards/AdminDashboardPage';
import { ParentDashboardPage, SupportDashboardPage } from './pages/dashboards/ParentSupportPortals';
import { LegalCompliancePage } from './pages/public/LegalCompliancePage';
import { AiAssistantWidget } from './components/common/AiAssistantWidget';
import { DirectChatWidget } from './components/common/DirectChatWidget';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = usePlatform();
  if (loading) return <div className="container" style={{ padding: '3rem' }}><div className="skeleton" style={{ height: '240px' }} /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="container" style={{ padding: '4rem 1.25rem', maxWidth: '640px', textAlign: 'center' }}>
          <div className="card">
            <h2>Something went wrong</h2>
            <p style={{ color: 'var(--muted)' }}>{this.state.message}</p>
            <button type="button" className="btn btn-primary" onClick={() => { this.setState({ hasError: false, message: '' }); window.location.href = '/'; }}>
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <main style={{ flex: 1 }}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/courses" element={<CoursesCatalogPage />} />
          <Route path="/courses/:slug" element={<CourseDetailsPage />} />
          <Route path="/paths" element={<LearningPathsPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/contact" element={<ContactAndHelpPage />} />
          <Route path="/verify" element={<CertificateVerifyPage />} />
          <Route path="/verify/:code" element={<CertificateVerifyPage />} />
          <Route path="/legal" element={<LegalCompliancePage />} />

          {/* Auth Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Account & Profile Settings */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfileSettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user/edit-profile"
            element={
              <ProtectedRoute>
                <ProfileSettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user/edit-profile/*"
            element={
              <ProtectedRoute>
                <ProfileSettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user/public-profile"
            element={
              <ProtectedRoute>
                <ProfileSettingsPage initialTab="public" />
              </ProtectedRoute>
            }
          />

          {/* Role Dashboards */}
          <Route
            path="/student"
            element={
              <ProtectedRoute>
                <StudentDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/learn/:slug"
            element={
              <ProtectedRoute>
                <CoursePlayerPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor"
            element={
              <ProtectedRoute>
                <InstructorHubPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor/create"
            element={
              <ProtectedRoute>
                <InstructorHubPage initialSection="create" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor/grading"
            element={
              <ProtectedRoute>
                <InstructorHubPage initialSection="grading" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/parent"
            element={
              <ProtectedRoute>
                <ParentDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/support"
            element={
              <ProtectedRoute>
                <SupportDashboardPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <DirectChatWidget />
      <AiAssistantWidget />
    </div>
    </AppErrorBoundary>
  );
}
