import {AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

export type SensoryProps = {
  theme: 'high-contrast-sensory';
  items: Array<{label: string; icon: string; color: string}>;
  audioFile: string;
  durationInFrames: number;
};

function starPoints(cx: number, cy: number, outer: number, inner: number, points = 5) {
  return Array.from({length: points * 2}, (_, i) => {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    return `${cx + Math.cos(angle) * radius},${cy + Math.sin(angle) * radius}`;
  }).join(' ');
}

export const SensoryShapes = ({audioFile, durationInFrames}: SensoryProps) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const cycle = 150;
  const local = frame % cycle;
  const phase = Math.floor(frame / cycle) % 3;
  const entrance = spring({frame: local, fps, config: {damping: 16, stiffness: 110, mass: 0.7}});
  const pulse = interpolate(local, [0, cycle / 2, cycle], [0.92, 1.08, 0.92], {extrapolateRight: 'clamp'});
  const drift = interpolate(local, [0, cycle], [-35, 35], {extrapolateRight: 'clamp'});
  const opacity = interpolate(frame, [0, 20, durationInFrames - 20, durationInFrames], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{backgroundColor: '#000', opacity}}>
      {audioFile ? <Audio src={staticFile(audioFile)} volume={0.28} /> : null}
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <rect width={width} height={height} fill="#fff" />
        {phase === 0 && (
          <g transform={`translate(${width / 2 + drift} ${height / 2}) scale(${entrance * pulse})`}>
            <circle r="300" fill="#e60000" />
            <circle r="210" fill="#000" />
            <circle r="120" fill="#fff" />
          </g>
        )}
        {phase === 1 && (
          <g transform={`translate(${width / 2} ${height / 2}) scale(${entrance * pulse}) rotate(${drift * 2})`}>
            <polygon points={starPoints(0, 0, 340, 150)} fill="#e60000" stroke="#000" strokeWidth="24" />
            <circle r="75" fill="#fff" />
          </g>
        )}
        {phase === 2 && (
          <g transform={`translate(${drift} 0)`}>
            {[0, 180, 360, 540].map((y, index) => (
              <path
                key={y}
                d={`M -300 ${y + 180} C 180 ${y - 180}, 500 ${y + 540}, 980 ${y + 180} S 1500 ${y - 180}, 2220 ${y + 180}`}
                fill="none"
                stroke={index % 2 ? '#e60000' : '#000'}
                strokeWidth="110"
              />
            ))}
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
