import {AbsoluteFill, Audio, Easing, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import timing from './timing.json';

const fontFamily = 'CaveatLocal, cursive';
const face = new FontFace('CaveatLocal', `url(${staticFile('caveat.woff2')})`, {weight: '400 700'});
face.load().then((f) => document.fonts.add(f));

// ───────── paleta ─────────
const INK = '#1f3a73';
const RED = '#d63a2f';
const PAPER = '#f4f0e6';
const ZONES = [
  {name: 'CREATIVO', color: '#e8566b', x0: 40, x1: 360, q: '¿Cae antes del clic?', stamp: 'ES DEL CREATIVO', note: 'no hicieron clic'},
  {name: 'PÁGINA', color: '#3f7fd6', x0: 360, x1: 580, q: '¿Clic, pero sin carrito?', stamp: 'ES DE LA PÁGINA', note: 'no era lo que prometía el anuncio'},
  {name: 'OFERTA', color: '#e0a21d', x0: 580, x1: 1040, q: '¿Carrito, pero sin compra?', stamp: 'OFERTA PRIMERO', note: 'sorpresa de precio'},
];
const SX = [140, 360, 580, 790, 960]; // impresiones, clics, carrito, checkout, compra
const STAGES = [['impresiones'], ['clics'], ['agregar al', 'carrito'], ['checkout'], ['compra']];
const Y = (v: number) => 960 - v * 6;
const OTHERS = [100, 62, 38, 28, 24];
const BASE = [100, 62, 40, 30, 25];
const GHOST = [[100, 70, 48, 36, 30], [100, 58, 30, 22, 18], [100, 66, 42, 30, 27], [100, 54, 36, 26, 20], [100, 74, 44, 33, 28], [100, 60, 34, 27, 22]];

type SceneDef = {title: string; data: number[]; red: number | null; circle: number | null; ctr?: boolean; checks?: number[]; active: number[]};
const SCENES: SceneDef[] = [
  {title: '¿Quién lo arregla?', data: [100, 20, 14, 10, 8], red: 0, circle: null, active: []},
  {title: 'De la impresión a la compra', data: BASE, red: null, circle: null, active: []},
  {title: 'Cae antes del clic', data: [100, 20, 14, 10, 8], red: 0, circle: 1, active: [0]},
  {title: 'Clic, pero no carrito', data: [100, 62, 20, 15, 12], red: 1, circle: 2, checks: [0], active: [1]},
  {title: 'CTR muy por encima', data: [100, 90, 22, 17, 13], red: 1, circle: 1, ctr: true, active: [0]},
  {title: 'Carrito, pero no compra', data: [100, 62, 42, 12, 10], red: 2, circle: 3, checks: [0, 1], active: [2]},
  {title: 'Envía el desglose', data: BASE, red: null, circle: null, active: [0, 1, 2]},
];

const c01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = Easing.inOut(Easing.cubic);
const prog = (t: number, a: number, d: number) => c01((t - a) / d);

const Draw = ({d, p, ...rest}: {d: string; p: number} & React.SVGProps<SVGPathElement>) =>
  p <= 0.002 ? null : <path d={d} pathLength={1} strokeDasharray={`${p} 10`} fill="none" strokeLinecap="round" strokeLinejoin="round" {...rest} />;

const poly = (d: number[], a = 0, b = 4) => {
  let s = '';
  for (let i = a; i <= b; i++) s += `${i === a ? 'M' : 'L'}${SX[i]},${Y(d[i])}`;
  return s;
};
const circlePath = (cx: number, cy: number, rx: number, ry: number) => {
  let s = '';
  for (let a = -0.6; a <= 2 * Math.PI + 0.7; a += 0.18) {
    const k = 1 + 0.07 * (a / (2 * Math.PI));
    s += `${s ? 'L' : 'M'}${(cx + Math.cos(a) * rx * k).toFixed(1)},${(cy + Math.sin(a) * ry * k).toFixed(1)}`;
  }
  return s;
};
const pointAt = (d: number[], f: number) => {
  const i = Math.min(3, Math.floor(f));
  const r = f - i;
  return {x: SX[i] + (SX[i + 1] - SX[i]) * r, y: Y(d[i]) + (Y(d[i + 1]) - Y(d[i])) * r};
};

// geometría de tarjetas
const CARD = {y: 1180, w: 320, h: 560};
const cardX = (i: number) => 40 + i * 340;

export const Reel = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  const st = SCENES.map((_, s) => timing.chunks.find((c) => c.scene === s)!.start);
  let si = 0;
  st.forEach((x, i) => { if (t >= x - 0.05) si = i; });
  const sc = SCENES[si];
  const prev = SCENES[Math.max(0, si - 1)];
  const b = st[si];
  const k = ease(prog(t, b - 0.1, 0.55));
  const data = sc.data.map((v, i) => (si === 0 ? v : prev.data[i] + (v - prev.data[i]) * k));
  const sp = (at: number, cfg = {damping: 12, stiffness: 140, mass: 0.7}) => spring({frame: frame - at * fps, fps, config: cfg});

  // introducción del gráfico
  const u1 = t - st[1];
  const thisDraw = si === 0 ? prog(t, 0.2, 1.0) : si === 1 ? prog(u1, 2.4, 1.6) : 1;
  const otherDraw = si === 0 ? prog(t, 0.4, 1.0) : 1;
  const ghostIn = si === 1 ? prog(u1, 0.3, 1.5) : 0;
  const ghostOut = si === 1 ? prog(u1, 2.2, 1.0) : 1;
  const scan = si === 1 ? prog(u1, 4.3, 2.6) : 0;

  // ───── overlays del gráfico por escena ─────
  const overlay = (scene: SceneDef, idx: number, op: number) => {
    const t0 = st[idx];
    const dd = idx === si ? data : scene.data;
    const redP = ease(prog(t, t0 + 0.15, 0.6));
    const circP = prog(t, t0 + 0.75, 0.5);
    const ctrP = prog(t, t0 + 1.3, 0.5);
    return (
      <g key={idx} opacity={op}>
        {scene.red !== null && <Draw d={poly(dd, scene.red, scene.red + 1)} p={redP} stroke={RED} strokeWidth={13} />}
        {scene.circle !== null && <Draw d={circlePath(SX[scene.circle], Y(dd[scene.circle]), 46, 38)} p={circP} stroke={RED} strokeWidth={6} />}
        {scene.ctr && (
          <g opacity={ctrP}>
            <path d={`M${SX[1] + 62},${Y(OTHERS[1])} V${Y(dd[1])} M${SX[1] + 44},${Y(OTHERS[1])} H${SX[1] + 80} M${SX[1] + 44},${Y(dd[1])} H${SX[1] + 80}`} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
            <text x={SX[1] + 96} y={(Y(OTHERS[1]) + Y(dd[1])) / 2 + 16} fontSize={52} fill={INK} fontWeight={700}>CTR</text>
          </g>
        )}
        {(scene.checks ?? []).map((z, n) => {
          const mx = (SX[z] + SX[z + 1]) / 2, my = Y((dd[z] + dd[z + 1]) / 2) - 70;
          return <Draw key={z} d={`M${mx - 26},${my} L${mx - 6},${my + 24} L${mx + 30},${my - 22}`} p={prog(t, t0 + 0.9 + n * 0.3, 0.4)} stroke="#2e9e5b" strokeWidth={10} />;
        })}
      </g>
    );
  };

  // estado de las tarjetas
  const everLit = (i: number) => SCENES.slice(0, si + 1).some((s) => s.active.includes(i));
  const lit = (i: number) => sc.active.includes(i);

  const ckTitle = sp(b, {damping: 14, stiffness: 120, mass: 0.6});
  const zoom = 1 + 0.015 * (t / timing.duration);

  const Note = ({text, at, x, y, w, h, r}: {text: string; at: number; x: number; y: number; w: number; h: number; r: number}) => {
    if (t < at) return null;
    const p = sp(at, {damping: 11, stiffness: 150, mass: 0.7});
    return (
      <div style={{position: 'absolute', left: x, top: y + (1 - p) * -110, width: w, height: h, background: 'linear-gradient(160deg,#f9e05c,#f1d138)', boxShadow: `0 ${4 + 10 * p}px ${10 + 10 * p}px rgba(0,0,0,.25)`, transform: `rotate(${r + (1 - p) * -9}deg) scale(${0.85 + 0.15 * p})`, opacity: c01(p * 3), display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 10, fontSize: 38, fontWeight: 700, lineHeight: 1.02, color: '#1d1d1d'}}>
        {text}
      </div>
    );
  };
  const Stamp = ({text, at, color, y, i}: {text: string; at: number; color: string; y: number; i: number}) => {
    if (t < at) return null;
    const p = sp(at, {damping: 9, stiffness: 190, mass: 0.6});
    return (
      <div style={{position: 'absolute', left: cardX(i) + 8, width: CARD.w - 16, top: y, textAlign: 'center', transform: `rotate(-4deg) scale(${1.7 - 0.7 * p})`, opacity: c01(p * 2.5)}}>
        <span style={{display: 'inline-block', border: `5px solid ${color}`, color, borderRadius: 12, padding: '4px 12px', fontSize: 34, fontWeight: 700, letterSpacing: 0.5, whiteSpace: 'nowrap', background: 'rgba(255,255,255,.55)'}}>{text}</span>
      </div>
    );
  };

  const noteAt = (scene: number, dt = 0.5) => st[scene] + dt;

  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 40%, #f8f5ec 0%, #e9e3d2 100%)`, fontFamily}}>
      <Audio src={staticFile('voz-es.mp3')} />
      <AbsoluteFill style={{transform: `scale(${zoom})`, transformOrigin: '50% 50%'}}>
        {/* ── título de escena ── */}
        <div style={{position: 'absolute', left: 0, right: 0, top: 70, height: 130, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          {si > 0 && (
            <div style={{position: 'absolute', fontSize: 92, fontWeight: 700, color: INK, opacity: 1 - k, transform: `translateY(${-40 * k}px)`}}>{prev.title}</div>
          )}
          <div style={{fontSize: 92, fontWeight: 700, color: INK, opacity: si === 0 ? ckTitle : k, transform: `translateY(${si === 0 ? (1 - ckTitle) * 40 : 40 * (1 - k)}px)`, whiteSpace: 'nowrap'}}>{sc.title}</div>
        </div>

        {/* ── bloque 1: gráfico ── */}
        <div style={{position: 'absolute', left: 40, top: 250, width: 1000, height: 870, background: '#fbfaf5', borderRadius: 18, boxShadow: '0 18px 40px rgba(60,50,20,.22)', overflow: 'hidden'}}>
          {ZONES.map((z, i) => {
            const on = lit(i);
            const pulse = on ? 0.5 + 0.5 * Math.sin(t * 5) : 0;
            return (
              <div key={z.name}>
                <div style={{position: 'absolute', left: z.x0 - 40, top: 0, width: z.x1 - z.x0, height: 870, background: z.color, opacity: 0.1 + (on ? 0.12 + 0.05 * pulse : 0), transition: 'none'}} />
                <div style={{position: 'absolute', left: z.x0 - 40, top: 0, width: z.x1 - z.x0, height: 78, background: on ? z.color : `${z.color}33`, color: on ? '#fff' : z.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 54, fontWeight: 700, letterSpacing: 2}}>
                  {z.name}
                </div>
              </div>
            );
          })}
        </div>

        <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          {/* leyenda */}
          <g opacity={otherDraw} fontSize={38} fill="#33374a">
            <line x1={640} y1={400} x2={700} y2={400} stroke={INK} strokeWidth={7} strokeLinecap="round" />
            <text x={716} y={413}>este anuncio</text>
            <line x1={640} y1={450} x2={700} y2={450} stroke="#a9b0cf" strokeWidth={6} strokeDasharray="12 10" />
            <text x={716} y={463}>tus otros anuncios</text>
          </g>

          {GHOST.map((g, i) => <Draw key={i} d={poly(g)} p={ghostIn} stroke="#aab2d0" strokeWidth={3} opacity={(1 - ghostOut) * 0.85} />)}
          <Draw d={poly(OTHERS)} p={otherDraw} stroke="#a9b0cf" strokeWidth={6} style={{strokeDasharray: '16 12'}} opacity={si === 1 ? ghostOut : 1} />

          {data.slice(0, -1).map((v, i) => {
            const seg = c01(thisDraw * 4 - i);
            if (seg <= 0.001) return null;
            return <line key={i} x1={SX[i]} y1={Y(v)} x2={SX[i] + (SX[i + 1] - SX[i]) * seg} y2={Y(v) + (Y(data[i + 1]) - Y(v)) * seg} stroke={INK} strokeWidth={10} strokeLinecap="round" />;
          })}
          {data.map((v, i) => <circle key={i} cx={SX[i]} cy={Y(v)} r={14} fill={INK} opacity={thisDraw > i / 4 - 0.001 ? 1 : 0} />)}

          {si > 0 && overlay(prev, si - 1, 1 - k)}
          {overlay(sc, si, si === 0 ? 1 : k)}

          {/* marcador que recorre la línea */}
          {scan > 0 && scan < 1 && (() => {
            const pt = pointAt(data, scan * 4);
            return (
              <g>
                <circle cx={pt.x} cy={pt.y} r={30} fill={RED} opacity={0.25} />
                <circle cx={pt.x} cy={pt.y} r={16} fill={RED} />
              </g>
            );
          })()}

          {/* etapas */}
          {STAGES.map((parts, i) => parts.map((p, j) => (
            <text key={i + p} x={SX[i]} y={1010 + j * 42} fontSize={38} fill="#33374a" textAnchor="middle" fontStyle="italic" opacity={otherDraw}>{p}</text>
          )))}

          {/* flecha: vuelve al creativo (escena 4) */}
          {si === 4 && (
            <g opacity={k}>
              <Draw d="M540,1746 C540,1850 200,1850 200,1746" p={prog(t, st[4] + 1.8, 0.8)} stroke={RED} strokeWidth={7} />
              <Draw d="M180,1772 L200,1744 L226,1768" p={prog(t, st[4] + 2.5, 0.3)} stroke={RED} strokeWidth={7} />
              <text x={370} y={1880} fontSize={50} fill={RED} textAnchor="middle" fontWeight={700} opacity={prog(t, st[4] + 2.2, 0.4)}>vuelve al creativo</text>
            </g>
          )}
        </svg>

        {/* ── bloque 2: tres tarjetas de diagnóstico ── */}
        {ZONES.map((z, i) => {
          const appear = sp(st[0] + 0.9 + i * 0.18, {damping: 14, stiffness: 110, mass: 0.8});
          const on = lit(i);
          const was = everLit(i);
          const scale = (0.9 + 0.1 * appear) * (on ? 1.025 : 1);
          const x = cardX(i);
          const showQ = si >= 1;
          const bigQ = si === 0 ? 1 : 1 - prog(t, st[1], 0.4);
          return (
            <div key={z.name} style={{position: 'absolute', left: x, top: CARD.y + (1 - appear) * 120, width: CARD.w, height: CARD.h, background: '#fffdf7', borderRadius: 18, boxShadow: on ? `0 0 0 6px ${z.color}, 0 22px 40px rgba(60,50,20,.3)` : '0 10px 24px rgba(60,50,20,.18)', opacity: appear * (on ? 1 : was ? 0.9 : 0.6), transform: `scale(${scale})`}}>
              <div style={{height: 90, borderRadius: '18px 18px 0 0', background: z.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 58, fontWeight: 700, letterSpacing: 2}}>{z.name}</div>
              <div style={{padding: '14px 18px 0', textAlign: 'center', fontSize: 46, fontWeight: 700, lineHeight: 1, color: '#2b2f45', opacity: showQ ? prog(t, st[1] + 0.4 + i * 0.25, 0.4) : 0, height: 100}}>{z.q}</div>
              {bigQ > 0 && <div style={{position: 'absolute', left: 0, right: 0, top: 140, textAlign: 'center', fontSize: 260, fontWeight: 700, color: `${z.color}`, opacity: bigQ * (0.55 + 0.25 * Math.sin(t * 4 + i)), transform: `scale(${1 + 0.05 * Math.sin(t * 4 + i)})`}}>?</div>}
              {/* check de “resuelto” en la escena final */}
              {si === 6 && (
                <svg width={90} height={90} style={{position: 'absolute', right: -16, top: -26}}>
                  <circle cx={45} cy={45} r={34} fill="#2e9e5b" opacity={prog(t, st[6] + 0.5 + i * 0.25, 0.3)} />
                  <Draw d="M28,46 L41,60 L63,32" p={prog(t, st[6] + 0.7 + i * 0.25, 0.35)} stroke="#fff" strokeWidth={8} />
                </svg>
              )}
            </div>
          );
        })}

        {/* notas y sellos (en coordenadas de página para que floten sobre las tarjetas) */}
        <Note text="no hicieron clic" at={noteAt(2)} x={cardX(0) + 24} y={CARD.y + 215} w={272} h={120} r={-3} />
        <Note text="clics por curiosidad" at={noteAt(4)} x={cardX(0) + 36} y={CARD.y + 330} w={260} h={110} r={2} />
        <Stamp text={ZONES[0].stamp} at={noteAt(2, 1.2)} color={ZONES[0].color} y={CARD.y + 465} i={0} />
        <Note text={ZONES[1].note} at={noteAt(3)} x={cardX(1) + 24} y={CARD.y + 215} w={272} h={140} r={2} />
        <Stamp text={ZONES[1].stamp} at={noteAt(3, 1.2)} color={ZONES[1].color} y={CARD.y + 465} i={1} />
        <Note text={ZONES[2].note} at={noteAt(5)} x={cardX(2) + 24} y={CARD.y + 215} w={272} h={120} r={-2} />
        <Stamp text={ZONES[2].stamp} at={noteAt(5, 1.2)} color={ZONES[2].color} y={CARD.y + 465} i={2} />
        {/* tachado: la página deja de ser la culpable cuando el CTR es altísimo */}
        <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
          {si === 4 && <Draw d={`M${cardX(1) + 30},${CARD.y + 500} L${cardX(1) + 290},${CARD.y + 480}`} p={prog(t, st[4] + 1.3, 0.4)} stroke={RED} strokeWidth={9} />}
          {si === 4 && <Draw d={`M${cardX(1) + 30},${CARD.y + 520} L${cardX(1) + 290},${CARD.y + 500}`} p={prog(t, st[4] + 1.5, 0.4)} stroke={RED} strokeWidth={9} />}
        </svg>

        {/* ── bloque 3: banner final ── */}
        {si === 6 && (() => {
          const p = sp(st[6] + 1.0, {damping: 14, stiffness: 120, mass: 0.7});
          return (
            <div style={{position: 'absolute', left: 40, right: 40, top: 1782 + (1 - p) * 140, height: 104, borderRadius: 52, background: INK, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 58, fontWeight: 700, boxShadow: '0 12px 28px rgba(0,0,0,.3)', opacity: p}}>
              envía el desglose a quien es dueño del paso →
            </div>
          );
        })()}
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(255,255,255,0) 60%, rgba(120,105,70,.2) 100%)', pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
