import { useAppState } from '../state/appState';
import { useOnline } from '../utils/online';
import { WelcomeScreen } from './AuthScreens';
import { Shell } from './Shell';

/** Racine de la pile : l'accueil des visiteurs, ou les onglets une fois connecté. */
export function RootScreen() {
  const { account, booting } = useAppState();
  // Session enregistrée : on attend le compte avant de choisir l'écran.
  if (booting) {
    return (
      <div style={{ flex: 1, minHeight: 400, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <img src="assets/images/logo_ring.png" alt="ZenFamili" width={72} height={72} />
      </div>
    );
  }
  return account ? <Shell /> : <WelcomeScreen />;
}

/** Bandeau « Pas de connexion » en haut de l'application. */
export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div className="offline-banner" role="status">
      Pas de connexion — paiements, commandes et scan indisponibles
    </div>
  );
}
