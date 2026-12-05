import { useId, useState } from "react";
import type { GeneratedVisualMoment, VisualInteractionTarget } from "@/lib/visual-template-moments";

type Props = {
  moment: GeneratedVisualMoment;
  currentTime: number;
  onSelectTarget: (target: VisualInteractionTarget) => void;
};

function clock(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

export function GeneratedVisualTemplate({ moment, currentTime, onSelectTarget }: Props) {
  const titleId = useId();
  const [selected, setSelected] = useState<string>("");
  const { data } = moment;
  const points = data.points.filter((point) => point.at <= currentTime || data.parentId !== undefined);

  return (
    <section className="generated-visual" aria-labelledby={titleId}>
      <header className="generated-visual-header">
        <div>
          <p className="eyebrow">{data.parentId ? "AI exploration" : "Prepared for this episode"} · {data.type.replace("-", " ")}</p>
          <h2 id={titleId}>{moment.title}</h2>
          <p className="generated-visual-summary">{data.summary}</p>
        </div>
        <span className="generated-visual-badge">{data.provenance === "episode-grounded" ? "Transcript grounded" : "AI-generated explanation"}</span>
      </header>
      <div className={`generated-visual-points ${data.type}`} role="list" aria-label={data.type === "timeline" ? "Episode timeline" : "Visual concepts"}>
        {points.map((point, index) => (
          <div role="listitem" key={point.id}>
            <button
              className={`generated-visual-point ${selected === point.id ? "selected" : ""} ${currentTime >= point.at ? "reached" : "upcoming"}`}
              type="button"
              aria-pressed={selected === point.id}
              onClick={() => {
                setSelected(point.id);
                onSelectTarget(point);
              }}
            >
              <span className="generated-point-marker" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span className="generated-point-copy"><strong>{point.label}</strong><span>{point.detail}</span><small>{clock(point.at)} · click to inspect</small></span>
            </button>
          </div>
        ))}
      </div>
      <footer className="generated-visual-footer">
        <span>{data.provenance === "episode-grounded" ? "Details include transcript excerpts." : "Some details are AI-generated explanations."}</span>
        <span>{points.length} visual {points.length === 1 ? "element" : "elements"}</span>
      </footer>
    </section>
  );
}
