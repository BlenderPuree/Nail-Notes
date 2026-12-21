import { useId } from 'react';
import { FINGERS } from '@/lib/model';

const TOP = { Short: 46, Medium: 32, Long: 16, 'Extra long': 2 };
const WIDTH = [0.78, 0.9, 1, 0.92, 1.14, 1.14, 0.92, 1, 0.9, 0.78];
const LIFT = [0, 0.13, 0.19, 0.13, 0, 0, 0.13, 0.19, 0.13, 0];

// Draws the plate from the cuticle (bottom) to the tip (top).
function outline(shape, length) {
  const t = TOP[length] ?? 32;
  const y = (n) => Math.min(t + n, 84);
  const tip = {
    Square: `L42,${t + 3} Q42,${t} 39,${t} L5,${t} Q2,${t} 2,${t + 3}`,
    Squoval: `L42,${t + 11} Q42,${t} 31,${t} L13,${t} Q2,${t} 2,${t + 11}`,
    Round: `L42,${t + 20} A20,20 0 0 0 2,${t + 20}`,
    Oval: `L42,${y(30)} C42,${t + 9} 33,${t} 22,${t} C11,${t} 2,${t + 9} 2,${y(30)}`,
    Almond: `L42,${y(46)} C42,${t + 24} 31,${t} 22,${t} C13,${t} 2,${t + 24} 2,${y(46)}`,
    Coffin: `L42,${y(46)} L33,${t + 2} Q32.4,${t} 30,${t} L14,${t} Q11.6,${t} 11,${t + 2} L2,${y(46)}`,
    Stiletto: `L42,${y(50)} Q36,${t + 22} 22,${t} Q8,${t + 22} 2,${y(50)}`,
  }[shape || 'Almond'];
  return `M2,88 Q2,103 22,103 Q42,103 42,88 ${tip} Z`;
}

const SPECKS = [[9, 90], [15, 74], [30, 82], [36, 66], [22, 60], [12, 52], [31, 48], [21, 39], [27, 96], [18, 28], [27, 20], [34, 90], [8, 66], [25, 70], [22, 10]];

export function Nail({ shape, length, shade }) {
  const id = useId().replace(/[^\w-]/g, '');
  const d = outline(shape, length);
  const t = TOP[length] ?? 32;
  const f = shade?.finish;
  const french = f === 'French tip';
  return (
    <svg viewBox="0 0 44 105" aria-hidden="true" className="nail">
      <defs>
        <clipPath id={id + 'c'}><path d={d} /></clipPath>
        {f === 'Chrome' && (
          <linearGradient id={id + 'g'} x1="0" x2="1" y1="0" y2="0.35">
            <stop offset="0" stopColor="#000" stopOpacity="0.28" />
            <stop offset="0.3" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="0.48" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.72" stopColor="#000" stopOpacity="0.3" />
            <stop offset="0.9" stopColor="#fff" stopOpacity="0.55" />
          </linearGradient>
        )}
      </defs>
      <path d={d} fill={shade && !french ? shade.hex : '#f8dcd8'} />
      <g clipPath={`url(#${id}c)`}>
        {french && <path d={`M0,0 H44 V${t + 15} Q22,${t + 30} 0,${t + 15} Z`} fill={shade.hex} />}
        {f === 'Chrome' && <rect width="44" height="105" fill={`url(#${id}g)`} />}
        {f === 'Glitter' &&
          SPECKS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.3 : 2} fill="#fff" opacity={i % 2 ? 0.95 : 0.6} />)}
        {f === 'Cat eye' && <path d="M-4,88 L48,38" stroke="#fff" strokeWidth="9" opacity="0.5" style={{ filter: 'blur(3px)' }} />}
        {(!shade || f !== 'Matte') && f !== 'Chrome' && (
          <path d={`M10,90 V${Math.max(t + 36, 56)}`} stroke="#fff" strokeWidth="3.4" strokeLinecap="round" opacity={shade && !french ? 0.55 : 0.75} />
        )}
      </g>
      <path d={d} fill="none" stroke="#2a0a12" strokeOpacity="0.2" strokeWidth="1" />
    </svg>
  );
}

// The whole set, laid out like two hands. `hand` shows the left one only.
export default function Nails({ look, hand, onPaint, size = 34 }) {
  const { shape, length, shades = [], nails = [] } = look;
  const by = (id) => shades.find((s) => s.id === id);
  const list = FINGERS.slice(0, hand ? 5 : 10);
  const names = [...new Set(nails.map((n) => by(n)?.name).filter(Boolean))];
  const one = (name, i) => {
    const nail = <Nail shape={shape} length={length} shade={by(nails[i])} />;
    const style = { width: size * WIDTH[i], marginBottom: size * LIFT[i] * 1.6 };
    return onPaint ? (
      <button key={name} type="button" className="paintable" style={style} onClick={() => onPaint(i)}
        aria-label={`${name}: ${by(nails[i])?.name || 'bare'}`}>{nail}</button>
    ) : (
      <span key={name} style={style}>{nail}</span>
    );
  };
  return (
    <div className="nails" {...(onPaint ? { role: 'group', 'aria-label': 'Tap a nail to paint it' } : {
      role: 'img', 'aria-label': [length, shape, 'nails', names.length ? 'in ' + names.join(', ') : ''].filter(Boolean).join(' '),
    })}>
      <div className="hand">{list.slice(0, 5).map((n, i) => one(n, i))}</div>
      {!hand && <div className="hand">{list.slice(5).map((n, i) => one(n, i + 5))}</div>}
    </div>
  );
}
