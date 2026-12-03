import { useRef, useState, type ComponentType } from 'react';
import { MdAbc, MdArrowDropDown, MdChevronRight, MdExpandMore, MdOutlineChat, MdReportGmailerrorred, MdSupportAgent, MdUploadFile } from 'react-icons/md';

import { AppConfig } from '../config';
import * as MockData from '../data/mockData';
import { useNav } from '../navigation';
import { useAppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { dateTimeLabel } from '../utils/format';
import { openLink } from '../utils/links';
import { BottomAction, EmptyMessage, OutlinedPanel, ZenFab, ZenField } from '../widgets/common';
import { Scaffold, SearchScaffold } from '../widgets/scaffold';

export function FaqScreen() {
  const [open, setOpen] = useState(false);
  return (
    <Scaffold title="Aide-FAQ">
      <div style={{ padding: 14 }}>
        <div style={{ background: '#fff', border: `1px solid ${ZenColors.blue}`, borderRadius: 14, overflow: 'hidden' }}>
          <button
            type="button"
            className="tappable"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            style={{ width: '100%', padding: '8px 16px', minHeight: 72, display: 'flex', alignItems: 'center', textAlign: 'left' }}
          >
            <span style={{ flex: 1 }}>
              <span style={{ display: 'block', fontSize: 18, fontWeight: 700, color: ZenColors.blue }}>1. Recharge ZenCard</span>
              <span style={{ display: 'block', fontSize: 16, fontWeight: 500 }}>Comment recharger votre ZenCard dans ZenFamili</span>
            </span>
            <MdExpandMore
              size={24}
              color={open ? ZenColors.blue : '#49454F'}
              style={{ transition: 'transform 200ms', transform: `rotate(${open ? 180 : 0}deg)` }}
            />
          </button>
          <div className="collapse" style={{ gridTemplateRows: open ? '1fr' : '0fr' }}>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ padding: '0 16px 16px', fontSize: 15, lineHeight: 1.45, whiteSpace: 'pre-line' }}>
                {"1. Ouvrez votre carte depuis l'onglet Cartes.\n" +
                  '2. Choisissez « Recharger la ZenCard ».\n' +
                  '3. Vérifiez le moyen de paiement.\n' +
                  '4. Saisissez ou sélectionnez un montant, puis validez.'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Scaffold>
  );
}

export function VideoDemosScreen() {
  return (
    <Scaffold title="Démos vidéo">
      <EmptyMessage>Aucune vidéo disponible.</EmptyMessage>
    </Scaffold>
  );
}

export function SupportScreen() {
  const ui = useUi();
  return (
    <Scaffold title="Support">
      <div style={{ padding: '60px 24px 24px', display: 'flex', flexDirection: 'column' }}>
        <MdSupportAgent size={110} color={ZenColors.blue} style={{ alignSelf: 'center' }} />
        <div style={{ height: 28 }} />
        <div style={{ textAlign: 'center', fontSize: 21, fontWeight: 600 }}>Bonjour, comment puis-je t'aider ?</div>
        <div style={{ height: 44 }} />
        <SupportTile
          icon={MdSupportAgent}
          label="Appelez-nous directement"
          onClick={() => openLink(ui, `tel:${AppConfig.supportPhone}`, 'Numéro du support à renseigner.')}
        />
        <div style={{ height: 14 }} />
        <SupportTile
          icon={MdOutlineChat}
          label="Contactez-nous sur WhatsApp"
          onClick={() => openLink(ui, `https://wa.me/${AppConfig.supportWhatsApp}`, 'Numéro WhatsApp à renseigner.')}
        />
      </div>
    </Scaffold>
  );
}

function SupportTile(props: { icon: ComponentType<{ size?: number; color?: string }>; label: string; onClick: () => void }) {
  const Icon = props.icon;
  return (
    <button
      type="button"
      className="tappable"
      onClick={props.onClick}
      style={{
        width: '100%',
        minHeight: 56,
        padding: '8px 24px 8px 16px',
        background: ZenColors.lilacPage,
        borderRadius: 14,
        boxShadow: '0 1px 4px rgba(0,0,0,.3)',
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        textAlign: 'left',
      }}
    >
      <Icon size={30} color={ZenColors.blue} />
      <span style={{ flex: 1, fontSize: 17, fontWeight: 500 }}>{props.label}</span>
      <MdChevronRight size={24} />
    </button>
  );
}

