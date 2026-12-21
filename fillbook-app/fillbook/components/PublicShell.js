import { Nail } from './Nails';

const tips = ['Almond', 'Coffin', 'Oval', 'Stiletto', 'Squoval'];
const colors = [['#e9a3b0', 'Glossy'], ['#8fb7d3', 'Glossy'], ['#f2efe9', 'Chrome'], ['#d8a441', 'Glitter'], ['#2a0a12', 'Glossy'], ['#e8613c', 'Matte'], ['#b9a7d6', 'Cat eye']];

export default function PublicShell({ settings, children }) {
  return (
    <div className="public">
      <header>
        <p className="wordmark">{settings.studio}</p>
        <div className="tips" aria-hidden="true">{colors.map(([hex, finish], i) => <Nail key={i} shape={tips[i % 5]} length="Long" shade={{ hex, finish }} />)}</div>
      </header>
      <main>{children}</main>
      <footer>{settings.address && <p>{settings.address}</p>}{settings.phone && <p><a href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}>{settings.phone}</a></p>}</footer>
    </div>
  );
}
