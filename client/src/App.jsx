import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import SearchPage from './pages/SearchPage';
import SectionPage from './pages/SectionPage';
import AnnotatePage from './pages/AnnotatePage';
import AuthPage from './pages/AuthPage';
import DecksPage from './pages/DecksPage';
import DeckPage from './pages/DeckPage';
import PracticePage from './pages/PracticePage';
import AboutPage from './pages/AboutPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<SearchPage />} />
        <Route path="sections/:id" element={<SectionPage />} />
        <Route path="annotate" element={<AnnotatePage />} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="decks" element={<ProtectedRoute><DecksPage /></ProtectedRoute>} />
        <Route path="decks/:id" element={<ProtectedRoute><DeckPage /></ProtectedRoute>} />
        <Route path="decks/:id/practice" element={<ProtectedRoute><PracticePage /></ProtectedRoute>} />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
