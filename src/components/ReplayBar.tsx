import { useEffect } from 'react';
import { pad3 } from '../lib/labels';

interface ReplayBarProps {
  /** Virtual minute of each recorded snapshot. */
  minutes: number[];
  index: number | null;
  playing: boolean;
  onIndex: (index: number | null) => void;
  onPlaying: (playing: boolean) => void;
}

/**
 * Replays a finished run from the snapshots recorded while it was streaming.
 * index === null means "show the final state".
 */
export function ReplayBar({ minutes, index, playing, onIndex, onPlaying }: ReplayBarProps) {
  const last = minutes.length - 1;
  const current = index ?? last;

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      onIndex(current >= last ? last : current + 1);
      if (current + 1 >= last) onPlaying(false);
    }, 120);
    return () => clearInterval(timer);
  }, [playing, current, last, onIndex, onPlaying]);

  if (minutes.length < 2) return null;

  return (
    <div className="replay">
      <button
        className="btn btn--primary"
        onClick={() => {
          if (!playing && current >= last) onIndex(0);
          onPlaying(!playing);
        }}
      >
        {playing ? 'Pause replay' : current >= last ? 'Replay run' : 'Play'}
      </button>
      <input
        type="range"
        min={0}
        max={last}
        value={current}
        aria-label="Replay position"
        onChange={(e) => {
          onPlaying(false);
          onIndex(Number(e.target.value));
        }}
      />
      <span className="replay__minute">min {pad3(minutes[current] ?? 0)}</span>
      {index !== null && index < last && (
        <button
          className="btn btn--quiet"
          onClick={() => {
            onPlaying(false);
            onIndex(null);
          }}
        >
          Show end
        </button>
      )}
    </div>
  );
}
