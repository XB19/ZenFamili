import type { ReactNode } from 'react';
import { MdHistory, MdInfo, MdMoney, MdNorthEast, MdRefresh, MdSouthWest } from 'react-icons/md';

import { isCredit, txTitle, type Transaction, type ZenCard } from '../models';
import { useAppState, useLiveCard } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { dateTimeLabel, money, monthLabel } from '../utils/format';
import { EmptyMessage, IconButton, OutlinedPanel } from '../widgets/common';
import { Scaffold, SearchScaffold } from '../widgets/scaffold';

const matches = (tx: Transaction, query: string) =>
  tx.ref.toLowerCase().includes(query) ||
  tx.place.toLowerCase().includes(query) ||
  txTitle(tx).toLowerCase().includes(query);

export function TransactionsScreen({ card: initial }: { card: ZenCard }) {
  const card = useLiveCard(initial);
  useAppState();
  return (
    <SearchScaffold title="Transactions ZenCard" subtitle={`N° ${card.number}`}>
      {(query) => (
        <TransactionList
          items={card.transactions.filter((t) => matches(t, query))}
          showNature
          emptyText="Aucune transaction trouvée."
        />
      )}
    </SearchScaffold>
  );
}

export function RechargesScreen({ card: initial }: { card: ZenCard }) {
  const card = useLiveCard(initial);
  useAppState();
  return (
    <SearchScaffold title="Recharges ZenCard" subtitle={`N° ${card.number}`} background={ZenColors.page}>
      {(query) => (
        <TransactionList
          items={card.transactions.filter((t) => isCredit(t) && matches(t, query))}
          showNature={false}
          emptyText="Aucune recharge trouvée."
        />
      )}
    </SearchScaffold>
  );
}

function TransactionList(props: { items: Transaction[]; showNature: boolean; emptyText: string }) {
  if (props.items.length === 0) return <EmptyMessage>{props.emptyText}</EmptyMessage>;
  return (
    <div style={{ padding: '12px 12px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      {props.items.map((tx) => (
        <TransactionCard key={tx.ref} tx={tx} showNature={props.showNature} />
      ))}
    </div>
  );
}

function TransactionCard({ tx, showNature }: { tx: Transaction; showNature: boolean }) {
  const credit = isCredit(tx);
  const color = credit ? ZenColors.success : ZenColors.danger;
  const tint = credit ? ZenColors.successTint : ZenColors.dangerTint;
  const avatar = showNature ? 38 : 28;
  return (
    <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${color}`, overflow: 'hidden' }}>
      <div style={{ background: tint, padding: 18, paddingLeft: 16, paddingRight: 16, display: 'flex', alignItems: 'center' }}>
        <span style={{ flex: 1, fontSize: 19, fontWeight: 700, color }}>{txTitle(tx)}</span>
        <span style={{ fontSize: 24, fontWeight: 800, letterSpacing: 1, color }}>
          {credit ? '' : '-'}
          {money(tx.amount)}
        </span>
      </div>
      <div style={{ padding: '16px 16px 0', display: 'flex', alignItems: 'center' }}>
        <div style={{ flex: 1 }}>
          <Detail label="N° Ref" value={tx.ref} />
          <Detail label="Date" value={dateTimeLabel(tx.date)} />
          <Detail label="Lieu" value={tx.place} />
        </div>
        <Avatar size={42} color={color}>
          {credit ? <MdSouthWest size={18} color="#fff" /> : <MdNorthEast size={18} color="#fff" />}
        </Avatar>
      </div>
      <div style={{ padding: '14px 16px' }}>
        <div style={{ height: 1, background: color }} />
      </div>
      <div style={{ padding: '0 16px 14px', display: 'flex', alignItems: 'center' }}>
        <Avatar size={avatar} color={ZenColors.slate}>
          {showNature ? <MdInfo size={22} color="#fff" /> : <MdMoney size={15} color="#fff" />}
        </Avatar>
        <div style={{ width: 12 }} />
        <div>
          {showNature && <Detail label="Nature" value={credit ? 'Crédit' : 'Débit'} />}
          <Detail label="Solde" value={`${money(tx.balanceAfter)} XOF`} />
        </div>
      </div>
    </div>
  );
}

function Avatar(props: { size: number; color: string; children: ReactNode }) {
  return (
    <span
      style={{
        width: props.size,
        height: props.size,
        flexShrink: 0,
        borderRadius: '50%',
        background: props.color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {props.children}
    </span>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ fontSize: 15.5, fontWeight: 700, color: '#3D3D3D', whiteSpace: 'pre-wrap' }}>
      <span style={{ color: '#6E6E6E' }}>{label}:  </span>
      {value}
    </div>
  );
}

export function MonthlyRecapScreen({ card: initial }: { card: ZenCard }) {
  const card = useLiveCard(initial);
  useAppState();
  return (
    <SearchScaffold title="Récap Mensuel">
      {(query) => {
        const months = new Map<string, { credit: number; debit: number; count: number }>();
        for (const tx of card.transactions) {
          const month = monthLabel(tx.date);
          if (!month.toLowerCase().includes(query)) continue;
          const current = months.get(month) ?? { credit: 0, debit: 0, count: 0 };
          months.set(month, {
            credit: current.credit + (isCredit(tx) ? tx.amount : 0),
            debit: current.debit + (isCredit(tx) ? 0 : tx.amount),
            count: current.count + 1,
          });
        }
        if (months.size === 0) return <EmptyMessage>Aucune transaction trouvée.</EmptyMessage>;
        return (
          <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[...months.entries()].map(([month, totals]) => (
              <OutlinedPanel key={month} padding={18}>
                <div style={{ fontSize: 19, fontWeight: 700, color: ZenColors.blue }}>{month}</div>
                <div style={{ height: 8 }} />
                <Detail label="Transactions" value={`${totals.count}`} />
                <Detail label="Crédits" value={`${money(totals.credit)} XOF`} />
                <Detail label="Débits" value={`${money(totals.debit)} XOF`} />
              </OutlinedPanel>
            ))}
          </div>
        );
      }}
    </SearchScaffold>
  );
}

export function ConversionsScreen() {
  const ui = useUi();
  return (
    <Scaffold
      title="Historique des conversions"
      actions={
        <>
          <IconButton label="Actualiser" onClick={() => ui.showMessage('Historique à jour.')}>
            <MdRefresh size={27} />
          </IconButton>
          <div style={{ width: 4 }} />
        </>
      }
    >
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <MdHistory size={84} color="#DDDDDD" />
        <div style={{ height: 14 }} />
        <div style={{ fontSize: 19, fontWeight: 700, color: '#777777' }}>Aucun historique disponible</div>
        <div style={{ height: 10 }} />
        <div style={{ fontSize: 16, color: '#A5A5A5' }}>Vous n'avez pas encore converti de points</div>
      </div>
    </Scaffold>
  );
}
