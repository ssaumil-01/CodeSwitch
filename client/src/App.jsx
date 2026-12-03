import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import SearchPage from './pages/SearchPage';
import SectionPage from './pages/SectionPage';
import AnnotatePage from './pages/AnnotatePage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<SearchPage />} />
        <Route path="sections/:id" element={<SectionPage />} />
        <Route path="annotate" element={<AnnotatePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
