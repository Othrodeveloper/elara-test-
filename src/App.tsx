import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { SplashScreen, LanguageSelectorScreen } from './components/SplashAndLanguage.tsx';
import { Navigation } from './components/Navigation.tsx';
import { Footer } from './components/Footer.tsx';
import { FloatingSupportWidget } from './components/FloatingSupportWidget.tsx';
import { ChannelFollowModal } from './components/ChannelFollowModal.tsx';
import { WelcomeLandingPage } from './pages/WelcomeLandingPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { LearnPage } from './pages/LearnPage.tsx';
import { LibraryPage } from './pages/LibraryPage.tsx';
import { TechPage } from './pages/TechPage.tsx';
import { AiTutorPage } from './pages/AiTutorPage.tsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.tsx';
import { ProfilePage, VerifyCertificatePage } from './pages/ProfileAndVerifyPages.tsx';
import { TeacherPortalPage } from './pages/TeacherPortalPage.tsx';
import { AdminPortalPage } from './pages/AdminPortalPage.tsx';
import {
  AboutAndLegalPage,
  CommunityPage,
  ContactPage,
  HelpCenterPage,
  NewsPage,
  SettingsPage,
} from './pages/ExtraPages.tsx';

const OThroNekamShell: React.FC = () => {
  const { route, hasChosenLanguage, user, sessionChecked } = useApp();
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    return sessionStorage.getItem('othronekam_splash_done') !== '1';
  });

  // Step 1: Rotating radar & sequential words splash screen
  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  // Dedicated Admin Portal runs in its own isolated layout without student nav/footer
  if (route === 'admin') {
    return <AdminPortalPage />;
  }

  // Step 2: Choose language
  if (!hasChosenLanguage && route !== 'verify') {
    return <LanguageSelectorScreen />;
  }

  // Wait for initial session check so signed-in users open straight inside their account
  if (!sessionChecked && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] dark:bg-[#0A0A0A]">
        <div className="w-8 h-8 rounded-full border-2 border-slate-300 dark:border-neutral-700 border-t-[var(--brand-accent)] animate-spin" />
      </div>
    );
  }

  const renderPage = () => {
    // Public routes accessible anytime
    switch (route) {
      case 'verify':
        return <VerifyCertificatePage />;
      case 'about':
        return <AboutAndLegalPage mode="about" />;
      case 'privacy':
        return <AboutAndLegalPage mode="privacy" />;
      case 'terms':
        return <AboutAndLegalPage mode="terms" />;
      case 'contact':
        return <ContactPage />;
      case 'help':
        return <HelpCenterPage />;
      case 'settings':
        return <SettingsPage />;
      case 'login':
        return user ? <HomePage /> : <LoginPage />;
      case 'register':
        return user ? <HomePage /> : <RegisterPage />;
      default:
        break;
    }

    // Step 3: Before registering/signing in, 'home' opens WelcomeLandingPage (no dashboard yet).
    // Any locked section redirects the visitor to register/sign in first.
    if (!user) {
      if (route === 'home') {
        return <WelcomeLandingPage />;
      }
      return <RegisterPage />;
    }

    // Step 5: After registering / signing in, unlock full Home Dashboard and all sections
    switch (route) {
      case 'home':
        return <HomePage />;
      case 'learn':
        return <LearnPage />;
      case 'library':
        return <LibraryPage />;
      case 'tech':
        return <TechPage />;
      case 'profile':
        return <ProfilePage />;
      case 'ai':
        return <AiTutorPage />;
      case 'teacher':
        return <TeacherPortalPage />;
      case 'community':
        return <CommunityPage />;
      case 'news':
        return <NewsPage />;
      default:
        return <HomePage />;
    }
  };

  const showWelcomeFooter = !user && route === 'home';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#0A0A0A] text-[#0A0A0A] dark:text-slate-100">
      <Navigation />
      <main className={route === 'home' ? 'flex-1 pb-24' : 'flex-1 pb-24'}>{renderPage()}</main>
      {showWelcomeFooter && <Footer />}
      <FloatingSupportWidget />
      <ChannelFollowModal />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <OThroNekamShell />
    </AppProvider>
  );
}
