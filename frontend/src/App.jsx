// src/App.jsx
import React from 'react';
import {
  Provider as AppBridgeProvider,
  NavigationMenu,
} from '@shopify/app-bridge-react';
import { AppProvider as PolarisProvider } from '@shopify/polaris';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';

// ---------- NEW refactor pages (separate folder; explicit .tsx imports) ----------
import NewDashboard from './new-pages/Dashboard.tsx';
import NewWhatsAppButton from './new-pages/WhatsAppButton.tsx';
import AutomationHub from './new-pages/AutomationHub.tsx';
import AutomationAcr from './new-pages/AutomationAcr.tsx';
import AutomationOrderConfirmation from './new-pages/AutomationOrderConfirmation.tsx';
import AutomationOrderUpsell from './new-pages/AutomationOrderUpsell.tsx';
import AIChatbotSetup from './new-pages/AIChatbotSetup.tsx';
import NewCampaigns from './new-pages/Campaigns.tsx';
import CampaignBuilder from './new-pages/CampaignBuilder.tsx';
import ManualMessages from './new-pages/ManualMessages.tsx';
import PlansPage from './new-pages/Plans.tsx';
import SettingsPage from './new-pages/Settings.tsx';

// ---------- Token bootstrapper for real driver (safe in mock mode too) ----------
import { getSessionToken } from '@shopify/app-bridge-utils';
import { useAppBridge } from '@shopify/app-bridge-react';
import { setTokenResolver, setShopDomain } from './utils/http';

function AppBootstrapper({ children }) {
  const app = useAppBridge();
  React.useEffect(() => {
    // always attach a fresh App Bridge session token for every request
    setTokenResolver(() => getSessionToken(app));
    // also stash the shop domain so the client can send it as a header if needed
    const shop =
      new URLSearchParams(window.location.search).get('shop') ||
      (window).shopOrigin ||
      '';
    if (shop) setShopDomain(shop);
  }, [app]);

  return <>{children}</>;
}

function getHostParam() {
  const url = new URL(window.location.href);
  return url.searchParams.get('host') || '';
}

function Shell() {
  return (
    <Routes>
      {/* New routes (NEW implementations using centralized data layer) */}
      <Route path="/admin" element={<NewDashboard />} />
      <Route path="/new/dashboard" element={<NewDashboard />} />
      <Route path="/new/wa-button" element={<NewWhatsAppButton />} />
      <Route path="/new/automations" element={<AutomationHub />} />
      <Route
        path="/new/automations/acr/setup"
        element={<AutomationAcr mode="setup" />}
      />
      <Route
        path="/new/automations/acr/configure/:id?"
        element={<AutomationAcr mode="configure" />}
      />
      <Route
        path="/new/automations/order-confirmation/setup"
        element={<AutomationOrderConfirmation />}
      />
      <Route
        path="/new/automations/order-confirmation/configure/:id?"
        element={<AutomationOrderConfirmation />}
      />
      <Route
        path="/new/automations/order-upsell/setup"
        element={<AutomationOrderUpsell />}
      />
      <Route
        path="/new/automations/order-upsell/configure/:id?"
        element={<AutomationOrderUpsell />}
      />
      <Route path="/new/chatbot-setup" element={<AIChatbotSetup />} />
      <Route path="/new/campaigns" element={<NewCampaigns />} />
      <Route path="/new/campaigns/new" element={<CampaignBuilder />} />
      <Route path="/new/campaigns/:id/edit" element={<CampaignBuilder />} />
      <Route path="/new/manual" element={<ManualMessages />} />
      <Route path="/new/plans" element={<PlansPage />} />
      <Route path="/new/settings" element={<SettingsPage />} />

      {/* Fallback */}
      <Route
        path="*"
        element={
          <div style={{ padding: 20 }}>
            Page not found. <Link to="/admin">Dashboard</Link>.
          </div>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppBridgeProvider
        config={{
          apiKey: import.meta.env.VITE_SHOPIFY_API_KEY,
          host: getHostParam(),
          forceRedirect: true,
        }}
      >
        <PolarisProvider i18n={{}}>
          {/* Shopify admin left sidebar */}
          <NavigationMenu
            navigationLinks={[
              { label: 'Dashboard', destination: '/new/dashboard' },
              { label: 'WhatsApp Button', destination: '/new/wa-button' },
              { label: 'Automations', destination: '/new/automations' },
              { label: 'Campaigns', destination: '/new/campaigns' },
              { label: 'AI Chatbot', destination: '/new/chatbot-setup' },
              { label: 'Manual Messages', destination: '/new/manual' },
              { label: 'Plans', destination: '/new/plans' },
              { label: 'Settings', destination: '/new/settings' },
            ]}
          />
          <AppBootstrapper>
            <Shell />
          </AppBootstrapper>
        </PolarisProvider>
      </AppBridgeProvider>
    </BrowserRouter>
  );
}
