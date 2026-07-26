import React from 'react';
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
import Header from './components/Header';
import Footer from './components/Footer';

function App() {
  const location = useLocation();
  console.log("App component rendering");
  return (
    <>
      <Header />
      <AnimatePresence>
        <motion.main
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
          </Routes>
        </motion.main>
      </AnimatePresence>
      <Footer />
    </>
  );
}

export default App;
