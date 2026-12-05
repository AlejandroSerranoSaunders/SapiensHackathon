"use client";

import { useId, useState } from "react";
import type { GeneratedVisualMoment, VisualInteractionTarget } from "@/lib/visual-template-moments";
import styles from "./generated-visual-template.module.css";
import { VisualImage } from "./visual-image";

type Props = {
  moment: GeneratedVisualMoment;
  currentTime: number;
  onSelectTarget: (target: VisualInteractionTarget) => void;
  onSeek: (time: number) => void;
};

function clock(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function GeneratedVisualTemplate(props: Props) {
  return <MomentCanvas key={props.moment.id} {...props} />;
}

function MomentCanvas({ moment, currentTime, onSelectTarget, onSeek }: Props) {
  const titleId = useId();
  const [selected, setSelected] = useState("");
  const { data } = moment;
  const revealed = (point: VisualInteractionTarget) => Boolean(data.parentId) || point.at <= Math.max(currentTime, moment.start);
  const latest = data.points.filter(revealed).reduce<VisualInteractionTarget | undefined>(
    (latest, point) => !latest || point.at >= latest.at ? point : latest,
    undefined,
  );
  const focalPoint = data.points.find((point) => point.id === selected) ?? latest ?? data.points[0];
  const select = (point: VisualInteractionTarget) => {
    setSelected(point.id);
    onSelectTarget(point);
  };
  const status = (point: VisualInteractionTarget) => selected === point.id || latest?.id === point.id
    ? "current" : revealed(point) ? "reached" : "upcoming";
  const simplePoint = (point: VisualInteractionTarget, showPlaybackTime = true) => (
    <button key={point.id} type="button" className={styles.entry} data-status={status(point)}
      aria-pressed={selected === point.id} disabled={!revealed(point)} onClick={() => select(point)}>
      {(point.dateLabel || showPlaybackTime) && <small>{point.dateLabel ?? clock(point.at)}</small>}
      <strong>{point.label}</strong>
      {revealed(point) && <span>{point.detail}</span>}
    </button>
  );

  let content;
  switch (data.type) {
    case "timeline": {
      const progress = Math.max(0, Math.min(100, 100 * (currentTime - moment.start) / (moment.end - moment.start)));
      content = <div className={styles.timeline} aria-label="Episode timeline">
        <div className={styles.timeAxis} aria-hidden="true">
          <span style={{ left: `${progress}%` }} />
          {data.points.map((point) => <i key={point.id} data-status={status(point)}
            style={{ left: `${100 * (point.at - moment.start) / (moment.end - moment.start)}%` }} />)}
        </div>
        <div className={styles.timeEnds}><span>{data.points.find((point) => point.dateLabel)?.dateLabel}</span><span>{[...data.points].reverse().find((point) => point.dateLabel)?.dateLabel}</span></div>
        <div className={styles.milestones}>{data.points.map((point) => simplePoint(point, false))}</div>
      </div>;
      break;
    }
    case "concept-map": {
      const connections = data.connections ?? [];
      const positions = data.points.map((point, index) => {
        const angle = 2 * Math.PI * index / data.points.length - Math.PI / 2;
        return { point, x: 50 + 34 * Math.cos(angle), y: 50 + 34 * Math.sin(angle) };
      });
      const activeLinks = connections.filter((link) => (data.parentId || currentTime >= link.at) &&
        data.points.some((point) => point.id === link.from && revealed(point)) &&
        data.points.some((point) => point.id === link.to && revealed(point)));
      const highlighted = (link: (typeof connections)[number]) => selected === link.from || selected === link.to;
      content = connections.length ? <div className={styles.network}>
        <div className={styles.graph}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {activeLinks.map((link, index) => {
              const from = positions.find(({ point }) => point.id === link.from);
              const to = positions.find(({ point }) => point.id === link.to);
              return from && to && <line key={index} x1={from.x} y1={from.y} x2={to.x} y2={to.y}
                data-highlighted={highlighted(link)} vectorEffect="non-scaling-stroke" />;
            })}
          </svg>
          {positions.map(({ point, x, y }) => <button key={point.id} type="button"
            style={{ left: `${x}%`, top: `${y}%` }} data-status={status(point)}
            aria-pressed={selected === point.id} disabled={!revealed(point)} onClick={() => select(point)}>
            {point.label}
          </button>)}
        </div>
        <div className={styles.connections}>
          {activeLinks.map((link, index) => {
            const from = positions.find(({ point }) => point.id === link.from)?.point;
            const to = positions.find(({ point }) => point.id === link.to)?.point;
            if (!from || !to) return null;
            const detail = `${from.label} · ${link.label} · ${to.label}`;
            return <button key={index} type="button" data-highlighted={highlighted(link)}
              onClick={() => select({ id: `connection-${index}`, label: link.label, detail, at: link.at, evidence: link.evidence })}>
              {detail}
            </button>;
          })}
        </div>
      </div> : <div className={styles.concepts}>{data.points.map((point) => simplePoint(point))}</div>;
      break;
    }
    case "comparison":
      content = <div className={styles.comparison}>{data.points.map((point) => simplePoint(point))}</div>;
      break;
    case "process":
      content = <ol className={styles.process}>{data.points.map((point) =>
        <li key={point.id}>{simplePoint(point)}</li>)}</ol>;
      break;
    case "evidence-board":
      content = <div className={styles.evidenceBoard}>
        {focalPoint && revealed(focalPoint) && <blockquote>
          <p>“{focalPoint.evidence}”</p>
          <cite>Episode transcript · {clock(focalPoint.at)}</cite>
          <button className={styles.quoteJump} type="button" onClick={() => onSeek(focalPoint.at)}>Go to {clock(focalPoint.at)}</button>
        </blockquote>}
        <div className={styles.evidenceIndex}>{data.points.map((point) => simplePoint(point))}</div>
      </div>;
      break;
    case "archival-photo":
      content = <div className={styles.archival}>
        {data.image && <VisualImage image={data.image} fallback={<p role="status">Photo unavailable. {data.image.sourceUrl && <a href={data.image.sourceUrl}>View image source</a>}</p>} />}
        <div className={styles.annotations} aria-label="Photo context">{data.points.map((point) => simplePoint(point))}</div>
      </div>;
      break;
  }

  return (
    <section className={styles.root} data-layout={data.type} aria-labelledby={titleId}>
      <header className={styles.header}>
        <div>
          <p className="eyebrow">{data.type === "concept-map" ? "Relationships" : data.type.replace("-", " ")}</p>
          <h2 id={titleId}>{moment.title}</h2>
          <p>{data.summary}</p>
        </div>
        {data.provenance === "AI-generated" && <span className={styles.badge}>Includes AI interpretation</span>}
      </header>
      {content}
      {data.image && data.type !== "archival-photo" && <VisualImage image={data.image} />}
    </section>
  );
}
