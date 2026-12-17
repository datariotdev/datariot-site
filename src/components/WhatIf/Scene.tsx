/** @jsxImportSource react */
import React, { useId } from 'react';
import { code, result, worlds, type Run } from './model';

const stars = Array.from({ length: 48 }, (_, i) => (
  <circle
    key={i}
    cx={(i * 173 + 12) % 400}
    cy={(i * i * 17 + 13 * i + 2) % 180}
    r={i % 4 === 0 ? 1.1 : 0.6}
    opacity={0.22 + 0.12 * (i % 5)}
    fill="#fff"
  />
));

export function Scene({ run }: { run: Run }) {
  const uid = useId().replace(/:/g, '');
  const [a, b, c] = run.values;
  const value = result(run);
  const ref = (s: string) => 'url(#' + uid + s + ')';
  const world =
    run.id === 'sun' ? worlds[0] : (worlds[run.id === 'impact' || run.id === 'kick' ? c : b] ?? worlds[0]);
  const terrain = (
    <g>
      <path d="M0 176 Q240 106 400 146 V200 H0Z" fill={ref('world')} />
      <path d="M0 176 Q240 106 400 146" stroke="#CAE6FF" strokeWidth="2" opacity=".8" fill="none" />
      <path
        d="M75 186 Q211 132 389 161 M141 193 Q281 145 405 173"
        stroke="#E0F2FF"
        strokeWidth="5"
        opacity=".19"
        fill="none"
      />
    </g>
  );
  const ball = <circle r="6" fill="#fff" stroke="#96CBFF" strokeWidth="2" />;
  function draw() {
    switch (run.id) {
      case 'impact': {
        const r = 7 + a * 0.115;
        return (
          <>
            {terrain}
            <g transform="translate(283 103) rotate(-43)">
              <path d={`M0 ${-r} Q${55 + b} 0 180 0 Q${55 + b} 5 0 ${r}Z`} fill={ref('tail')} />
              {[0, 1, 2, 3].map((i) => (
                <path
                  key={i}
                  d={`M${r + i * 8} ${i % 2 ? r + 3 + i * 2 : -r - i * 3} h${b * 1.6 + i * 6}`}
                  stroke="#FFD295"
                  opacity={0.85 - i * 0.15}
                />
              ))}
              <circle r={r * 2.1} fill={ref('fire')} />
              <circle r={r} fill="#613729" stroke="#FFDE9B" strokeWidth="3" />
              <circle cx={-r * 0.29} cy={r * 0.2} r={r * 0.37} fill="#311F22" />
              <circle cx={r * 0.33} cy={-r * 0.44} r={r * 0.21} fill="#B66238" />
            </g>
          </>
        );
      }
      case 'kick': {
        const top = 10 + 36 * Math.sqrt((b * Math.sin((a * Math.PI) / 180)) ** 2 / (2 * world.g * 10 + b ** 2));
        const end = 60 + 310 * Math.sqrt(value / (35 ** 2 / worlds[1].g));
        const path = `M35 160 Q${(35 + end) / 2} ${160 - 2 * top} ${end} 160`;
        return (
          <>
            <path d="M0 160H400V200H0Z" fill="#235862" />
            <path d="M0 160H400M35 160L20 195 M370 160L390 195" stroke="#95DBD2" />
            <path d={path} fill="none" stroke="#A6E5FF" strokeWidth="2" strokeDasharray="5 5" />
            <g>
              {ball}
              <animateMotion
                path={path}
                dur={1.2 + Math.sqrt((2 * b * Math.sin((a * Math.PI) / 180)) / world.g) + 's'}
                repeatCount="indefinite"
              />
            </g>
            <circle cx={end} cy="160" r="4" fill="#FFCA70" />
          </>
        );
      }
      case 'orbit': {
        const r = 45 + Math.log10(a / 200) * 13;
        return (
          <g transform="translate(305 95)">
            <circle r={r} fill="none" stroke="#A5D8FF" opacity=".6" strokeDasharray="3 4" />
            <circle r="35" fill={ref('world')} stroke="#D5E9FF" />
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="0"
                to="360"
                dur={3 + Math.log10(value) * 1.6 + 's'}
                repeatCount="indefinite"
              />
              <g transform={`translate(0 ${-r})`}>
                <path d="M-18 0H18" stroke="#FFF" />
                <rect x="-17" y="-4" width="10" height="8" fill="#82BCFE" />
                <rect x="7" y="-4" width="10" height="8" fill="#82BCFE" />
                {ball}
              </g>
            </g>
          </g>
        );
      }
      case 'drop': {
        const y = 128 - a;
        return (
          <>
            {terrain}
            <path d={`M308 ${y}V133`} stroke="#D9EBFF" strokeDasharray="3 4" />
            <g transform={`translate(308 ${y})`}>
              <g>
                {ball}
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values={`0 0;0 ${129 - y};0 ${129 - y}`}
                  keyTimes="0;.82;1"
                  calcMode="spline"
                  keySplines=".55 0 1 .45;0 0 1 1"
                  dur={Math.max(1, value / 2) + 's'}
                  repeatCount="indefinite"
                />
              </g>
            </g>
          </>
        );
      }
      case 'pendulum': {
        const len = 50 + a * 20;
        return (
          <g transform="translate(306 18)">
            <path d="M-54 0H54" stroke="#86ABCA" strokeWidth="4" />
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values="-10;10;-10"
                dur={value + 's'}
                calcMode="spline"
                keySplines=".42 0 .58 1;.42 0 .58 1"
                repeatCount="indefinite"
              />
              <path d={`M0 0 V${len}`} strokeWidth="2" stroke="#B8D7FD" />
              <circle cy={len} r="15" fill={ref('world')} stroke="#D9F1FF" />
            </g>
            <circle r="4" fill="#fff" />
          </g>
        );
      }
      case 'sun': {
        const x = 237 + a * 33;
        return (
          <>
            <circle cx="203" cy="124" r={49 + b * 9} fill={ref('fire')} />
            <circle cx="203" cy="124" r={13 + 5 * b} fill="#FFE799" />
            <path d={`M220 124H${x}`} stroke="#FFDA93" strokeDasharray="3 4" />
            <circle cx={x} cy="124" r="12" fill={ref('world')} stroke="#C8E8FF" />
            <circle cx={x} cy="124" r="12" fill="#FFE696" opacity={Math.min(0.9, value / 425)} />
          </>
        );
      }
      case 'bridge': {
        const mid = Math.min(48, Math.sqrt(value) * 12),
          left = 200 - 17 * a,
          right = 400 - left;
        return (
          <g>
            <path d={`M${left} 105V196 M${right} 105V196`} strokeWidth="14" stroke="#678BAA" />
            <path d={`M${left} 105H${right}`} stroke="#E6F6FF" strokeDasharray="3 4" />
            <path
              d={`M${left} 105 Q200 ${105 + mid * 2} ${right} 105`}
              strokeWidth={c / 5}
              stroke="#B5DAFF"
              fill="none"
            />
            <path
              d={`M200 ${74 + mid - b} V${90 + mid} m-6 -7 l6 7 6 -7`}
              fill="none"
              stroke="#FFC16C"
              strokeWidth="3"
            />
            <path d="M0 175Q60 158 140 175T300 175T440 175V200H0Z" fill="#287396" />
          </g>
        );
      }
      case 'brake': {
        const end = 65 + (275 * value) / 368;
        return (
          <>
            <path d="M0 144H400" stroke="#8FA8C9" strokeWidth="2" />
            <path d="M0 165H400" stroke="#7698AB" strokeWidth="3" strokeDasharray="22 14" />
            <path d={`M32 132H${end}`} stroke="#FCAF64" strokeDasharray="4 2" />
            <g transform={`translate(${end} 117)`}>
              <path d="M-27 12L-21 2H-12L-5 -10H12L22 2L32 6V17H-27Z" fill="#95D2FC" />
              <path d="M-7 1L-3 -6H10L16 1Z" fill="#193553" />
              {[-15, 20].map((x) => (
                <circle key={x} cx={x} cy="18" r="7" stroke="#C8DBF5" strokeWidth="2" fill="#192839" />
              ))}
            </g>
          </>
        );
      }
      case 'prices':
        return (
          <>
            {Array.from({ length: 11 }, (_, i) => {
              const h = (108 * (1 + b / 100) ** ((c * i) / 10) * a) / value;
              return (
                <rect
                  key={i}
                  x={227 + 14 * i}
                  y={161 - h}
                  width="11"
                  height={h}
                  rx="3"
                  fill={i === 10 ? '#92E1D5' : '#8ABCFF'}
                  opacity={0.4 + 0.06 * i}
                />
              );
            })}
          </>
        );
      case 'rocket':
        return (
          <g transform="translate(305 73) rotate(32)">
            <path d={`M-11 26 L0 ${45 + value * 10} L11 26Z`} fill="#FFA255" />
            <path d="M-11 0L-24 31L0 22L24 31L10 0" fill="#76B6F1" />
            <path d="M-11 24Q-20 -17 0 -43Q20 -17 11 24Z" fill="#DDF1FF" />
            <circle cy="-9" r="8" fill="#29486F" stroke="#8EBCEA" strokeWidth="2" />
          </g>
        );
    }
  }
  return (
    <svg viewBox="0 0 400 190" aria-hidden="true" preserveAspectRatio="none" className="wi-art">
      <defs>
        <linearGradient id={uid + 'world'} x1="0" y1="0" x2=".2" y2="1">
          <stop stopColor={world.color} />
          <stop offset="1" stopColor="#10274C" />
        </linearGradient>
        <linearGradient id={uid + 'tail'}>
          <stop stopColor="#FFD582" />
          <stop offset="1" stopColor="#FF7248" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={uid + 'fire'}>
          <stop stopColor="#FFF3BC" />
          <stop offset=".36" stopColor="#FFA84B" />
          <stop offset="1" stopColor="#FA7031" stopOpacity="0" />
        </radialGradient>
      </defs>
      {stars}
      <g key={code(run)}>{draw()}</g>
    </svg>
  );
}
