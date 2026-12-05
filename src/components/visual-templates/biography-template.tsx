import { useId } from "react";
import type { BiographyVisualMoment, VisualInteractionTarget } from "@/lib/visual-template-moments";
import styles from "./biography-template.module.css";
import { VisualImage } from "./visual-image";

type BiographyTemplateProps = {
  moment: BiographyVisualMoment;
  currentTime: number;
  onSelectTarget: (target: VisualInteractionTarget) => void;
};

function formatTime(seconds: number): string {
  const wholeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(wholeSeconds / 60);
  const remainder = wholeSeconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

export function BiographyTemplate({ moment, currentTime, onSelectTarget }: BiographyTemplateProps) {
  const titleId = useId();
  const { data } = moment;
  const visibleMilestones = data.milestones.filter((milestone) => milestone.at <= currentTime);

  return (
    <section className={styles.card} aria-labelledby={titleId}>
      <div className={styles.topline}>
        <span className={styles.eyebrow}>Historical profile</span>
        <span className={styles.episodeMark} aria-hidden="true">SF&nbsp; · &nbsp;01</span>
      </div>

      <header className={styles.header}>
        <div className={styles.monogram} aria-hidden="true">AR</div>
        <div className={styles.heading}>
          <h2 id={titleId}>{data.person}</h2>
          <p className={styles.role}>{data.role}</p>
        </div>
      </header>

      {data.image && <VisualImage image={data.image} />}

      <div className={styles.spellingNote}>
        <span className={styles.noteMark} aria-hidden="true">i</span>
        <p><strong>Transcript note.</strong> {data.spellingNote}</p>
      </div>

      <div className={styles.timelineHeading}>
        <h3>In this episode</h3>
        <span>{visibleMilestones.length} {visibleMilestones.length === 1 ? "moment" : "moments"} revealed</span>
      </div>

      {visibleMilestones.length > 0 ? (
        <ol className={styles.timeline}>
          {visibleMilestones.map((milestone, index) => (
            <li className={styles.milestone} key={`${milestone.at}-${milestone.label}`}>
              <span className={styles.rail} aria-hidden="true">
                <span className={styles.dot} />
                {index < visibleMilestones.length - 1 && <span className={styles.connector} />}
              </span>
              <div className={styles.milestoneBody}>
                <button className={styles.milestoneButton} type="button" onClick={() => onSelectTarget({ id: `milestone-${index}`, label: milestone.label, detail: milestone.detail, at: milestone.at, evidence: milestone.evidence })}>
                  <span>{milestone.label}</span>
                  <time dateTime={`PT${Math.floor(milestone.at)}S`}>{formatTime(milestone.at)}</time>
                </button>
                <p className={styles.detail}>{milestone.detail}</p>
                <p className={styles.evidence}><span>Episode says</span> “{milestone.evidence}”</p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.waiting}>This profile will unfold as the episode reaches Ruef’s story.</p>
      )}

      <footer className={styles.footer}>
        <span>Further reading</span>
        <a href={data.referenceUrl} target="_blank" rel="noopener noreferrer">
          San Francisco history reference (opens in a new tab) <span aria-hidden="true">↗</span>
        </a>
      </footer>
    </section>
  );
}
