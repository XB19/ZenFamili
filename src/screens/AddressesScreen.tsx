import { useState } from 'react';
import { MdAddLocationAlt, MdDeleteOutline, MdEdit, MdHome, MdOutlineLocationCity, MdOutlinePlace, MdStar, MdStarBorder } from 'react-icons/md';

import { errorMessage } from '../api/client';
import { userPosition } from '../utils/position';
import type { Address } from '../models';
import { useNav } from '../navigation';
import { useAppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { BottomAction, Checkbox, confirmDialog, IconButton, PillButton, ZenFab, ZenField } from '../widgets/common';
import { Chips, fullPhone, PhoneField, PHONE_LENGTH, StatusPill } from '../widgets/kit';
import { MapView } from '../widgets/MapView';
import { Scaffold } from '../widgets/scaffold';

const suggestions = ['Maison', 'Bureau', 'Famille'];

export function MyAddressesScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const add = () => nav.push(<AddressFormScreen onDone={() => ui.showMessage('Adresse enregistrée.')} />);

  const remove = async (a: Address) => {
    const ok = await confirmDialog(ui, { title: "Supprimer l'adresse", message: `« ${a.name} » sera supprimée.`, action: 'Supprimer', destructive: true });
    if (ok) state.removeAddress(a).catch((e) => ui.showMessage(errorMessage(e)));
  };

  return (
    <Scaffold
      title="Mes adresses"
      background={ZenColors.page}
      fab={state.addresses.length > 0 ? <ZenFab icon={<MdAddLocationAlt size={24} />} label="Ajouter une adresse" onClick={add} /> : undefined}
    >
      {state.addresses.length === 0 ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
          <MdOutlinePlace size={80} color="#DDDDDD" />
          <div style={{ height: 12 }} />
          <div style={{ fontSize: 19, fontWeight: 700, color: '#777' }}>Aucune adresse enregistrée</div>
          <div style={{ fontSize: 15, color: '#A5A5A5', marginTop: 6 }}>Enregistrez vos adresses pour vous faire livrer plus vite.</div>
          <div style={{ height: 18 }} />
          <PillButton label="Ajouter une adresse" onClick={add} />
        </div>
      ) : (
        <div style={{ padding: '6px 14px 100px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {state.addresses.map((a) => (
            <div key={a.id} style={{ background: '#fff', borderRadius: 16, padding: '12px 8px 12px 16px', boxShadow: '0 1px 3px rgba(0,0,0,.15)', display: 'flex', alignItems: 'center', gap: 12 }}>
              <MdHome size={28} color={ZenColors.blue} style={{ flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 16.5, fontWeight: 700 }}>{a.name}</span>
                  {a.isDefault && <StatusPill label="Par défaut" tone="blue" />}
                </div>
                <div style={{ fontSize: 14.5, color: ZenColors.inkSoft }}>{a.district}</div>
                <div style={{ fontSize: 13.5, color: '#6E6E6E' }}>{a.landmark}</div>
              </div>
              <IconButton label={a.isDefault ? 'Adresse par défaut' : 'Choisir par défaut'} color={ZenColors.blue} onClick={() => state.setDefaultAddress(a).catch((e) => ui.showMessage(errorMessage(e)))}>
                {a.isDefault ? <MdStar size={24} /> : <MdStarBorder size={24} />}
              </IconButton>
              <IconButton label="Modifier" color={ZenColors.blue} onClick={() => nav.push(<AddressFormScreen address={a} onDone={() => ui.showMessage('Adresse modifiée.')} />)}>
                <MdEdit size={22} />
              </IconButton>
              <IconButton label="Supprimer" color={ZenColors.danger} onClick={() => remove(a)}>
                <MdDeleteOutline size={24} />
              </IconButton>
            </div>
          ))}
        </div>
      )}
    </Scaffold>
  );
}

/** Nouvelle adresse ou modification : repère à placer sur la carte, quartier,
 * repère en clair et téléphone du destinataire. Avec `offerSave`, l'adresse
 * peut servir à la seule commande en cours. */
export function AddressFormScreen(props: { address?: Address; offerSave?: boolean; onDone: (address: Address, saved: boolean) => void }) {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const account = state.account;
  const existing = props.address;
  const [name, setName] = useState(existing?.name ?? '');
  const [district, setDistrict] = useState(existing?.district ?? '');
  const [landmark, setLandmark] = useState(existing?.landmark ?? '');
  const [dial, setDial] = useState(existing ? existing.phone.split(' ')[0] : (account?.dial ?? '+228'));
  const [phone, setPhone] = useState(existing ? existing.phone.split(' ').slice(1).join('') : (account?.phone ?? ''));
  const [pin, setPin] = useState(existing ? { lat: existing.lat, lng: existing.lng } : userPosition());
  const [save, setSave] = useState(true);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const submit = async () => {
    const e = {
      name: name.trim() === '' ? 'Donnez un nom à cette adresse' : undefined,
      district: district.trim() === '' ? 'Renseignez le quartier' : undefined,
      landmark: landmark.trim() === '' ? 'Un repère aide le livreur à vous trouver' : undefined,
      phone: phone.length !== PHONE_LENGTH ? 'Numéro de téléphone invalide' : undefined,
    };
    setErrors(e);
    if (Object.values(e).some(Boolean)) {
      ui.showMessage('Complétez les champs signalés.');
      return;
    }
    const values = { name: name.trim(), district: district.trim(), landmark: landmark.trim(), phone: fullPhone(dial, phone), ...pin };
    const keep = !props.offerSave || save;
    let address: Address;
    try {
      // Adresse non enregistrée : identifiant négatif, envoyée telle quelle avec la commande.
      address = keep ? await state.saveAddress(values, existing) : { ...values, id: -Date.now(), isDefault: false };
    } catch (err) {
      ui.showMessage(errorMessage(err));
      return;
    }
    nav.pop();
    props.onDone(address, keep);
  };

  return (
    <Scaffold title={existing ? "Modifier l'adresse" : 'Nouvelle adresse'} bottom={<BottomAction label="Valider l'adresse" onClick={submit} />}>
      <MapView pin={pin} user={userPosition()} markers={[]} onTap={setPin} style={{ height: 230, flexShrink: 0 }} />
      <div style={{ padding: '6px 16px', fontSize: 13.5, color: '#6E6E6E' }}>Touchez la carte pour placer le repère sur votre porte.</div>
      <div style={{ padding: '6px 16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Chips
          options={suggestions.map((s) => ({ value: s, label: s }))}
          value={name}
          onChange={(v) => setName(v)}
        />
        <ZenField hint="Nom de l'adresse (Maison, Bureau…)" value={name} onChange={setName} icon={<MdHome size={24} />} error={errors.name} />
        <ZenField hint="Quartier" value={district} onChange={setDistrict} icon={<MdOutlineLocationCity size={24} />} error={errors.district} />
        <ZenField
          hint="Repère (derrière la pharmacie…)"
          value={landmark}
          onChange={setLandmark}
          icon={<MdOutlinePlace size={24} />}
          error={errors.landmark}
          maxLines={2}
        />
        <PhoneField dial={dial} phone={phone} onDial={setDial} onPhone={setPhone} hint="Téléphone du destinataire" error={errors.phone} />
        {props.offerSave && (
          <button type="button" role="checkbox" aria-checked={save} onClick={() => setSave(!save)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 2px', textAlign: 'left' }}>
            <Checkbox checked={save} />
            <span style={{ fontSize: 15.5, fontWeight: 600 }}>Enregistrer cette adresse</span>
          </button>
        )}
      </div>
    </Scaffold>
  );
}
