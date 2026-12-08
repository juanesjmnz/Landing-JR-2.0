import timing from './timing.json';

export const FPS = 30;
export const DURATION_SEC: number = timing.duration;

// Guion en español (adaptación del reel original). `scene` indica qué escena visual acompaña a cada línea.
export const CHUNKS: {text: string; scene: number}[] = [
  {text: 'Cuando un anuncio no vende, ¿quién tiene que arreglarlo?', scene: 0},
  {text: 'Casi siempre lo notas por el punto donde pierde a la gente.', scene: 0},
  {text: 'Cuando escalo, grafico el tráfico de cada anuncio,', scene: 1},
  {text: 'desde la impresión hasta la compra, y miro dónde cae la línea.', scene: 1},
  {text: 'Si cae antes del clic, la gente lo vio y no le importó lo suficiente como para tocarlo,', scene: 2},
  {text: 'así que eso es del creativo.', scene: 2},
  {text: 'Si hacen clic y no agregan al carrito, el anuncio básicamente cumplió.', scene: 3},
  {text: 'Entraron por lo que prometía, y normalmente la página destaca otros argumentos de venta,', scene: 3},
  {text: 'así que se van, y eso es de la página,', scene: 3},
  {text: 'a menos que el CTR esté muy por encima de tus otros anuncios.', scene: 4},
  {text: 'Entonces pueden ser clics por curiosidad que ninguna página va a vender, así que vuelve al creativo.', scene: 4},
  {text: 'Y si agregan al carrito pero abandonan en el checkout, lo querían hasta que el precio los sorprendió,', scene: 5},
  {text: 'así que arregla la oferta antes de tocar el anuncio.', scene: 5},
  {text: 'Saca primero ese desglose', scene: 6},
  {text: 'y envíaselo a quien sea dueño de ese paso.', scene: 6},
];

export type Scene = {
  data: number[]; // "este anuncio", 5 puntos: impresiones, clics, carrito, checkout, compra
  red: number | null; // segmento resaltado en rojo
  circle: number | null; // punto rodeado
  ctr: boolean;
  check: boolean; // check dibujado sobre el tramo sano
  arrows: boolean;
  underline: number[]; // 0 Creativo, 1 Página, 2 Oferta
  notes: string[]; // notas que aparecen en esta escena (se acumulan)
  cam: {s: number; cx: number; cy: number}; // cámara virtual
};

export const OTHERS = [100, 62, 38, 28, 24];
const BASE = [100, 62, 40, 30, 25];
const N = {circle: null, ctr: false, check: false, arrows: false, underline: [] as number[], notes: [] as string[]};

export const SCENES: Scene[] = [
  {...N, data: [100, 20, 14, 10, 8], red: 0, cam: {s: 1.35, cx: 400, cy: 905}},
  {...N, data: BASE, red: null, cam: {s: 1.0, cx: 540, cy: 960}},
  {...N, data: [100, 20, 14, 10, 8], red: 0, circle: 1, underline: [0], notes: ['no hicieron clic'], cam: {s: 1.35, cx: 400, cy: 905}},
  {...N, data: [100, 62, 20, 15, 12], red: 1, circle: 2, check: true, underline: [1], notes: ['no era lo que prometía el anuncio'], cam: {s: 1.35, cx: 560, cy: 905}},
  {...N, data: [100, 90, 22, 17, 13], red: 1, circle: 1, ctr: true, underline: [0], notes: ['clics por curiosidad'], cam: {s: 1.45, cx: 420, cy: 880}},
  {...N, data: [100, 62, 42, 12, 10], red: 2, circle: 3, underline: [2], notes: ['sorpresa de precio'], cam: {s: 1.35, cx: 720, cy: 905}},
  {...N, data: BASE, red: null, arrows: true, underline: [0, 1, 2], cam: {s: 1.0, cx: 540, cy: 960}},
];
