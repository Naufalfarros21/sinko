import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProgressProvider } from './context/ProgressContext';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import KanaPage from './pages/KanaPage';
import KotobaPage from './pages/KotobaPage';
import BunpouPage from './pages/BunpouPage';
import KanjiPage from './pages/KanjiPage';
import ComingSoonPage from './pages/ComingSoonPage';

export default function App() {
  return (
    <ProgressProvider>
      <HashRouter>
        <div className="app-shell">
          <Header />
          <main className="main-container">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/kana" element={<KanaPage />} />
              <Route path="/kotoba" element={<KotobaPage />} />
              <Route path="/bunpou" element={<BunpouPage />} />
              <Route path="/kanji" element={<KanjiPage />} />
              <Route path="/coming-soon" element={<ComingSoonPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </HashRouter>
    </ProgressProvider>
  );
}
