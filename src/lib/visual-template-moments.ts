import type { Cue } from "@/lib/episode-files";

export type BiographyMilestone = {
  at: number;
  label: string;
  detail: string;
  evidence: string;
};

export type BiographyTemplateData = {
  type: "biography";
  person: string;
  role: string;
  transcriptSpelling: string;
  spellingNote: string;
  referenceUrl: string;
  image?: VisualImage;
  milestones: BiographyMilestone[];
};

export type VisualImage = { url: string; alt: string; credit?: string; sourceUrl?: string };

export type MapOval = { cx: number; cy: number; rx: number; ry: number; rot?: number };

export type MapLabelAnchor = "start" | "middle" | "end";

export type MapRegion = {
  id: string;
  name: string;
  detail: string;
  at: number;
  evidence: string;
  oval: MapOval;
  label: { x: number; y: number; anchor: MapLabelAnchor };
};

export type MapLabel = {
  id: string;
  text: string;
  x: number;
  y: number;
  anchor: MapLabelAnchor;
  at: number;
};

/** Base map drawn at this size, in the same units as the ovals. */
export type MapImage = { src: string; width: number; height: number };

export type MapTemplateData = {
  type: "regional-map";
  title: string;
  year: string;
  summary: string;
  image: MapImage;
  viewBox: string;
  regions: MapRegion[];
  labels: MapLabel[];
  outcomeAt: number;
  outcome: string;
  followUpAt: number;
  followUpOutcome: string;
};

export type GeneratedVisualPoint = {
  id: string;
  label: string;
  dateLabel?: string;
  detail: string;
  at: number;
  evidence: string;
};

export type VisualInteractionTarget = GeneratedVisualPoint;
export type VisualConnection = { from: string; to: string; label: string; at: number; evidence: string };

/** Layouts that have a renderer and validation rules the visual AI can use. */
export const AI_SUPPORTED_VISUAL_LAYOUTS = [
  { id: "timeline", use: "ordered events, milestones, or change over time" },
  { id: "concept-map", use: "related people, places, or ideas when their links are stated in the transcript" },
  { id: "comparison", use: "two sides, periods, or stated purposes that the transcript explicitly contrasts" },
  { id: "process", use: "ordered stages or steps whose sequence is described in the transcript" },
  { id: "evidence-board", use: "quote-centered claims or evidence that need clear speaker/transcript attribution" },
  { id: "archival-photo", use: "a specific photograph, historical image, or document that helps explain the passage" },
] as const;

export type AIVisualLayout = (typeof AI_SUPPORTED_VISUAL_LAYOUTS)[number]["id"];

export type GeneratedVisualMoment = VisualMomentBase & {
  templateId: "generated-visual";
  data: {
    type: AIVisualLayout;
    summary: string;
    points: GeneratedVisualPoint[];
    provenance: "episode-grounded" | "AI-generated";
    parentId?: string;
    image?: VisualImage;
    connections?: VisualConnection[];
  };
};

type VisualMomentBase = {
  id: string;
  title: string;
  start: number;
  end: number;
};

export type BiographyVisualMoment = VisualMomentBase & { templateId: "biography"; data: BiographyTemplateData };
export type RegionalMapVisualMoment = VisualMomentBase & { templateId: "regional-map"; data: MapTemplateData };
export type VisualMoment = BiographyVisualMoment | RegionalMapVisualMoment | GeneratedVisualMoment;

type AuthoredPoint = Omit<GeneratedVisualPoint, "id">;

function authoredVisual(
  id: string,
  title: string,
  start: number,
  end: number,
  type: GeneratedVisualMoment["data"]["type"],
  summary: string,
  points: AuthoredPoint[],
): GeneratedVisualMoment {
  return {
    id,
    templateId: "generated-visual",
    title,
    start,
    end,
    data: {
      type,
      summary,
      points: points.map((point, index) => ({ ...point, id: `${id}-point-${index + 1}` })),
      provenance: "episode-grounded",
    },
  };
}

function cueContaining(cues: Cue[], phrase: string): Cue | undefined {
  const normalize = (text: string) => text.replace(/\s+/g, " ").trim().toLocaleLowerCase();
  const normalized = normalize(phrase);
  return cues.find((cue) => normalize(cue.text).includes(normalized));
}

