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
  milestones: BiographyMilestone[];
};

export type MapRegion = {
  id: string;
  name: string;
  detail: string;
  at: number;
  evidence: string;
  polygon: { x: number; y: number }[];
  labelPosition: { x: number; y: number };
};

export type MapCity = { name: string; at: number; x: number; y: number };

export type MapTemplateData = {
  type: "regional-map";
  title: string;
  year: string;
  summary: string;
  regions: MapRegion[];
  cities: MapCity[];
  outcomeAt: number;
  outcome: string;
  followUpAt: number;
  followUpOutcome: string;
};

export type GeneratedVisualPoint = {
  id: string;
  label: string;
  detail: string;
  at: number;
  evidence: string;
};

export type VisualInteractionTarget = GeneratedVisualPoint;

export type GeneratedVisualMoment = VisualMomentBase & {
  templateId: "generated-visual";
  data: {
    type: "timeline" | "concept-map" | "comparison";
    summary: string;
    points: GeneratedVisualPoint[];
    provenance: "episode-grounded" | "AI-generated";
    parentId?: string;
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

function cueContaining(cues: Cue[], phrase: string): Cue | undefined {
  const normalize = (text: string) => text.replace(/\s+/g, " ").trim().toLocaleLowerCase();
  const normalized = normalize(phrase);
  return cues.find((cue) => normalize(cue.text).includes(normalized));
}

/**
 * Return the two authored HTML-template moments for the San Francisco episode.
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
    regions: [
      { id: "san-francisco", name: "San Francisco", detail: "The city at the center of the proposed expansion.", at: movement.start, evidence: movement.text, polygon: [{x:286,y:190},{x:330,y:176},{x:350,y:235},{x:330,y:300},{x:292,y:286},{x:278,y:238}], labelPosition: {x:303,y:245} },
      { id: "marin", name: "Southern Marin County", detail: "Named in the proposed annexation area.", at: marinAndSanMateo.start, evidence: marinAndSanMateo.text, polygon: [{x:245,y:40},{x:333,y:44},{x:352,y:101},{x:322,y:159},{x:278,y:174},{x:242,y:137}], labelPosition: {x:292,y:111} },
      { id: "san-mateo", name: "Northern San Mateo County", detail: "Named in the proposed annexation area.", at: sanMateo.start, evidence: sanMateo.text, polygon: [{x:284,y:312},{x:329,y:306},{x:345,y:361},{x:332,y:414},{x:294,y:403},{x:275,y:351}], labelPosition: {x:303,y:367} },
      { id: "alameda", name: "Alameda County", detail: "The proposal reached across the Bay into Alameda County.", at: alameda.start, evidence: alameda.text, polygon: [{x:420,y:126},{x:527,y:112},{x:565,y:157},{x:555,y:231},{x:511,y:258},{x:451,y:238},{x:429,y:197}], labelPosition: {x:474,y:150} },
    ],
    cities: [
      { name: "Oakland", at: eastBayCities.start, x: 500, y: 174 },
      { name: "Piedmont", at: eastBayCities.start, x: 523, y: 205 },
      { name: "Berkeley", at: eastBayCities.start, x: 493, y: 135 },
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

  return [biography, map];
}

export function getActiveVisualMoment(moments: VisualMoment[], time: number): VisualMoment | null {
  return moments.find((moment) => time >= moment.start && time < moment.end) ?? null;
}
