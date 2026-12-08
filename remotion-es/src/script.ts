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
