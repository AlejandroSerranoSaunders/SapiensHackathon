"use client";

import { useId, useState, type KeyboardEvent } from "react";
import type { RegionalMapVisualMoment, VisualInteractionTarget } from "@/lib/visual-template-moments";
import styles from "./regional-map-template.module.css";

type Props = {
  moment: RegionalMapVisualMoment;
  currentTime: number;
  onSelectTarget: (target: VisualInteractionTarget) => void;
};

export default function RegionalMapTemplate({ moment, currentTime, onSelectTarget }: Props) {
  const titleId = useId();
  const [selected, setSelected] = useState<string>("");
  const { data } = moment;
  const visibleRegions = data.regions.filter((region) => region.at <= currentTime);
  const visibleLabels = data.labels.filter((label) => label.at <= currentTime);

  const activate = (id: string, label: string, detail: string, evidence: string, at: number) => {
    setSelected(id);
    onSelectTarget({ id, label, detail, evidence, at });
  };

  const handleKey = (event: KeyboardEvent<SVGElement>, id: string, label: string, detail: string, evidence: string, at: number) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      activate(id, label, detail, evidence, at);
    }
  };

  return (
    <section className={styles.card} aria-labelledby={titleId}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{data.year} · PROPOSED ANNEXATION</p>
          <h2 id={titleId}>{data.title}</h2>
          <p className={styles.summary}>{data.summary}</p>
        </div>
      </header>

      <div className={styles.mapFrame}>
        <svg
          className={styles.map}
          viewBox={data.viewBox}
          role="group"
          aria-label="Map of the Bay Area with the areas named in the proposed Greater San Francisco expansion circled"
        >
          <image
            href={data.image.src}
            x="0"
            y="0"
            width={data.image.width}
            height={data.image.height}
          />
          {visibleRegions.map((region) => {
            const { oval } = region;
            const isSelected = selected === region.id;
            return (
              <g key={region.id}>
                <ellipse
                  cx={oval.cx}
                  cy={oval.cy}
                  rx={oval.rx}
                  ry={oval.ry}
                  transform={oval.rot ? `rotate(${oval.rot} ${oval.cx} ${oval.cy})` : undefined}
                  className={`${styles.bubble} ${isSelected ? styles.selected : ""}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${region.name}. ${region.detail} Select to inspect and explore this point.`}
                  aria-pressed={isSelected}
                  onClick={() => activate(region.id, region.name, region.detail, region.evidence, region.at)}
                  onKeyDown={(event) => handleKey(event, region.id, region.name, region.detail, region.evidence, region.at)}
                />
                <text
                  className={styles.bubbleLabel}
                  x={region.label.x}
                  y={region.label.y}
                  textAnchor={region.label.anchor}
                  aria-hidden="true"
                >
                  {region.name}
                </text>
              </g>
            );
          })}
          {visibleLabels.map((label) => (
            <text
              key={label.id}
              className={styles.placeLabel}
              x={label.x}
              y={label.y}
              textAnchor={label.anchor}
              aria-hidden="true"
            >
              {label.text}
            </text>
          ))}
        </svg>
      </div>

      {data.outcomeAt <= currentTime && <p className={styles.outcome}>{data.outcome}</p>}
      {data.followUpAt <= currentTime && <p className={styles.followUp}>{data.followUpOutcome}</p>}
    </section>
  );
}
