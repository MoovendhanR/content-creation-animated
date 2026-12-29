import {Composition} from 'remotion';
import {SensoryShapes, SensoryProps} from './SensoryShapes';
import {ToddlerFlashcards, FlashcardProps} from './ToddlerFlashcards';

const defaultItems = [
  {label: 'Red', icon: 'circle', color: '#ef4444'},
  {label: 'Sun', icon: 'sun', color: '#facc15'},
  {label: 'Star', icon: 'star', color: '#60a5fa'},
  {label: 'Heart', icon: 'heart', color: '#f472b6'}
];

export const RemotionRoot = () => (
  <>
    <Composition<SensoryProps>
      id="SensoryShapes"
      component={SensoryShapes}
      durationInFrames={450}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{theme: 'high-contrast-sensory', items: defaultItems, audioFile: '', durationInFrames: 450}}
    />
    <Composition<FlashcardProps>
      id="ToddlerFlashcards"
      component={ToddlerFlashcards}
      durationInFrames={450}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{theme: 'toddler-flashcards', items: defaultItems, audioFile: '', durationInFrames: 450}}
    />
  </>
);
