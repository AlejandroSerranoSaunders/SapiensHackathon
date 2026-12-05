"use client";

import { useState } from "react";
import type { VisualImage as VisualImageData } from "@/lib/visual-template-moments";

/** Display a credited image supplied by a visual moment, with a graceful broken-link fallback. */
export function VisualImage({ image }: { image: VisualImageData }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <figure className="visual-image">
      <img src={image.url} alt={image.alt} loading="lazy" onError={() => setFailed(true)} />
      {(image.credit || image.sourceUrl) && (
        <figcaption>
          {image.credit && <span>{image.credit}</span>}
          {image.sourceUrl && <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">Image source ↗</a>}
        </figcaption>
      )}
    </figure>
  );
}
