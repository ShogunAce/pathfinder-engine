import React, { useEffect, useState } from "react";
import { DATA_URL } from "../../explore/src/lib/site";
import { THEMES } from "../../explore/src/lib/format";
import { problemPrompt } from "../../explore/src/lib/handoff";
import type { Problem } from "../../explore/src/lib/schema";

/** Ten problems from the map, one tap each. Shows nothing if the data does not load. */
export const MapPicks: React.FC<{ onPick: (text: string) => void; disabled?: boolean }> = ({ onPick, disabled }) => {
  const [problems, setProblems] = useState<Problem[]>([]);
  useEffect(() => {
    let on = true;
    fetch(DATA_URL).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => on && setProblems(d.problems)).catch(() => {});
    return () => { on = false; };
  }, []);
  if (!problems.length) return null;
  return (
    <div id="map-picks" className="w-full max-w-2xl pt-2 text-left">
      <p className="text-sm text-[var(--mute)] mb-3">
        Not sure what to choose? Start from a problem on{" "}
        <a href="/explore/" className="text-[var(--sky)] underline underline-offset-4 hover:text-white">the map</a>.
      </p>
      <div className="flex flex-wrap gap-2">
        {problems.map((p) => (
          <button key={p.id} type="button" disabled={disabled} onClick={() => onPick(problemPrompt(p))}
            className="inline-flex items-center gap-2 min-h-11 px-4 rounded-full text-sm text-[var(--ink)] bg-white/5 border border-[var(--hair)] hover:border-[var(--hair-strong)] hover:bg-white/10 transition-colors cursor-pointer">
            <i className="w-2.5 h-2.5 rounded-[3px]" style={{ background: THEMES[p.theme].color }} />
            {p.short}
          </button>
        ))}
      </div>
    </div>
  );
};
