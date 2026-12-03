import {
  MdCreditCard,
  MdHome,
  MdLocalGasStation,
  MdOutlineCreditCard,
  MdOutlineHome,
  MdOutlineLocalGasStation,
  MdOutlinePerson,
  MdOutlineShoppingBag,
  MdPerson,
  MdShoppingBag,
} from 'react-icons/md';

import { useAppState } from '../state/appState';
import { PayActionContext, ShellInsetContext } from '../widgets/scaffold';
import { NAV_INSET, ZenBottomNav, type ZenNavItem } from '../widgets/ZenBottomNav';
import { CardsScreen } from './CardsScreen';
import { HomeScreen } from './HomeScreen';
import { MoreScreen } from './MoreScreen';
import { OrdersScreen } from './OrdersScreen';
import { useStartQrPayment } from './QrPayScreens';
import { StationsScreen } from './StationsScreen';

const items: ZenNavItem[] = [
  { label: 'Cartes', icon: MdOutlineCreditCard, activeIcon: MdCreditCard },
  { label: 'Stations', icon: MdOutlineLocalGasStation, activeIcon: MdLocalGasStation },
  { label: 'Accueil', icon: MdOutlineHome, activeIcon: MdHome },
  { label: 'Cmdes', icon: MdOutlineShoppingBag, activeIcon: MdShoppingBag },
  { label: 'Profil', icon: MdOutlinePerson, activeIcon: MdPerson },
];

const screens = [CardsScreen, StationsScreen, HomeScreen, OrdersScreen, MoreScreen];

/** Les cinq onglets restent montés (IndexedStack) : chacun garde son état. */
export function Shell() {
  const state = useAppState();
  const pay = useStartQrPayment();
  return (
    <PayActionContext.Provider value={pay}>
      <ShellInsetContext.Provider value={NAV_INSET}>
        <div className="shell">
          {screens.map((Screen, i) => (
            <div key={i} className="shell-tab" style={{ display: i === state.tab ? undefined : 'none' }}>
              <Screen />
            </div>
          ))}
          <ZenBottomNav items={items} index={state.tab} onSelected={(i) => state.setTab(i)} />
        </div>
      </ShellInsetContext.Provider>
    </PayActionContext.Provider>
  );
}
