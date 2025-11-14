import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import AppLayout from '@/components/AppLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import LoginPage from '@/pages/LoginPage';
import DashboardPage from '@/pages/DashboardPage';
import DealAnalysisPage from '@/pages/DealAnalysisPage';
import ComparePage from '@/pages/ComparePage';
//import ChatPage from '@/pages/ChatPage';
import AdminPage from '@/pages/AdminPage';
import MarketFeedPage from '@/pages/MarketFeedPage';
import LandingPage from '@/pages/LandingPage';
import { Toaster } from '@/components/ui/Toaster';
import UserGuidePage from '@/pages/UserGuidePage';

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Protected App Layout */}
          <Route path="/app" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/app/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="deal/:dealId" element={<DealAnalysisPage />} />
            <Route path="compare" element={<ComparePage />} />
            {/* <Route path="chat" element={<ChatPage />} /> */}
            <Route path="feed" element={<MarketFeedPage />} />
            <Route path="admin" element={<AdminPage />} />
            <Route path="manual" element={<UserGuidePage />} />
          </Route>

          {/* Optional top-level route for direct access */}
          <Route path="/deal/:dealId" element={<ProtectedRoute><DealAnalysisPage /></ProtectedRoute>} />

          {/* 404 Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