export function ComplaintsScreen() {
  const { complaints } = useAppState();
  const nav = useNav();
  return (
    <SearchScaffold
      title="Mes Réclamations"
      background={ZenColors.lilacPage}
      fab={<ZenFab icon={<MdReportGmailerrorred size={24} />} label="Nouvelle reclamation" onClick={() => nav.push(<NewComplaintScreen />)} />}
    >
      {(query) => {
        const items = complaints.filter(
          (c) => c.subject.toLowerCase().includes(query) || c.description.toLowerCase().includes(query),
        );
        if (items.length === 0) return <EmptyMessage>Aucune réclamation trouvée.</EmptyMessage>;
        return (
          <div style={{ padding: '12px 12px 96px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {items.map((c, i) => (
              <OutlinedPanel key={i}>
                <div style={{ fontSize: 17, fontWeight: 700, color: ZenColors.blue }}>{c.subject}</div>
                <div style={{ height: 4 }} />
                <div style={{ fontSize: 14 }}>{c.description}</div>
                <div style={{ height: 6 }} />
                <div style={{ fontSize: 13, color: ZenColors.grey }}>{dateTimeLabel(c.date)}</div>
              </OutlinedPanel>
            ))}
          </div>
        );
      }}
    </SearchScaffold>
  );
}

export function NewComplaintScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const fileInput = useRef<HTMLInputElement>(null);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ subject?: string; description?: string }>({});

  const submit = () => {
    const next = {
      subject: subject === '' ? 'Choisissez un sujet' : undefined,
      description: description.trim() === '' ? 'Décrivez votre problème' : undefined,
    };
    setErrors(next);
    if (next.subject || next.description) return;
    state.addComplaint({ subject, description: description.trim(), date: new Date(), attachments: files });
    nav.pop();
    ui.showMessage('Votre réclamation a été envoyée.');
  };

  return (
    <Scaffold title="Reclamations" bottom={<BottomAction label="Envoyer" onClick={submit} />}>
      <div style={{ padding: '8px 16px 16px', display: 'flex', flexDirection: 'column' }}>
        <MdSupportAgent size={90} color={ZenColors.blue} style={{ alignSelf: 'center' }} />
        <div style={{ height: 12 }} />
        <div style={{ textAlign: 'center', fontSize: 27, fontWeight: 700 }}>Laissez-nous un message!</div>
        <div style={{ textAlign: 'center', fontSize: 15, fontWeight: 500 }}>Nous vous reviendrons dans les plus brefs délais.</div>
        <div style={{ height: 30 }} />
        <div>
          <label className={`zen-field zen-select${errors.subject ? ' has-error' : ''}`}>
            <span className="zen-field-label">Selectionner votre sujet</span>
            <select value={subject} onChange={(e) => setSubject(e.target.value)} style={{ color: subject ? ZenColors.ink : '#49454F' }}>
              <option value="" disabled hidden>
                Selectionner votre sujet
              </option>
              {MockData.complaintSubjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <MdArrowDropDown size={24} className="zen-select-arrow" />
          </label>
          {errors.subject && <div className="field-error">{errors.subject}</div>}
        </div>
        <div style={{ height: 14 }} />
        <ZenField
          hint="Description"
          value={description}
          onChange={setDescription}
          icon={<MdAbc size={24} color={ZenColors.blue} />}
          maxLines={5}
          error={errors.description}
        />
        <div style={{ height: 14 }} />
        <input
          ref={fileInput}
          type="file"
          accept=".jpg,.jpeg,.png,.pdf"
          hidden
          onChange={(e) => {
            const list = e.target.files;
            if (list && list.length > 0) setFiles(Array.from(list, (f) => f.name));
            e.target.value = '';
          }}
        />
        <button
          type="button"
          className="tappable"
          onClick={() => fileInput.current?.click()}
          style={{
            padding: 20,
            background: ZenColors.tint,
            borderRadius: 16,
            borderBottom: `2px solid ${ZenColors.blue}`,
            display: 'flex',
            alignItems: 'center',
            textAlign: 'left',
          }}
        >
          <MdUploadFile size={24} color={ZenColors.blue} style={{ flexShrink: 0 }} />
          <span style={{ width: 14 }} />
          <span style={{ flex: 1, fontSize: 16, fontWeight: 600, color: ZenColors.blue }}>
            {files.length === 0 ? 'Ajouter des fichiers (images, PDF)' : files.join(', ')}
          </span>
        </button>
      </div>
    </Scaffold>
  );
}
