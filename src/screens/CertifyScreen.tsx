import { useRef, useState, type ReactNode } from 'react';
import { MdCheckCircle, MdOutlineAddAPhoto } from 'react-icons/md';

import { useNav } from '../navigation';
import { useAppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { ScaleDown, showSuccessSheet } from '../widgets/common';
import { Scaffold } from '../widgets/scaffold';

const titles = ['Numéro de carte', 'Photo du propriétaire', 'Photo verso de la ZenCard'];

export function CertifyScreen() {
  const state = useAppState();
  const card = state.primaryCard;
  const nav = useNav();
  const ui = useUi();
  const [step, setStep] = useState(0);
  const [photos, setPhotos] = useState<(string | null)[]>([null, null]);
  const fileInput = useRef<HTMLInputElement>(null);
  const canContinue = card != null && (step === 0 || photos[step - 1] != null);

  const next = async () => {
    if (step < titles.length - 1) {
      setStep(step + 1);
      return;
    }
    state.requestCertification();
    await showSuccessSheet(ui, {
      title: 'Demande envoyée',
      message: 'Votre demande de certification est en cours de vérification.',
    });
    nav.pop();
  };

  const stepBody = () => {
    if (step === 0) {
      return (
        <div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>ZenCard principale du compte</div>
          <div style={{ height: 14 }} />
          <div style={{ padding: 24, background: '#fff', borderRadius: 12 }}>
            <ScaleDown>
              <span style={{ fontSize: 17, fontWeight: 700, color: ZenColors.blue }}>N. {card?.number ?? '-'}</span>
            </ScaleDown>
          </div>
        </div>
      );
    }
    const photo = photos[step - 1];
    return (
      <button type="button" className="outlined-button" onClick={() => fileInput.current?.click()}>
        {photo == null ? <MdOutlineAddAPhoto size={18} /> : <MdCheckCircle size={18} />}
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{photo ?? 'Choisir une photo'}</span>
      </button>
    );
  };

  return (
    <Scaffold background={ZenColors.lilacPage} title="Certifier mon compte">
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) setPhotos((p) => p.map((v, i) => (i === step - 1 ? file.name : v)));
          e.target.value = '';
        }}
      />
      <div style={{ padding: '24px 22px' }}>
        {titles.map((title, i) => (
          <StepRow key={title} number={i + 1} title={title} active={i === step} reached={i <= step} last={i === titles.length - 1}>
            {i === step && (
              <div>
                {stepBody()}
                <div style={{ height: 18 }} />
                <button type="button" className="filled-button" disabled={!canContinue} onClick={next}>
                  {step === titles.length - 1 ? 'Envoyer' : 'Suivant'}
                </button>
                <div style={{ height: 30 }} />
              </div>
            )}
          </StepRow>
        ))}
      </div>
    </Scaffold>
  );
}

function StepRow(props: { number: number; title: string; active: boolean; reached: boolean; last: boolean; children?: ReactNode }) {
  const color = props.reached ? ZenColors.blue : '#ADABB0';
  return (
    <div style={{ display: 'flex', alignItems: 'stretch' }}>
      <div style={{ width: 36, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span
          style={{
            width: 34,
            height: 34,
            flexShrink: 0,
            borderRadius: '50%',
            background: color,
            color: '#fff',
            fontSize: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {props.number}
        </span>
        {!props.last && (
          <span style={{ flex: 1, width: 1.5, minHeight: 34, margin: '4px 0', background: props.active ? ZenColors.blue : '#C8C8C8' }} />
        )}
      </div>
      <div style={{ width: 16, flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ height: 34, display: 'flex', alignItems: 'center', fontSize: 19, fontWeight: 500 }}>{props.title}</div>
        {props.children && (
          <>
            <div style={{ height: 14 }} />
            {props.children}
          </>
        )}
      </div>
    </div>
  );
}
