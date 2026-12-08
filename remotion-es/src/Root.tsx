import {Composition} from 'remotion';
import {Reel} from './Reel';
import {FPS, DURATION_SEC} from './script';

export const Root = () => (
  <Composition
    id="Reel"
    component={Reel}
    durationInFrames={Math.ceil(DURATION_SEC * FPS)}
    fps={FPS}
    width={1080}
    height={1920}
  />
);
