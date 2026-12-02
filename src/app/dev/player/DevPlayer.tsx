"use client";

import { useState } from "react";
import { VideoPlayer } from "@/components/video/VideoPlayer";
import { useCountdown } from "@/hooks/useCountdown";
import type { PlaybackSources, VideoSource, WorkImage } from "@/lib/types";

/** Player plus the auto-next countdown, so onEnded can be tested without the work page. */
export function DevPlayer(props: {
  title: string;
  source: VideoSource;
  sources: PlaybackSources;
  poster: WorkImage | null;
  nextTitle?: string;
}) {
  const [log, setLog] = useState<string[]>([]);
  const countdown = useCountdown(5, () => setLog((l) => [...l, "auto-next fired"]));

  return (
    <div>
      <VideoPlayer
        title={props.title}
        source={props.source}
        sources={props.sources}
        poster={props.poster}
        globalShortcuts
        onEnded={() => {
          setLog((l) => [...l, "ended"]);
          countdown.start();
        }}
        onNext={() => setLog((l) => [...l, "next (N)"])}
      />
      <div className="label mt-3 flex flex-wrap items-center gap-4 text-mute">
        <button type="button" className="text-paper" onClick={countdown.start}>
          [ Simulate ended ]
        </button>
        {countdown.running && (
          <>
            <span className="text-paper">
              Next: {props.nextTitle} in {countdown.remaining}
            </span>
            <span className="h-px w-24 bg-line">
              <span className="block h-px bg-orange" style={{ width: `${countdown.progress * 100}%` }} />
            </span>
            <button type="button" className="text-paper" onClick={countdown.cancel}>
              [ Cancel ]
            </button>
          </>
        )}
        <span data-testid="log">{log.join(" · ")}</span>
      </div>
    </div>
  );
}
