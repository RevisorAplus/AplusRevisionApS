import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnnualOrderRedirect } from './pages/AnnualOrderRedirect';
import { LanguageProvider } from './LanguageContext';
import { FlowLayout, Layout } from './components/Layout';
import { ScrollToTop } from './components/ScrollToTop';
import { HomePage } from './pages/HomePage';
import { ServicesPage } from './pages/ServicesPage';
import { BogforingPage, LoenPage, MomsPage } from './pages/ServicePage';
import { AnnualPage } from './pages/AnnualPage';
import { AdvisoryPage } from './pages/AdvisoryPage';
import { PricingPage } from './pages/PricingPage';
import { SkatFristerPage } from './pages/SkatFristerPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { SignupPage } from './pages/SignupPage';
import { AdvisoryBookPage } from './pages/AdvisoryBookPage';
import { DatabehandlerPage, VilkaarPage } from './pages/TermsPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OLD_URLS } from './redirects';

function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <ScrollToTop />
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="ydelser" element={<ServicesPage />} />
            <Route path="bogforing" element={<BogforingPage />} />
            <Route path="moms" element={<MomsPage />} />
            <Route path="loen" element={<LoenPage />} />
            <Route path="aarsregnskab" element={<AnnualPage />} />
            <Route path="raadgivning" element={<AdvisoryPage />} />
            <Route path="priser" element={<PricingPage />} />
            <Route path="skat-frister" element={<SkatFristerPage />} />
            <Route path="om-os" element={<AboutPage />} />
            <Route path="kontakt" element={<ContactPage />} />
            <Route path="vilkaar-og-betingelser" element={<VilkaarPage />} />
            <Route path="databehandleraftale" element={<DatabehandlerPage />} />
            <Route path="privatlivspolitik" element={<PrivacyPage />} />
            {Object.entries(OLD_URLS).map(([from, to]) => (
              <Route key={from} path={from.slice(1)} element={<Navigate to={to} replace />} />
            ))}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route element={<FlowLayout />}>
            <Route path="tilmelding" element={<SignupPage />} />
            <Route path="aarsregnskab/bestil" element={<AnnualOrderRedirect />} />
            <Route path="raadgivning/book" element={<AdvisoryBookPage />} />
          </Route>
        </Routes>
      </LanguageProvider>
    </BrowserRouter>
  );
}

export default App;
