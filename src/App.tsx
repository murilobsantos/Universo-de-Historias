import React, { Suspense, lazy, useEffect } from 'react';
import {
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';
import Welcome from './pages/Welcome';
import { AnimatePresence, motion } from 'framer-motion';
const Home = lazy(() => import('./pages/Home'));
const Category = lazy(() => import('./pages/Category'));
const StoryDetail = lazy(() => import('./pages/StoryDetail'));
const StoryPreview = lazy(() => import('./pages/StoryPreview'));
const ChapterReader = lazy(() => import('./pages/ChapterReader'));
const NewStory = lazy(() => import('./pages/NewStory'));
const EditStory = lazy(() => import('./pages/EditStory'));
const Login = lazy(() => import('./pages/Login'));
const Reader = lazy(() => import('./pages/Reader'));
const Profile = lazy(() => import('./pages/Profile'));
const CustomizationShop = lazy(() => import('./pages/CustomizationShop'));
const SearchResults = lazy(() => import('./pages/SearchResults'));
const Favorites = lazy(() => import('./pages/Favorites'));
const About = lazy(() => import('./pages/About'));
const TermsAndPrivacy = lazy(() => import('./pages/TermsAndPrivacy'));
const AdminReports = lazy(() => import('./pages/AdminReports'));
const AdminAnalytics = lazy(() => import('./pages/AdminAnalytics'));
const Contact = lazy(() => import('./pages/Contact'));
const Support = lazy(() => import('./pages/Support'));
const Founders = lazy(() => import('./pages/Founders'));
const Maintenance = lazy(() => import('./pages/Maintenance'));
const NotFound = lazy(() => import('./pages/NotFound'));
import Header from './components/Header';
import { trackPageview } from './visitorAnalytics';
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
  '/regras': 'Regras de publicação · Universo de Histórias',
  '/termos': 'Termos de uso · Universo de Histórias',
  '/privacidade': 'Privacidade · Universo de Histórias',
  '/admin/denuncias': 'Moderação — denúncias · Universo de Histórias',
  '/admin/analytics': 'Funil de leitura · Universo de Histórias',
  '/contact': 'Contato · Universo de Histórias',
  '/support': 'Apoiar o projeto · Universo de Histórias',
  '/founders': 'Fundadores · Universo de Histórias',
  '/customization': 'Personalização · Universo de Histórias',
};

function App() {
  const location = useLocation();

  useEffect(() => {
    // Analytics próprio e anônimo (visitorId aleatório + origem/UTM):
    // não bloqueia render, falha em silêncio. Ver visitorAnalytics.ts.
    trackPageview(location.pathname);
  }, [location.pathname]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    document.title = PAGE_TITLES[location.pathname]
      || (location.pathname.startsWith('/previa/') ? 'Prévia · Universo de Histórias'
        : location.pathname.startsWith('/story/') ? 'História · Universo de Histórias'
        : location.pathname.startsWith('/autor/') ? 'Pavilhão do autor · Universo de Histórias'
        : location.pathname.startsWith('/profile/') ? 'Perfil · Universo de Histórias'
        : location.pathname.startsWith('/category/') ? 'Categoria · Universo de Histórias'
        : 'Universo de Histórias');
  }, [location.pathname]);
  return (
    <>
      <a href="#conteudo" className="uh-skip-link">Pular para o conteúdo</a>
      <Header />
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          id="conteudo"
          tabIndex={-1}
          className="min-h-screen pt-16"
          initial={{ opacity: 0, x: -100 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 100 }}
          transition={{ duration: 0.3 }}
        >
          <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-400">Abrindo o arquivo…</div>}>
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
            <Route path="/regras" element={<TermsAndPrivacy pagina="regras" />} />
            <Route path="/termos" element={<TermsAndPrivacy pagina="termos" />} />
            <Route path="/privacidade" element={<TermsAndPrivacy pagina="privacidade" />} />
            <Route path="/admin/denuncias" element={<AdminReports />} />
            <Route path="/admin/analytics" element={<AdminAnalytics />} />
            <Route path="/contact" element={<Contact />} />
          <Route path="/support" element={<Support />} />
          <Route path="/founders" element={<Founders />} />
          {import.meta.env.VITE_MAINTENANCE_MODE === 'true' && (
            <Route path="/maintenance" element={<Maintenance />} />
          )}
            <Route path="/autor/:username" element={<Profile />} />
            <Route path="/profile/author/:id" element={<Profile />} />
            <Route path="/profile/reader/:id" element={<Profile />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>
      <Footer />
    </>
  );
}

export default App;
