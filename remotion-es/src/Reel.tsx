import {AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Sequence} from 'remotion';
import timing from './timing.json';
import {CHUNKS, OTHERS, SCENES} from './script';

const fontFamily = 'CaveatLocal, cursive';
const face = new FontFace('CaveatLocal', `url(${staticFile('caveat.woff2')})`, {weight: '400 700'});
face.load().then((f) => document.fonts.add(f));

const COLX = [120, 330, 560, 770, 960]; // impresiones, clics, carrito, checkout, compra
const LABELS = ['impresiones', 'clics', 'agregar al carrito', 'checkout', 'compra'];
const HEADERS = ['CREATIVO', 'PÁGINA', 'OFERTA'];
const HEADX = [190, 450, 770];
const Y = (v: number) => 1180 - v * 7.6;
const BLUE = '#2f4a85';
const RED = '#c8372d';

const pts = (d: number[]) => d.map((v, i) => `${COLX[i]},${Y(v)}`).join(' ');

export const Reel = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  // Escena actual = última escena cuyo primer fragmento ya empezó.
  const sceneStart = SCENES.map((_, s) => timing.chunks.find((c) => c.scene === s)!.start);
  let si = 0;
  sceneStart.forEach((st, i) => { if (t >= st - 0.05) si = i; });
  const sc = SCENES[si];
  const prev = SCENES[Math.max(0, si - 1)];
  const k = spring({frame: frame - sceneStart[si] * fps, fps, config: {damping: 200}, durationInFrames: 20});
  const data = sc.data.map((v, i) => prev.data[i] + (v - prev.data[i]) * (si === 0 ? 1 : k));
  const draw = interpolate(t, [0.3, 3.2], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});

  // Notas acumuladas
  const notes: {text: string; at: number}[] = [];
  SCENES.forEach((s, i) => s.notes.forEach((n) => notes.push({text: n, at: sceneStart[i] + 0.3})));
  const visible = notes.filter((n) => t >= n.at);
  const noteSlots = [
    {x: 90, y: 1300, r: -3}, {x: 470, y: 1295, r: 2}, {x: 90, y: 1490, r: 2}, {x: 470, y: 1490, r: -2},
  ];
  const noteOrder = [0, 1, 2, 3];

  const chunk = [...timing.chunks].reverse().find((c) => t >= c.start - 0.05);
  const chunkIdx = chunk ? timing.chunks.indexOf(chunk) : -1;
  const showCap = chunk && t <= chunk.end + 0.35;

  const circleP = spring({frame: frame - sceneStart[si] * fps - 8, fps, config: {damping: 14}});
  const ci = sc.circle;

  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, #f3f0e7 0%, #e6e1d3 100%)', fontFamily}}>
      <Audio src={staticFile('voz-es.mp3')} />

      {/* cintas */}
      {[COLX[1], COLX[2]].map((x) => (
        <div key={x} style={{position: 'absolute', left: x - 18, top: 0, width: 36, height: 1290, background: 'rgba(214,190,130,.75)'}} />
      ))}

      {/* encabezados */}
      {HEADERS.map((h, i) => {
        const u = sc.underline.includes(i);
        const w = spring({frame: frame - sceneStart[si] * fps - 4, fps, config: {damping: 200}});
        return (
          <div key={h} style={{position: 'absolute', left: HEADX[i] - 100, top: 90, width: 200, height: 130, background: '#f7f8fb', boxShadow: '0 6px 14px rgba(0,0,0,.18)', transform: `rotate(${[-2, 1, -1][i]}deg)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 50, fontWeight: 700, color: '#1d2433', letterSpacing: 1}}>
            <span style={{position: 'relative'}}>
              {h}
              {u && <span style={{position: 'absolute', left: 0, bottom: -6, height: 6, width: `${w * 100}%`, background: BLUE, borderRadius: 3}} />}
            </span>
          </div>
        );
      })}

      {/* leyenda */}
      <div style={{position: 'absolute', left: 60, top: 300, fontSize: 40, color: '#33374a'}}>
        <div><span style={{display: 'inline-block', width: 70, height: 6, background: BLUE, marginRight: 18, verticalAlign: 'middle'}} />este anuncio</div>
        <div style={{marginTop: 8}}><span style={{display: 'inline-block', width: 70, borderTop: '5px dashed #a9b0cf', marginRight: 18, verticalAlign: 'middle'}} />tus otros anuncios</div>
      </div>

      {/* gráfico */}
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <polyline points={pts(OTHERS)} fill="none" stroke="#a9b0cf" strokeWidth={5} strokeDasharray="16 12" pathLength={1} strokeDashoffset={0} opacity={draw} />
        {data.slice(0, -1).map((v, i) => {
          const seg = Math.max(0, Math.min(1, draw * 4 - i));
          const x2 = COLX[i] + (COLX[i + 1] - COLX[i]) * seg;
          const y2 = Y(v) + (Y(data[i + 1]) - Y(v)) * seg;
          return <line key={i} x1={COLX[i]} y1={Y(v)} x2={x2} y2={y2} stroke={sc.red === i ? RED : BLUE} strokeWidth={sc.red === i ? 11 : 9} strokeLinecap="round" />;
        })}
        {data.map((v, i) => <circle key={i} cx={COLX[i]} cy={Y(v)} r={13} fill={BLUE} opacity={draw > i / 4 ? 1 : 0} />)}
        {ci !== null && (
          <ellipse cx={COLX[ci]} cy={Y(data[ci])} rx={44 * circleP} ry={36 * circleP} fill="none" stroke={RED} strokeWidth={6} />
        )}
        {sc.ctr && (
          <g opacity={circleP}>
            <line x1={COLX[1] + 70} y1={Y(OTHERS[1])} x2={COLX[1] + 70} y2={Y(data[1])} stroke={BLUE} strokeWidth={5} />
            <line x1={COLX[1] + 55} y1={Y(OTHERS[1])} x2={COLX[1] + 85} y2={Y(OTHERS[1])} stroke={BLUE} strokeWidth={5} />
            <line x1={COLX[1] + 55} y1={Y(data[1])} x2={COLX[1] + 85} y2={Y(data[1])} stroke={BLUE} strokeWidth={5} />
            <text x={COLX[1] + 100} y={(Y(OTHERS[1]) + Y(data[1])) / 2 + 14} fontSize={46} fill={BLUE}>CTR</text>
          </g>
        )}
        {LABELS.map((l, i) => {
          const parts = l === 'agregar al carrito' ? ['agregar al', 'carrito'] : [l];
          return parts.map((p, j) => <text key={l + j} x={COLX[i]} y={1250 + j * 40} fontSize={36} fill="#33374a" textAnchor="middle" fontStyle="italic">{p}</text>);
        })}
      </svg>

      {/* notas adhesivas */}
      {visible.map((n, i) => {
        const slot = noteSlots[noteOrder[i]];
        const p = spring({frame: frame - n.at * fps, fps, config: {damping: 12, stiffness: 140}});
        return (
          <div key={n.text} style={{position: 'absolute', left: slot.x, top: slot.y, width: 330, height: 170, background: '#f7dc4f', boxShadow: '0 10px 20px rgba(0,0,0,.25)', transform: `rotate(${slot.r}deg) scale(${p})`, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 14, fontSize: 48, fontWeight: 700, lineHeight: 1.05, color: '#1d1d1d'}}>
            {n.text}
          </div>
        );
      })}

      {/* subtítulos */}
      {showCap && (
        <div style={{position: 'absolute', left: 30, right: 30, bottom: 50, textAlign: 'center'}}>
          <span style={{display: 'inline-block', background: 'rgba(20,22,32,.82)', color: '#fff', fontSize: 44, fontWeight: 600, lineHeight: 1.15, padding: '12px 24px', borderRadius: 18}}>
            {CHUNKS[chunkIdx].text}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};
