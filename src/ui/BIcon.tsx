import { KINDS, Kind } from '../game/config';
import { thumb } from '../scene/thumbs';

/** A picture of a building, rendered from its 3D model. Falls back to an emoji. */
export function BIcon({ kind, size = 40 }: { kind: Kind; size?: number }) {
  const src = thumb(kind);
  if (!src) return <span style={{ fontSize: size * 0.7 }} aria-hidden>{KINDS[kind].icon}</span>;
  return <img className="bicon" src={src} width={size} height={size} alt="" draggable={false} />;
}
