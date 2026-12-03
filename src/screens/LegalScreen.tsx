import { ZenColors } from '../theme';
import { Scaffold } from '../widgets/scaffold';

/** Affiche un texte balisé : `# ` grand titre, `## ` titre, `- ` puce,
 * `**gras**` en ligne. */
export function LegalScreen({ title, source }: { title: string; source: string }) {
  const lines = source
    .trim()
    .split('\n')
    .filter((l) => l.trim() !== '');
  return (
    <Scaffold title={title}>
      <div style={{ padding: '8px 20px 32px' }}>
        {lines.map((line, i) => (
          <Block key={i} line={line} />
        ))}
      </div>
    </Scaffold>
  );
}

function Block({ line }: { line: string }) {
  if (line.startsWith('# ')) {
    return <div style={{ padding: '14px 0 10px', fontSize: 29, fontWeight: 700 }}>{line.substring(2)}</div>;
  }
  if (line.startsWith('## ')) {
    return <div style={{ padding: '18px 0 10px', fontSize: 22, fontWeight: 700 }}>{line.substring(3)}</div>;
  }
  if (line.startsWith('- ')) {
    return (
      <div style={{ padding: '0 0 4px 24px', display: 'flex', alignItems: 'flex-start' }}>
        <span style={{ width: 6, height: 6, flexShrink: 0, margin: '8px 10px 0 0', borderRadius: '50%', background: ZenColors.ink }} />
        <Inline text={line.substring(2)} />
      </div>
    );
  }
  return (
    <div style={{ paddingBottom: 12 }}>
      <Inline text={line} />
    </div>
  );
}

function Inline({ text }: { text: string }) {
  const parts = text.split('**');
  return (
    <span style={{ flex: 1, fontSize: 16, lineHeight: 1.4, color: ZenColors.ink }}>
      {parts.map((part, i) => (i % 2 === 1 ? <strong key={i} style={{ fontWeight: 700 }}>{part}</strong> : part))}
    </span>
  );
}
