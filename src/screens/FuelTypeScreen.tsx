import { useState } from 'react';
import { MdRadioButtonChecked, MdRadioButtonUnchecked } from 'react-icons/md';

import * as Constants from '../data/constants';
import { ALL_FUELS, type ZenCard } from '../models';
import { useNav } from '../navigation';
import { appState, useLiveCard } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { OutlinedPanel } from '../widgets/common';
import { Scaffold } from '../widgets/scaffold';

export function FuelTypeScreen({ card: initial }: { card: ZenCard }) {
  const card = useLiveCard(initial);
  const nav = useNav();
  const ui = useUi();
  const [selected, setSelected] = useState(card.fuelType);

  const save = () => {
    appState.setFuelType(card, selected);
    nav.pop();
    ui.showMessage('Type de carburant enregistré.');
  };

  return (
    <Scaffold
      centerTitle={false}
      title="Définir type de carburant"
      actions={
        <button type="button" className="text-button" style={{ fontSize: 17, fontWeight: 700 }} onClick={save}>
          Enrégister
        </button>
      }
    >
      <div style={{ padding: 12 }}>
        <OutlinedPanel padding={0}>
          <div style={{ background: ZenColors.tint, borderRadius: '15px 15px 0 0', padding: 16, color: ZenColors.blue }}>
            <div style={{ fontSize: 18, fontWeight: 700 }}>Choisir le type de carburant</div>
            <div style={{ height: 6 }} />
            <div style={{ fontSize: 15, fontWeight: 600, whiteSpace: 'pre-line' }}>
              {'Le type de carburant choisi ici sera le seul que votre ' +
                'Zencard vous permettera de prendre sur une pompe dans ' +
                'une Oasis Zener.\nCeci vous évitera de vous tromper de ' +
                'type de carburant à la pompe'}
            </div>
          </div>
          <div style={{ padding: '14px 12px' }}>
            <FuelOption label={ALL_FUELS} selected={selected === ALL_FUELS} onClick={() => setSelected(ALL_FUELS)} />
            {Constants.fuels.map(([name, logo]) => (
              <FuelOption key={name} label={name} logo={logo} selected={selected === name} onClick={() => setSelected(name)} />
            ))}
          </div>
        </OutlinedPanel>
      </div>
    </Scaffold>
  );
}

function FuelOption(props: { label: string; logo?: string; selected: boolean; onClick: () => void }) {
  const { selected, logo } = props;
  const foreground = selected ? '#fff' : ZenColors.ink;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      className="tappable"
      onClick={props.onClick}
      style={{
        width: '100%',
        padding: '16px 12px',
        borderRadius: 12,
        background: selected ? ZenColors.blue : 'transparent',
        display: 'flex',
        alignItems: 'center',
        textAlign: 'left',
      }}
    >
      {logo && (
        <>
          <img src={logo} alt="" width={58} height={38} style={{ borderRadius: 6, objectFit: 'scale-down' }} />
          <span style={{ width: 12 }} />
        </>
      )}
      <span style={{ flex: 1, fontSize: 18, fontWeight: 600, color: foreground }}>{props.label}</span>
      {selected ? <MdRadioButtonChecked size={24} color={foreground} /> : <MdRadioButtonUnchecked size={24} color={foreground} />}
    </button>
  );
}
