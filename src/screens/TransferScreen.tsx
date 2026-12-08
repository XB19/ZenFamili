import { useState } from 'react';
import { MdAbc, MdCreditCard, MdOutlinePayments, MdPerson } from 'react-icons/md';

import { errorMessage } from '../api/client';
import type { ZenCard } from '../models';
import { useNav } from '../navigation';
import { useAppState, useLiveCard } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { money, tryParseInt } from '../utils/format';
import { BottomAction, OutlinedPanel, ScaleDown, showSuccessSheet, ZenField } from '../widgets/common';
import { Scaffold } from '../widgets/scaffold';
import { ZenCardThumbnail } from '../widgets/ZenCardView';

export function TransferScreen({ card: initial }: { card: ZenCard }) {
  const card = useLiveCard(initial);
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const [amount, setAmount] = useState('');
  const [target, setTarget] = useState('');
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<{ amount?: string; target?: string }>({});

  const submit = async () => {
    const value = tryParseInt(amount) ?? 0;
    const next = {
      amount: value > 0 ? undefined : 'Saisissez un montant valide',
      target: target.length >= 4 ? undefined : 'Saisissez au moins 4 chiffres',
    };
    setErrors(next);
    if (next.amount || next.target) return;
    try {
      await state.transfer(card, value, target);
    } catch (e) {
      ui.showMessage(errorMessage(e));
      return;
    }
    await showSuccessSheet(ui, {
      title: 'Transfert effectué',
      message: `${money(value)} XOF envoyés vers la carte ****${target}.`,
    });
    nav.pop();
  };

  return (
    <Scaffold
      background={ZenColors.page}
      title="Transfert Crédit ZenCard"
      bottom={<BottomAction label="Valider" onClick={submit} />}
    >
      <div style={{ padding: '12px 12px 16px' }}>
        <OutlinedPanel>
          <div style={{ fontSize: 19, fontWeight: 700, color: ZenColors.blue }}>Zencard à débiter</div>
          <div style={{ height: 10 }} />
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <ZenCardThumbnail width={128} />
            <div style={{ width: 16 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <MdPerson size={18} style={{ flexShrink: 0 }} />
                <span style={{ width: 4 }} />
                <span style={{ flex: 1, fontSize: 16, fontWeight: 600 }}>{card.owner}</span>
              </div>
              <ScaleDown>
                <span style={{ fontSize: 14, fontWeight: 700 }}>N: {card.number}</span>
              </ScaleDown>
              <div style={{ height: 6 }} />
              <div style={{ fontSize: 27, fontWeight: 700, color: ZenColors.blue }}>{money(card.balance)} Fcfa</div>
            </div>
          </div>
        </OutlinedPanel>
        <div style={{ height: 26 }} />
        <ZenField
          hint="Montant à débiter"
          value={amount}
          onChange={setAmount}
          inputMode="numeric"
          icon={<MdOutlinePayments size={24} color={ZenColors.blue} />}
          error={errors.amount}
        />
        <div style={{ height: 28 }} />
        <div style={{ fontSize: 16, fontWeight: 600, color: ZenColors.blue }}>Numero de la carte</div>
        <div style={{ height: 6 }} />
        <ZenField
          hint="Saisir les derniers chiffres (4 à 12)"
          value={target}
          onChange={setTarget}
          digitsOnly
          maxLength={12}
          icon={<MdCreditCard size={24} color={ZenColors.blue} />}
          onClear={() => setTarget('')}
          error={errors.target}
        />
        <div style={{ height: 8 }} />
        <ZenField hint="Commentaire" value={comment} onChange={setComment} icon={<MdAbc size={24} color={ZenColors.blue} />} maxLines={2} />
      </div>
    </Scaffold>
  );
}
