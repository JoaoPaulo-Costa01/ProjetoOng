import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { AnimalsPage } from './pages/AnimalsPage';
import { NewAnimalPage } from './pages/NewAnimalPage';
import { AnimalDetailPage } from './pages/AnimalDetailPage';
import { EditAnimalPage } from './pages/EditAnimalPage';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/animals" element={<AnimalsPage />} />
            <Route path="/animals/new" element={<NewAnimalPage />} />
            <Route path="/animals/:id/edit" element={<EditAnimalPage />} />
            <Route path="/animals/:id" element={<AnimalDetailPage />} />
          </Route>

          <Route path="/" element={<Navigate to="/animals" replace />} />
          <Route path="*" element={<Navigate to="/animals" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
