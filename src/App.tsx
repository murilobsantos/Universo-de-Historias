import React, { useEffect } from 'react';
import {
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';
import Welcome from './pages/Welcome';
import { AnimatePresence, motion } from 'framer-motion';
import Home from './pages/Home';
import Category from './pages/Category';
import StoryDetail from './pages/StoryDetail';
import StoryPreview from './pages/StoryPreview';
import ChapterReader from './pages/ChapterReader';
import NewStory from './pages/NewStory';
import EditStory from './pages/EditStory';
import Login from './pages/Login';
import Reader from './pages/Reader';
import Profile from './pages/Profile';
import CustomizationShop from './pages/CustomizationShop';
import SearchResults from './pages/SearchResults';
import Favorites from './pages/Favorites';
import About from './pages/About';
import TermsAndPrivacy from './pages/TermsAndPrivacy';
import Contact from './pages/Contact';
import Support from './pages/Support';
import Founders from './pages/Founders';
import Maintenance from './pages/Maintenance';
import NotFound from './pages/NotFound';
import Header from './components/Header';
import Footer from './components/Footer';

const PAGE_TITLES: Record<string, string> = {
  '/welcome': 'Universo de Histórias — Toda história merece um lugar',
  '/home': 'Explorar histórias · Universo de Histórias',
  '/login': 'Entrar · Universo de Histórias',
  '/nova': 'Escrever história · Universo de Histórias',
  '/upload-story': 'Escrever história · Universo de Histórias',
  '/search': 'Busca · Universo de Histórias',
  '/favorites': 'Favoritos · Universo de Histórias',
  '/about': 'Sobre · Universo de Histórias',
  '/terms': 'Termos e privacidade · Universo de Histórias',
  '/contact': 'Contato · Universo de Histórias',
  '/support': 'Apoiar o projeto · Universo de Histórias',
  '/founders': 'Fundadores · Universo de Histórias',
  '/customization': 'Personalização · Universo de Histórias',
};

function App() {
  const location = useLocation();

  useEffect(() => {
    // Analytics próprio e anônimo: não bloqueia render, falha em silêncio.
    try {
      const payload = JSON.stringify({
        path: location.pathname,
        referrer: document.referrer || '',
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/track', new Blob([payload], { type: 'application/json' }));
      } else {
        fetch('/api/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // silencioso por design
    }
  }, [location.pathname]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    document.title = PAGE_TITLES[location.pathname]
      || (location.pathname.startsWith('/previa/') ? 'Prévia · Universo de Histórias'
        : location.pathname.startsWith('/story/') ? 'História · Universo de Histórias'
        : location.pathname.startsWith('/profile/') ? 'Perfil · Universo de Histórias'
        : location.pathname.startsWith('/category/') ? 'Categoria · Universo de Histórias'
        : 'Universo de Histórias');
  }, [location.pathname]);
  return (
    <>
      <Header />
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          className="min-h-screen pt-16"
          initial={{ opacity: 0, x: -100 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 100 }}
          transition={{ duration: 0.3 }}
        >
          <Routes location={location}>
            <Route path="/" element={<Navigate to="/welcome" />} />
            <Route path="/welcome" element={<Welcome />} />
            <Route path="/home" element={<Home />} />
            <Route path="/category/:category" element={<Category />} />
            <Route path="/story/:id" element={<StoryDetail />} />
            <Route path="/previa/:id" element={<StoryPreview />} />
            <Route path="/story/:id/chapter/:chapterId" element={<ChapterReader />} />
            <Route path="/reader/:id" element={<Reader />} />
            <Route path="/login" element={<Login />} />
            <Route path="/customization" element={<CustomizationShop />} />
            <Route path="/nova" element={<NewStory />} />
            <Route path="/upload-story" element={<NewStory />} />
            <Route path="/editar/:id" element={<EditStory />} />
            <Route path="/search" element={<SearchResults />} />
            <Route path="/favorites" element={<Favorites />} />
            <Route path="/about" element={<About />} />
            <Route path="/terms" element={<TermsAndPrivacy />} />
            <Route path="/contact" element={<Contact />} />
          <Route path="/support" element={<Support />} />
          <Route path="/founders" element={<Founders />} />
          {import.meta.env.VITE_MAINTENANCE_MODE === 'true' && (
            <Route path="/maintenance" element={<Maintenance />} />
          )}
            <Route path="/profile/author/:id" element={<Profile />} />
            <Route path="/profile/reader/:id" element={<Profile />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
      <Footer />
    </>
  );
}

export default App;
