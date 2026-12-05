import { useId, useState } from "react";
import type { GeneratedVisualMoment, VisualInteractionTarget } from "@/lib/visual-template-moments";
import styles from "./generated-visual-template.module.css";
import { VisualImage } from "./visual-image";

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
  const listLabels = {
    timeline: "Episode timeline",
    "concept-map": "Related visual concepts",
    comparison: "Comparison points",
    process: "Ordered process stages",
    "evidence-board": "Transcript evidence cards",
  };
  const layoutClass = {
    timeline: styles.timeline,
    "concept-map": styles.conceptMap,
    comparison: styles.comparison,
    process: styles.process,
    "evidence-board": styles.evidenceBoard,
  }[data.type];

  return (
    <section className={styles.root} aria-labelledby={titleId}>
      <header className={styles.header}>
        <div>
          <p className="eyebrow">{data.parentId ? "AI exploration" : "Prepared for this episode"} · {data.type.replace("-", " ")}</p>
          <h2 id={titleId}>{moment.title}</h2>
          <p className={styles.summary}>{data.summary}</p>
        </div>
        <span className={styles.badge}>{data.provenance === "episode-grounded" ? "Transcript grounded" : "AI-generated explanation"}</span>
      </header>
      {data.image && <VisualImage image={data.image} />}
      <div className={`${styles.points} ${layoutClass}`} role="list" aria-label={listLabels[data.type]}>
        {points.map((point, index) => (
          <div role="listitem" key={point.id}>
            <button
              className={`${styles.point} ${selected === point.id ? styles.selected : ""} ${currentTime >= point.at ? styles.reached : styles.upcoming}`}
              type="button"
              aria-pressed={selected === point.id}
              onClick={() => {
                setSelected(point.id);
                onSelectTarget(point);
              }}
            >
              <span className={styles.marker} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span className={styles.pointCopy}><strong>{point.label}</strong><span>{point.detail}</span>{data.type === "evidence-board" && point.evidence && <q className={styles.evidence}>{point.evidence}</q>}<small>{clock(point.at)} · click to inspect</small></span>
            </button>
          </div>
        ))}
      </div>
      <footer className={styles.footer}>
        <span>{data.provenance === "episode-grounded" ? "Details include transcript excerpts." : "Some details are AI-generated explanations."}</span>
        <span>{points.length} visual {points.length === 1 ? "element" : "elements"}</span>
      </footer>
    </section>
  );
}
