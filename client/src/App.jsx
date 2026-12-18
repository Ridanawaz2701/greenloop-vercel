import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import SlotsPage from './pages/SlotsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import RequestPage from './pages/RequestPage.jsx';
import MyRequestsPage from './pages/MyRequestsPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import CoordinatorSlotsPage from './pages/CoordinatorSlotsPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<SlotsPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="request" element={<ProtectedRoute roles={['resident']}><RequestPage /></ProtectedRoute>} />
              <Route path="request/:id/edit" element={<ProtectedRoute roles={['resident']}><RequestPage /></ProtectedRoute>} />
              <Route path="my-requests" element={<ProtectedRoute roles={['resident']}><MyRequestsPage /></ProtectedRoute>} />
              <Route path="coordinator" element={<ProtectedRoute roles={['coordinator']}><DashboardPage /></ProtectedRoute>} />
              <Route path="coordinator/slots" element={<ProtectedRoute roles={['coordinator']}><CoordinatorSlotsPage /></ProtectedRoute>} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
