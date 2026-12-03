import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { NavigatorProvider } from './navigation';
import { OfflineBanner, RootScreen } from './screens/Root';
import './styles.css';
import { UiProvider } from './ui';
import { installFlexGapFallback } from './utils/flexGap';

installFlexGapFallback();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Cadre de téléphone : l'application garde sa mise en page mobile sur ordinateur. */}
    <div className="app-frame">
      <UiProvider>
        <OfflineBanner />
        <div className="app-body">
          <NavigatorProvider root={<RootScreen />} />
        </div>
      </UiProvider>
    </div>
  </StrictMode>,
);
