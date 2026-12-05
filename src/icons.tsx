import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'left' | 'right' | 'up' | 'down' | 'plus' | 'x' | 'cal' | 'book' | 'cart' | 'gear' | 'copy' | 'search' | 'star'
  | 'clock' | 'people' | 'link' | 'edit' | 'check' | 'ext' | 'more' | 'heart' | 'trash' | 'eye' | 'eyeOff'
  | 'reset' | 'layers' | 'tag' | 'list' | 'save' | 'play' | 'grid';

const P = (d: string, k?: number) => <Path key={k} d={d} />;

const ICONS: Record<IconName, React.ReactNode> = {
  left: P('M15 18l-6-6 6-6'),
  right: P('M9 18l6-6-6-6'),
  up: P('M18 15l-6-6-6 6'),
  down: P('M6 9l6 6 6-6'),
  plus: P('M12 5v14M5 12h14'),
  x: P('M18 6L6 18M6 6l12 12'),
  cal: [<Rect key={0} x="3" y="5" width="18" height="16" rx="2" />, P('M3 10h18M8 3v4M16 3v4', 1)],
  book: [P('M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z', 0), P('M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5', 1)],
  cart: [<Circle key={0} cx="9" cy="20" r="1" />, <Circle key={1} cx="18" cy="20" r="1" />, P('M3 4h2l2.5 11h11L21 8H6.5', 2)],
  gear: [P('M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12', 0), <Circle key={1} cx="16" cy="6" r="2" />, <Circle key={2} cx="10" cy="12" r="2" />, <Circle key={3} cx="18" cy="18" r="2" />],
  copy: [<Rect key={0} x="9" y="9" width="12" height="12" rx="2" />, P('M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1', 1)],
  search: [<Circle key={0} cx="11" cy="11" r="7" />, P('M21 21l-4.3-4.3', 1)],
  star: P('M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z'),
  clock: [<Circle key={0} cx="12" cy="12" r="9" />, P('M12 7v5l3 2', 1)],
  people: [<Circle key={0} cx="9" cy="8" r="3.5" />, P('M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6', 1)],
  link: [P('M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1', 0), P('M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', 1)],
  edit: [P('M12 20h9', 0), P('M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', 1)],
  check: P('M20 6L9 17l-5-5'),
  ext: P('M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'),
  more: [<Circle key={0} cx="5" cy="12" r="1.2" />, <Circle key={1} cx="12" cy="12" r="1.2" />, <Circle key={2} cx="19" cy="12" r="1.2" />],
  heart: P('M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z'),
  trash: P('M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6'),
  eye: [P('M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z', 0), <Circle key={1} cx="12" cy="12" r="3" />],
  eyeOff: [P('M3 3l18 18', 0), P('M10.6 6.1A10 10 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3 3.6M6.6 6.6A17 17 0 0 0 2 12s3.6 6 10 6a9.7 9.7 0 0 0 4.4-1', 1)],
  reset: [P('M3 12a9 9 0 1 0 3-6.7L3 8', 0), P('M3 3v5h5', 1)],
  layers: [P('M12 2l10 5-10 5L2 7z', 0), P('M2 17l10 5 10-5M2 12l10 5 10-5', 1)],
  tag: [P('M20.6 13.4L13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z', 0), <Circle key={1} cx="7.5" cy="7.5" r="1.5" />],
  list: P('M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01'),
  save: [P('M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z', 0), P('M17 21v-8H7v8M7 3v5h8', 1)],
  play: P('M8 5v14l11-7z'),
  grid: [<Rect key={0} x="3" y="3" width="7" height="7" rx="1.5" />, <Rect key={1} x="14" y="3" width="7" height="7" rx="1.5" />, <Rect key={2} x="3" y="14" width="7" height="7" rx="1.5" />, <Rect key={3} x="14" y="14" width="7" height="7" rx="1.5" />],
};

export function Icon({ name, size = 20, color = '#F1F2F4', width = 2, fill = 'none' }: {
  name: IconName; size?: number; color?: string; width?: number; fill?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth={width}
      strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </Svg>
  );
}
