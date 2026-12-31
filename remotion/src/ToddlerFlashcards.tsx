import {AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

export type FlashcardProps = {
  theme: 'toddler-flashcards';
  items: Array<{label: string; icon: string; color: string}>;
  audioFile: string;
  durationInFrames: number;
};

function Icon({icon, color}: {icon: string; color: string}) {
  if (icon === 'star') {
    return <path d="M0,-150 L44,-48 L154,-38 L72,34 L94,142 L0,88 L-94,142 L-72,34 L-154,-38 L-44,-48 Z" fill={color} stroke="#334155" strokeWidth="12" />;
  }
  if (icon === 'heart') {
    return <path d="M0,150 C-210,20 -170,-150 -35,-150 C-10,-150 0,-120 0,-120 C0,-120 10,-150 35,-150 C170,-150 210,20 0,150 Z" fill={color} stroke="#334155" strokeWidth="12" />;
  }
  if (icon === 'sun') {
    return <g stroke={color} strokeWidth="28" strokeLinecap="round">
      {Array.from({length: 10}).map((_, i) => <line key={i} x1="0" y1="-190" x2="0" y2="-280" transform={`rotate(${i * 36})`} />)}
      <circle r="145" fill={color} stroke="#334155" strokeWidth="12" />
    </g>;
  }
  return <circle r="165" fill={color} stroke="#334155" strokeWidth="12" />;
}

export const ToddlerFlashcards = ({items, audioFile, durationInFrames}: FlashcardProps) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const safeItems = items.length > 0
    ? items
    : [{label: 'Color', icon: 'circle', color: '#60a5fa'}];
  const cardDuration = Math.max(90, Math.floor(durationInFrames / safeItems.length));
  const index = Math.min(safeItems.length - 1, Math.floor(frame / cardDuration));
  const local = frame - index * cardDuration;
  const item = safeItems[index];
  const entrance = spring({frame: local, fps, config: {damping: 12, stiffness: 120, mass: 0.8}});
  const float = interpolate(local, [0, cardDuration / 2, cardDuration], [-12, 12, -12], {extrapolateRight: 'clamp'});
  const fadeOut = interpolate(local, [cardDuration - 20, cardDuration], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const opacity = Math.min(interpolate(local, [0, 18], [0, 1], {extrapolateRight: 'clamp'}), fadeOut);
  const backgrounds = ['#fef3c7', '#dcfce7', '#e0e7ff', '#fce7f3'];

  return (
    <AbsoluteFill style={{backgroundColor: backgrounds[index % backgrounds.length], opacity}}>
      {audioFile ? <Audio src={staticFile(audioFile)} volume={0.28} /> : null}
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        <circle cx="220" cy="180" r="90" fill="#fff" opacity="0.65" />
        <circle cx="1700" cy="850" r="130" fill="#fff" opacity="0.45" />
        <g transform={`translate(960 ${430 + float}) scale(${entrance})`}>
          <Icon icon={item.icon} color={item.color} />
        </g>
        <g transform={`translate(960 850) scale(${entrance})`}>
          <rect x="-520" y="-85" width="1040" height="170" rx="85" fill="#fff" opacity="0.92" />
          <text x="0" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="110" fontWeight="800" fill="#334155">{item.label}</text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
