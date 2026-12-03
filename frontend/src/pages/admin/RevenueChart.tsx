import { useRef, useState } from 'react';
import { formatPrice } from '../../format';
import { canAnimate, gsap, useGSAP } from '../../lib/motion';
import type { AdminStats } from '../../types';

const W = 700;
const H = 220;
const PAD = { top: 12, right: 8, bottom: 28, left: 56 };
const BAR = 24; // thin bars; the rest of each band is air
const RADIUS = 4;

const dayLabel = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fullDay = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const compactEuros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', notation: 'compact' });

// Rounds the axis maximum up to 1, 2 or 5 × 10^n so gridlines land on readable values
function niceMax(value: number) {
  if (value <= 0) return 100_00;
  const exp = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 5, 10].find((m) => m * exp >= value) ?? 10) * exp;
}

// Bar with a rounded data end and a square foot on the baseline
function barPath(x: number, base: number, h: number) {
  const r = Math.min(RADIUS, h);
  const top = base - h;
  return `M${x},${base}V${top + r}Q${x},${top} ${x + r},${top}H${x + BAR - r}Q${x + BAR},${top} ${x + BAR},${top + r}V${base}Z`;
}

export default function RevenueChart({ data }: { data: AdminStats['revenueByDay'] }) {
  const root = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const max = niceMax(Math.max(...data.map((d) => d.revenue)));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const band = plotW / data.length;
  const base = PAD.top + plotH;
  const y = (v: number) => (v / max) * plotH;
  const ticks = [0, max / 2, max];

  useGSAP(
    () => {
      if (!canAnimate()) return;
      gsap.from('.chart__bar', { scaleY: 0, transformOrigin: '50% 100%', duration: 0.8, ease: 'expo.out', stagger: 0.03 });
    },
    { scope: root },
  );

  const active = hover === null ? null : data[hover];

  return (
    <div className="chart" ref={root}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Chiffre d'affaires des 14 derniers jours">
        {ticks.map((t) => (
          <g key={t}>
            <line className="chart__grid" x1={PAD.left} x2={W - PAD.right} y1={base - y(t)} y2={base - y(t)} />
            <text className="chart__axis" x={PAD.left - 8} y={base - y(t)} textAnchor="end" dominantBaseline="middle">
              {compactEuros.format(t / 100)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = PAD.left + i * band + (band - BAR) / 2;
          return (
            <g key={d.date}>
              {d.revenue > 0 && (
                <path className={`chart__bar${hover === i ? ' is-active' : ''}`} d={barPath(x, base, y(d.revenue))} />
              )}
              {/* Every other date, so labels never collide */}
              {i % 2 === data.length % 2 && (
                <text className="chart__axis" x={x + BAR / 2} y={H - 8} textAnchor="middle">
                  {dayLabel.format(new Date(d.date))}
                </text>
              )}
              {/* Hit target: the whole band, taller than the bar */}
              <rect
                x={PAD.left + i * band}
                y={PAD.top}
                width={band}
                height={plotH}
                fill="transparent"
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
              />
            </g>
          );
        })}
      </svg>
      {active && hover !== null && (
        <div
          className="chart__tooltip"
          style={{ left: `${((PAD.left + (hover + 0.5) * band) / W) * 100}%` }}
          role="presentation"
        >
          <strong>{fullDay.format(new Date(active.date))}</strong>
          <span>{formatPrice(active.revenue)}</span>
          <span className="muted">
            {active.orders} commande{active.orders > 1 ? 's' : ''} payée{active.orders > 1 ? 's' : ''}
          </span>
        </div>
      )}
      {/* Same data as a table for screen readers */}
      <table className="visually-hidden">
        <caption>Chiffre d'affaires par jour</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <th scope="row">{fullDay.format(new Date(d.date))}</th>
              <td>{formatPrice(d.revenue)}</td>
              <td>{d.orders} commandes</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
