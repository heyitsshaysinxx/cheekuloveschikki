import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/AuthContext';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { LoginPage } from '@/pages/LoginPage';
import { HomePage } from '@/pages/HomePage';
import { CreateMemoryPage } from '@/pages/CreateMemoryPage';
import { MemoryViewerPage } from '@/pages/MemoryViewerPage';
import { AlbumPage } from '@/pages/AlbumPage';
import { CreatePhotostripPage } from '@/pages/CreatePhotostripPage';
import { LoveTreePage } from '@/pages/LoveTreePage';

/**
 * Root application router wrapping all scrapbook pages in authentication protection.
 */
export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Authentication Route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected Scrapbook Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <HomePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/create-memory"
            element={
              <ProtectedRoute>
                <CreateMemoryPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/memories/:id"
            element={
              <ProtectedRoute>
                <MemoryViewerPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/album"
            element={
              <ProtectedRoute>
                <AlbumPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/album/new"
            element={
              <ProtectedRoute>
                <CreatePhotostripPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/love-tree"
            element={
              <ProtectedRoute>
                <LoveTreePage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
