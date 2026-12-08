import {AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import timing from './timing.json';
import {CHUNKS, OTHERS, SCENES} from './script';

const fontFamily = 'CaveatLocal, cursive';
const face = new FontFace('CaveatLocal', `url(${staticFile('caveat.woff2')})`, {weight: '400 700'});
face.load().then((f) => document.fonts.add(f));

const COLX = [120, 330, 560, 770, 960];
const LABELS = [['impresiones'], ['clics'], ['agregar al', 'carrito'], ['checkout'], ['compra']];
const HEADERS = ['CREATIVO', 'PÁGINA', 'OFERTA'];
const HEADX = [190, 450, 770];
const Y = (v: number) => 1180 - v * 7.6;
const BLUE = '#2f4a85';
const RED = '#c8372d';
const NOTES = [
  {text: 'no hicieron clic', x: 60, y: 1320, w: 250, h: 170, r: -3, scene: 2},
  {text: 'no era lo que prometía el anuncio', x: 350, y: 1320, w: 300, h: 180, r: 2, scene: 3},
  {text: 'clics por curiosidad', x: 150, y: 1440, w: 260, h: 140, r: -2, scene: 4},
  {text: 'sorpresa de precio', x: 690, y: 1320, w: 280, h: 170, r: 3, scene: 5},
];

const c01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = Easing.inOut(Easing.cubic);
const prog = (t: number, a: number, d: number) => c01((t - a) / d);

// trazo que se "dibuja"
const Draw = ({d, p, ...rest}: {d: string; p: number} & React.SVGProps<SVGPathElement>) => p <= 0.002 ? null : (
  <path d={d} pathLength={1} strokeDasharray={`${p} 10`} fill="none" strokeLinecap="round" strokeLinejoin="round" {...rest} />
);

const linePath = (d: number[], x0 = 0, x1 = 4) => {
  const pts: string[] = [];
  for (let i = x0; i <= x1; i++) pts.push(`${i === x0 ? 'M' : 'L'}${COLX[i]},${Y(d[i])}`);
  return pts.join(' ');
};

// círculo trazado a mano (espiral ligera)
const circlePath = (cx: number, cy: number, rx: number, ry: number) => {
  const pts: string[] = [];
  for (let a = -0.6; a <= 2 * Math.PI + 0.7; a += 0.18) {
    const k = 1 + 0.07 * (a / (2 * Math.PI));
    pts.push(`${pts.length ? 'L' : 'M'}${(cx + Math.cos(a) * rx * k).toFixed(1)},${(cy + Math.sin(a) * ry * k).toFixed(1)}`);
  }
  return pts.join(' ');
};

const GHOST = [
  [100, 70, 48, 36, 30], [100, 58, 30, 22, 18], [100, 66, 42, 30, 27], [100, 54, 36, 26, 20], [100, 74, 44, 33, 28], [100, 60, 34, 27, 22],
];

export const Reel = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  const st = SCENES.map((_, s) => timing.chunks.find((c) => c.scene === s)!.start);
  let si = 0;
  st.forEach((x, i) => { if (t >= x - 0.05) si = i; });
  const sc = SCENES[si];
  const prev = SCENES[Math.max(0, si - 1)];
  const u = t - st[si];

  // --- cámara virtual con paneos y desenfoque de movimiento ---
  const camAt = (tt: number) => {
    let c = {...SCENES[0].cam};
    for (let i = 1; i < SCENES.length; i++) {
      const p = ease(prog(tt, st[i] - 0.25, 0.75));
      const k = SCENES[i].cam;
      c = {s: c.s + (k.s - c.s) * p, cx: c.cx + (k.cx - c.cx) * p, cy: c.cy + (k.cy - c.cy) * p};
    }
    // deriva lenta para dar vida
    const drift = 1 + 0.025 * c01((tt - st[si]) / 6);
    return {s: c.s * (si === 0 || si === SCENES.length - 1 ? 1 : drift), cx: c.cx, cy: c.cy};
  };
  const cam = camAt(t);
  const cam0 = camAt(t - 1 / fps);
  const speed = Math.hypot((cam.cx - cam0.cx) * cam.s, (cam.cy - cam0.cy) * cam.s) * fps + Math.abs(cam.s - cam0.s) * 800;
  const blur = Math.min(16, speed * 0.012);

  // --- datos del gráfico ---
  const k = ease(prog(t, st[si] - 0.1, 0.5));
  const data = sc.data.map((v, i) => (si === 0 ? v : prev.data[i] + (v - prev.data[i]) * k));
  const s1 = SCENES.length > 1 ? t - st[1] : 0;
  const thisDraw = si === 0 ? prog(t, 0.1, 0.9) : si === 1 ? prog(s1, 2.4, 1.6) : 1;
  const otherDraw = si === 0 ? prog(t, 0.3, 1.0) : 1;
  const ghostIn = si === 1 ? prog(s1, 0.3, 1.5) : 0;
  const ghostOut = si === 1 ? prog(s1, 2.2, 1.0) : 1;
  const dashedOp = si === 1 ? ghostOut : 1;
  const ghostOp = si === 1 ? 1 - ghostOut : 0;

  // --- overlays (rojo, círculo, CTR, check, flechas) por escena con fade al salir ---
  const overlays = (scene: typeof sc, idx: number, op: number) => {
    const b = st[idx];
    const redP = ease(prog(t, b + 0.15, 0.6));
    const circP = prog(t, b + 0.7, 0.55);
    const ctrP = prog(t, b + 1.2, 0.5);
    const chkP = prog(t, b + 1.0, 0.4);
    const dd = idx === si ? data : scene.data;
    return (
      <g key={idx} opacity={op}>
        {scene.red !== null && <Draw d={linePath(dd, scene.red, scene.red + 1)} p={redP} stroke={RED} strokeWidth={12} />}
        {scene.circle !== null && <Draw d={circlePath(COLX[scene.circle], Y(dd[scene.circle]), 46, 38)} p={circP} stroke={RED} strokeWidth={6} />}
        {scene.ctr && (
          <g opacity={ctrP}>
            <path d={`M${COLX[1] + 70},${Y(OTHERS[1])} V${Y(dd[1])} M${COLX[1] + 52},${Y(OTHERS[1])} H${COLX[1] + 88} M${COLX[1] + 52},${Y(dd[1])} H${COLX[1] + 88}`} stroke={BLUE} strokeWidth={5} fill="none" strokeLinecap="round" />
            <text x={COLX[1] + 105} y={(Y(OTHERS[1]) + Y(dd[1])) / 2 + 14} fontSize={48} fill={BLUE} fontWeight={700}>CTR</text>
          </g>
        )}
        {scene.check && <Draw d="M205,470 L232,505 L290,430" p={chkP} stroke={BLUE} strokeWidth={9} />}
        {scene.arrows &&
          [190, 450, 770].map((x, i) => {
            const p = ease(prog(t, b + 0.4 + i * 0.35, 0.7));
            return (
              <g key={x}>
                <Draw d={`M${x},1010 V1285`} p={p} stroke={BLUE} strokeWidth={6} />
                <Draw d={`M${x - 20},1262 L${x},1288 L${x + 20},1262`} p={c01((p - 0.7) / 0.3)} stroke={BLUE} strokeWidth={6} />
              </g>
            );
          })}
      </g>
    );
  };

  // --- subtítulos ---
  const chunk = [...timing.chunks].reverse().find((c) => t >= c.start - 0.05);
  const ci = chunk ? timing.chunks.indexOf(chunk) : -1;
  const showCap = chunk && t <= chunk.end + 0.35;
  const capIn = chunk ? spring({frame: frame - chunk.start * fps, fps, config: {damping: 200}, durationInFrames: 8}) : 1;

  const tx = 540 - cam.cx * cam.s;
  const ty = 960 - cam.cy * cam.s;

  return (
    <AbsoluteFill style={{background: '#efece3', fontFamily}}>
      <Audio src={staticFile('voz-es.mp3')} />

      <AbsoluteFill style={{transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${cam.s})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined, width: 1080, height: 1920}}>
        {/* cintas */}
        {[COLX[1], COLX[2]].map((x) => (
          <div key={x} style={{position: 'absolute', left: x - 18, top: -1500, width: 36, height: 2830, background: 'linear-gradient(90deg, rgba(205,180,120,.8), rgba(222,200,140,.8), rgba(205,180,120,.8))'}} />
        ))}

        {/* encabezados */}
        {HEADERS.map((h, i) => (
          <div key={h} style={{position: 'absolute', left: HEADX[i] - 100, top: 90, width: 200, height: 130, background: '#f7f8fb', boxShadow: '0 6px 14px rgba(0,0,0,.18)', transform: `rotate(${[-2, 1, -1][i]}deg)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 50, fontWeight: 700, color: '#1d2433', letterSpacing: 1}}>{h}</div>
        ))}

        {/* leyenda */}
        <div style={{position: 'absolute', left: 60, top: 300, fontSize: 40, color: '#33374a', opacity: otherDraw}}>
          <div><span style={{display: 'inline-block', width: 70, height: 6, background: BLUE, marginRight: 18, verticalAlign: 'middle'}} />este anuncio</div>
          <div style={{marginTop: 8}}><span style={{display: 'inline-block', width: 70, borderTop: '5px dashed #a9b0cf', marginRight: 18, verticalAlign: 'middle'}} />tus otros anuncios</div>
        </div>

        {/* notas adhesivas: caen y se asientan */}
        {NOTES.map((n) => {
          const at = st[n.scene] + 0.45;
          if (t < at) return null;
          const p = spring({frame: frame - at * fps, fps, config: {damping: 11, stiffness: 150, mass: 0.7}});
          const fall = (1 - p) * -90;
          return (
            <div key={n.text} style={{position: 'absolute', left: n.x, top: n.y + fall, width: n.w, height: n.h, background: 'linear-gradient(160deg,#f9e05c,#f2d23c)', boxShadow: `0 ${6 + 14 * p}px ${12 + 12 * p}px rgba(0,0,0,.25)`, transform: `rotate(${n.r + (1 - p) * -8}deg) scale(${0.85 + 0.15 * p})`, opacity: c01(p * 3), display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 14, fontSize: 48, fontWeight: 700, lineHeight: 1.05, color: '#1d1d1d'}}>
              {n.text}
            </div>
          );
        })}

        <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          {/* subrayados dibujados a mano */}
          {HEADERS.map((h, i) => {
            const cur = sc.underline.includes(i);
            const was = prev.underline.includes(i) && si > 0;
            const p = cur ? ease(prog(t, st[si] + 0.4, 0.5)) : 0;
            const op = cur ? 1 : was ? 1 - k : 0;
            const x = HEADX[i];
            return <Draw key={h} d={`M${x - 78},212 Q${x - 20},204 ${x + 78},209`} p={cur ? p : was ? 1 : 0} stroke={BLUE} strokeWidth={6} opacity={op} />;
          })}

          {/* otros anuncios: hilos fantasma que se funden en la media punteada */}
          {GHOST.map((g, i) => (
            <Draw key={i} d={linePath(g)} p={ghostIn} stroke="#aab2d0" strokeWidth={3} opacity={ghostOp * 0.8} />
          ))}
          <g opacity={dashedOp}>
            <Draw d={linePath(OTHERS)} p={otherDraw} stroke="#a9b0cf" strokeWidth={5} strokeDasharray="16 12" strokeDashoffset={0} style={{strokeDasharray: '16 12'}} opacity={otherDraw} />
          </g>

          {/* este anuncio */}
          {data.slice(0, -1).map((v, i) => {
            const seg = c01(thisDraw * 4 - i);
            if (seg <= 0.001) return null;
            const x2 = COLX[i] + (COLX[i + 1] - COLX[i]) * seg;
            const y2 = Y(v) + (Y(data[i + 1]) - Y(v)) * seg;
            return <line key={i} x1={COLX[i]} y1={Y(v)} x2={x2} y2={y2} stroke={BLUE} strokeWidth={9} strokeLinecap="round" />;
          })}
          {data.map((v, i) => (
            <circle key={i} cx={COLX[i]} cy={Y(v)} r={13} fill={BLUE} opacity={thisDraw > i / 4 - 0.001 ? 1 : 0} />
          ))}

          {si > 0 && overlays(prev, si - 1, 1 - k)}
          {overlays(sc, si, si === 0 ? 1 : k)}

          {LABELS.map((parts, i) =>
            parts.map((p, j) => (
              <text key={i + p} x={COLX[i]} y={1250 + j * 40} fontSize={36} fill="#33374a" textAnchor="middle" fontStyle="italic" opacity={otherDraw}>{p}</text>
            )),
          )}
        </svg>
      </AbsoluteFill>

      {/* viñeta de papel */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(255,255,255,0) 55%, rgba(120,105,70,.22) 100%)', pointerEvents: 'none'}} />

      {/* subtítulos */}
      {showCap && (
        <div style={{position: 'absolute', left: 30, right: 30, bottom: 50, textAlign: 'center', opacity: capIn, transform: `translateY(${(1 - capIn) * 14}px)`}}>
          <span style={{display: 'inline-block', background: 'rgba(20,22,32,.82)', color: '#fff', fontSize: 44, fontWeight: 600, lineHeight: 1.15, padding: '12px 24px', borderRadius: 18}}>
            {CHUNKS[ci].text}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};
