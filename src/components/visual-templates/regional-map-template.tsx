"use client";

import { useId, useState, type KeyboardEvent } from "react";
import type { RegionalMapVisualMoment, VisualInteractionTarget } from "@/lib/visual-template-moments";
import styles from "./regional-map-template.module.css";

type Props = {
  moment: RegionalMapVisualMoment;
  currentTime: number;
  onSelectTarget: (target: VisualInteractionTarget) => void;
};

function polygonPath(points: { x: number; y: number }[]): string | null {
  if (points.length < 3 || points.some(({ x, y }) => !Number.isFinite(x) || !Number.isFinite(y))) return null;
  return `${points.map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ")} Z`;
}

export default function RegionalMapTemplate({ moment, currentTime, onSelectTarget }: Props) {
  const titleId = useId();
  const [selected, setSelected] = useState<string>("");
  const { data } = moment;
  const visibleRegions = data.regions.filter((region) => region.at <= currentTime);
  const visibleCities = data.cities.filter((city) => city.at <= currentTime);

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
        <span className={styles.badge}>Schematic · not to scale</span>
      </header>

      <div className={styles.mapFrame}>
        <svg className={styles.map} viewBox="0 0 700 460" role="group" aria-label="Schematic map of the proposed Greater San Francisco expansion">
          <path className={styles.water} d="M350 0H700V460H350Q378 360 360 300Q390 228 351 177Q375 100 350 0Z" />
          <text className={styles.waterLabel} x="397" y="302" aria-hidden="true">SAN FRANCISCO BAY</text>
          {visibleRegions.map((region) => {
            const shape = polygonPath(region.polygon);
            const { x, y } = region.labelPosition;
            if (!shape || !Number.isFinite(x) || !Number.isFinite(y)) return null;
            return (
              <g key={region.id}>
                <path
                  d={shape}
                  className={`${styles.region} ${selected === region.id ? styles.selected : ""}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${region.name}. ${region.detail}. Select to inspect and explore this point.`}
                  aria-pressed={selected === region.id}
                  onClick={() => activate(region.id, region.name, region.detail, region.evidence, region.at)}
                  onKeyDown={(event) => handleKey(event, region.id, region.name, region.detail, region.evidence, region.at)}
                />
                <text className={styles.regionLabel} x={x} y={y} aria-hidden="true">
                  {region.name}
                </text>
              </g>
            );
          })}
          {visibleCities.map((city) => {
            if (!Number.isFinite(city.x) || !Number.isFinite(city.y)) return null;
            return (
              <g
                key={city.name}
                className={styles.city}
                role="button"
                tabIndex={0}
                aria-label={`${city.name}. Select to inspect and explore this point.`}
                aria-pressed={selected === city.name}
                onClick={() => activate(city.name, city.name, `A city mentioned in the proposed expansion.`, "", city.at)}
                onKeyDown={(event) => handleKey(event, city.name, city.name, "A city mentioned in the proposed expansion.", "", city.at)}
              >
                <circle className={selected === city.name ? styles.selectedDot : styles.dot} cx={city.x} cy={city.y} r="8" />
                <text className={styles.cityLabel} x={city.x + 13} y={city.y + 5} aria-hidden="true">{city.name}</text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className={styles.legend} aria-hidden="true">
        {visibleRegions.map((region) => <span key={region.id}>{region.name}</span>)}
        {visibleCities.map((city) => <span key={city.name}>{city.name}</span>)}
      </div>
      {data.outcomeAt <= currentTime && <p className={styles.outcome}>{data.outcome}</p>}
      {data.followUpAt <= currentTime && <p className={styles.followUp}>{data.followUpOutcome}</p>}
    </section>
  );
}
