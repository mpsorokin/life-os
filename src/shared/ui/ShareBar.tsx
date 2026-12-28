import { shareStyle } from './color.ts';
import './shareBar.css';

// How much of something is done. It takes the colour of a parent with class `tinted`,
// otherwise the accent. The number itself has to stand next to it in words.
export function ShareBar({ share }: { share: number }) {
  return <i className="share-bar" style={shareStyle(share)} />;
}