/**
 * Return authored visual moments for the San Francisco episode.
 * Their timing and displayed claims are anchored to the included VTT cues.
 */
export function buildSanFranciscoTemplateMoments(cues: Cue[]): VisualMoment[] {
  const transcript = cues.map((cue) => cue.text).join(" ").replace(/\s+/g, " ").toLocaleLowerCase();
  if (!transcript.includes("greater san francisco movement") || !transcript.includes("abe roof")) return [];

  const abeIntro = cueContaining(cues, "puppet master, Abe");
  const ruefConviction = cueContaining(cues, "sentenced to 14 years in prison");
  const ruefServed = cueContaining(cues, "four and a half years");
  const ruefDisbarred = cueContaining(cues, "stripped of his ability to practice law");
  const ruefBankrupt = cueContaining(cues, "died bankrupt");
  const biographyEnd = cueContaining(cues, "It's an incredible sequence of events");

  const movement = cueContaining(cues, "Greater San Francisco Movement");
  const marinAndSanMateo = cueContaining(cues, "annex southern Marin");
  const sanMateo = cueContaining(cues, "northern San Mateo County");
  const alameda = cueContaining(cues, "massive chunk of Alameda County");
  const eastBayCities = cueContaining(cues, "Oakland, Piedmont");
  const planDefeated = cueContaining(cues, "defeated the expansion plan");
  const laterAttempts = cueContaining(cues, "again in 1917");
  const mapEnd = cueContaining(cues, "desperate need for a grand");

  const recovery1911 = cueContaining(cues, "In 1911, just five short years");
  const theaterOpening = cueContaining(cues, "Court Theater opens in the Tenderloin neighborhood");
  const symphonyConcert = cueContaining(cues, "very first concert of the");
  const reddingFunding = cueContaining(cues, "instrumental in securing the funding");
  const hadleyConductor = cueContaining(cues, "symphony's first conductor");
  const investorSignal = cueContaining(cues, "a signal to those East Coast investors");
  const moneySafe = cueContaining(cues, "Your money is safe here");

  const fairIntro = cueContaining(cues, "They constructed this immense, beautiful");
  const staffMaterial = cueContaining(cues, "temporary material called staff");
  const marbleFacade = cueContaining(cues, "designed to look like solid marble and stone");
  const fairDemolition = cueContaining(cues, "almost all demolished after the exposition ended");
  const palaceException = cueContaining(cues, "one major exception is the rebuilt Palace of Fine Arts");
  const waterfrontFill = cueContaining(cues, "remainder of the fairgrounds, much of which");
  const marinaRedevelopment = cueContaining(cues, "redeveloped into a brand new");

  const officialExpoPurpose = cueContaining(cues, "held to celebrate the completion and");
  const localExpoPurpose = cueContaining(cues, "It was San Francisco's way of forcing the");
  const ruins1906 = cueContaining(cues, "and 80% of the city in ruins");
  const events1907 = cueContaining(cues, "bubonic plague and");
  const expo1915 = cueContaining(cues, "world-class international exposition with");

  if (!abeIntro || !ruefConviction || !ruefServed || !ruefDisbarred || !ruefBankrupt || !biographyEnd ||
      !movement || !marinAndSanMateo || !sanMateo || !alameda || !eastBayCities || !planDefeated || !laterAttempts || !mapEnd) return [];

  const biography: BiographyVisualMoment = {
    id: "sf-graft-biography-abe-ruef",
    templateId: "biography",
    title: "Abe Ruef",
    start: abeIntro.start,
    end: biographyEnd.start,
    data: {
      type: "biography",
      person: "Abe Ruef",
      role: "Political power broker in the San Francisco graft trials",
      transcriptSpelling: "Abe Roof",
      spellingNote: "The VTT captions his surname as “Roof”; the visual uses the historical spelling Ruef.",
      referenceUrl: "https://sfmuseum.org/hist/timeline.html",
      milestones: [
        { at: abeIntro.start, label: "Named in the investigation", detail: "The episode calls Ruef the “puppet master” behind the operation.", evidence: abeIntro.text },
        { at: ruefConviction.start, label: "Found guilty", detail: "The episode says Ruef was sentenced to 14 years in prison.", evidence: ruefConviction.text },
        { at: ruefServed.start, label: "Served four and a half years", detail: "The transcript says he served four and a half years of the sentence.", evidence: ruefServed.text },
        { at: ruefDisbarred.start, label: "Disbarred", detail: "The episode says he lost the ability to practice law.", evidence: ruefDisbarred.text },
        { at: ruefBankrupt.start, label: "Died bankrupt", detail: "The transcript ends this account by saying Ruef died bankrupt.", evidence: ruefBankrupt.text },
      ],
    },
  };

  const mapData: MapTemplateData = {
    type: "regional-map",
    title: "A 1912 proposal to expand the city",
    year: "1912",
    summary: "The episode describes a proposed annexation reaching across the Bay and into nearby counties.",
    image: { src: "/map/sf-bay-area.svg", width: 210, height: 297 },
    viewBox: "10 10 145 150",
    regions: [
      {
        id: "marin",
        name: "Southern Marin",
        detail: "Named in the proposed annexation area.",
        at: marinAndSanMateo.start,
        evidence: marinAndSanMateo.text,
        oval: { cx: 81.8, cy: 82.4, rx: 10.7, ry: 9.7, rot: -22 },
        label: { x: 81.8, y: 82.8, anchor: "middle" },
      },
      {
        id: "san-mateo",
        name: "Northern San Mateo County",
        detail: "Named in the proposed annexation area.",
        at: sanMateo.start,
        evidence: sanMateo.text,
        oval: { cx: 91.7, cy: 115.6, rx: 11.3, ry: 6.1, rot: -12 },
        label: { x: 103.5, y: 116.1, anchor: "end" },
      },
      {
        id: "alameda",
        name: "Alameda County",
        detail: "The proposal reached across the Bay into Alameda County.",
        at: alameda.start,
        evidence: alameda.text,
        oval: { cx: 112, cy: 88.8, rx: 9.1, ry: 14.7, rot: -8 },
        label: { x: 112.6, y: 86.3, anchor: "middle" },
      },
    ],
    labels: [
      { id: "san-francisco", text: "San Francisco", x: 98.2, y: 100.5, anchor: "end", at: 0 },
    ],
    outcomeAt: planDefeated.start,
    outcome: "The episode says the expansion plan was defeated.",
    followUpAt: laterAttempts.start,
    followUpOutcome: "The transcript adds that later attempts in 1917, 1923, and 1928 also failed.",
  };
  const map: RegionalMapVisualMoment = {
    id: "sf-greater-san-francisco-annexation-map",
    templateId: "regional-map",
    title: "The Greater San Francisco Movement",
    start: movement.start,
    end: mapEnd.start,
    data: mapData,
  };

  const additionalMoments: GeneratedVisualMoment[] = [];

  if (recovery1911 && theaterOpening && symphonyConcert && reddingFunding && hadleyConductor && investorSignal && moneySafe) {
    additionalMoments.push(authoredVisual(
      "sf-cultural-revival-1911",
      "A cultural revival, five years after the earthquake",
      recovery1911.start,
      moneySafe.end,
      "timeline",
      "The episode follows the 1911 theater opening and the new Symphony as signs of the city's cultural ambitions.",
      [
        { at: recovery1911.start, label: "1911: five years after the earthquake", detail: "The episode places this cultural push five years after the earthquake's devastation.", evidence: recovery1911.text },
        { at: theaterOpening.start, label: "Court Theater opens", detail: "The transcript says the theater opened in the Tenderloin neighborhood.", evidence: theaterOpening.text },
        { at: symphonyConcert.start, label: "The Symphony gives its first concert", detail: "The episode dates the first concert to December 1911.", evidence: symphonyConcert.text },
        { at: reddingFunding.start, label: "Joseph Redding helps secure funding", detail: "The speakers credit Redding with securing funding for the effort.", evidence: reddingFunding.text },
        { at: hadleyConductor.start, label: "Henry Kimball Hadley is hired", detail: "The episode names Hadley as the Symphony's first conductor.", evidence: hadleyConductor.text },
        { at: investorSignal.start, label: "A signal to investors", detail: "The speakers interpret the Symphony as a signal of recovery and permanence.", evidence: investorSignal.text },
      ],
    ));
  }

  if (fairIntro && staffMaterial && marbleFacade && fairDemolition && palaceException && waterfrontFill && marinaRedevelopment) {
    additionalMoments.push(authoredVisual(
      "sf-fairground-lifecycle",
      "From temporary fairground to Marina District",
      fairIntro.start,
      marinaRedevelopment.end,
      "concept-map",
      "The episode traces the exposition site from temporary buildings to later reuse, with the Palace of Fine Arts as an exception.",
      [
        { at: fairIntro.start, label: "A waterfront fairground is built", detail: "The episode introduces a sprawling fairground along the northern waterfront.", evidence: fairIntro.text },
        { at: staffMaterial.start, label: "Temporary construction material", detail: "The transcript says many grand buildings used a material called staff, made from plaster and burlap.", evidence: staffMaterial.text },
        { at: marbleFacade.start, label: "Made to resemble stone", detail: "The episode says the material was designed to look like solid marble and stone.", evidence: marbleFacade.text },
        { at: fairDemolition.start, label: "Most buildings are demolished", detail: "The transcript says almost all the fair buildings were demolished after the exposition.", evidence: fairDemolition.text },
        { at: palaceException.start, label: "Palace of Fine Arts survives", detail: "The episode identifies the rebuilt Palace of Fine Arts as the major exception.", evidence: palaceException.text },
        { at: waterfrontFill.start, label: "Waterfront land is reused", detail: "The speaker describes much of the remaining fairground as built on sandy fill and debris pushed into the bay.", evidence: waterfrontFill.text },
        { at: marinaRedevelopment.start, label: "Redeveloped as the Marina District", detail: "The episode says the land was later redeveloped into a residential neighborhood.", evidence: marinaRedevelopment.text },
      ],
    ));
  }

  if (officialExpoPurpose && localExpoPurpose) {
    additionalMoments.push(authoredVisual(
      "sf-exposition-two-purposes",
      "Two purposes for the 1915 exposition",
      officialExpoPurpose.start,
      localExpoPurpose.end,
      "comparison",
      "The episode contrasts the fair's official Panama Canal celebration with its local role as a showcase of San Francisco's recovery.",
      [
        { at: officialExpoPurpose.start, label: "Official purpose", detail: "The speakers say the World's Fair officially celebrated completion and opening of the Panama Canal.", evidence: officialExpoPurpose.text },
        { at: localExpoPurpose.start, label: "Local purpose described in the episode", detail: "The speakers also frame the exposition as a way to show the global community a rebuilt, thriving city.", evidence: localExpoPurpose.text },
      ],
    ));
  }

  if (ruins1906 && events1907 && expo1915) {
    additionalMoments.push(authoredVisual(
      "sf-recovery-arc-1906-1915",
      "A recovery arc from 1906 to 1915",
      ruins1906.start,
      expo1915.end,
      "timeline",
      "A short timeline of milestones the episode uses to describe the city's recovery; the sequence does not establish that one event caused another.",
      [
        { at: ruins1906.start, label: "1906: widespread ruins", detail: "The speaker says 80% of the city was in ruins.", evidence: ruins1906.text },
        { at: events1907.start, label: "1907: plague and political upheaval", detail: "The episode describes the bubonic plague and the dismantling of the mayor's office.", evidence: events1907.text },
        { at: expo1915.start, label: "1915: international exposition", detail: "The speakers describe the exposition, its pavilions, visitors, and technology as a recovery showcase.", evidence: expo1915.text },
      ],
    ));
  }

  return [biography, ...additionalMoments, map].sort((left, right) => left.start - right.start);
}

export function getVisualPlaybackStart(moment: VisualMoment): number {
  if (moment.templateId !== "generated-visual" || !moment.data.points.length) return moment.start;
  return Math.max(moment.start, Math.min(...moment.data.points.map((point) => point.at)));
}

export function getActiveVisualMoment(moments: VisualMoment[], time: number): VisualMoment | null {
  return moments.find((moment) => time >= getVisualPlaybackStart(moment) && time < moment.end) ?? null;
}

/** Bridge small timing gaps without carrying unrelated visuals across the episode. */
export function getVisualOutsideRange(orderedMoments: VisualMoment[], time: number): VisualMoment | null {
  let previous: VisualMoment | null = null;
  for (const moment of orderedMoments) {
    const start = getVisualPlaybackStart(moment);
    if (start > time) {
      if (previous && time - previous.end <= 2) return previous;
      return start - time <= 2 ? moment : null;
    }
    if (!previous || moment.end > previous.end) previous = moment;
  }
  return previous && time - previous.end <= 2 ? previous : null;
}
