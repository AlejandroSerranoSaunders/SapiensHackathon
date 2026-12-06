"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, CSSProperties } from "react";
import {
  fileBaseName,
  formatTime,
  parseEpisodeMetadata,
  parseVttText,
} from "@/lib/episode-files";
import type { Cue, EpisodeMetadata } from "@/lib/episode-files";
import type { GeneratedVisualMoment, VisualInteractionTarget, VisualMoment } from "@/lib/visual-template-moments";
import { buildSanFranciscoTemplateMoments, getActiveVisualMoment, getVisualOutsideRange, getVisualPlaybackStart } from "@/lib/visual-template-moments";
import { VisualTemplateRenderer } from "@/components/visual-templates/visual-template-renderer";
import { ResearchChat } from "@/components/research-chat";

type LoadedFile = { file: File; url: string };
const AI_SETUP_MESSAGE = "AI is not configured. Add OPENAI_API_KEY to .env.local, then restart the dev server.";
const uploadDebug = (event: string, details: Record<string, unknown> = {}) => {
  console.info("[stillpoint:upload]", event, { at: new Date().toISOString(), ...details });
};

export default function Home() {
  const [audio, setAudio] = useState<LoadedFile | null>(null);
  const [transcriptFile, setTranscriptFile] = useState<File | null>(null);
  const [metadataFile, setMetadataFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<EpisodeMetadata | null>(null);
  const [cues, setCues] = useState<Cue[]>([]);
  const [transcriptGenerated, setTranscriptGenerated] = useState(false);
  const [error, setError] = useState("");
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [view, setView] = useState<"setup" | "player">("setup");
  const [tab, setTab] = useState<"transcript" | "explore">("transcript");
  const [aiMoments, setAiMoments] = useState<GeneratedVisualMoment[]>([]);
  const [visualStatus, setVisualStatus] = useState("");
  const [visualLoading, setVisualLoading] = useState(false);
  const [showVisualToast, setShowVisualToast] = useState(false);
  const [aiConfiguration, setAiConfiguration] = useState<"checking" | "ready" | "missing" | "unavailable">("checking");
  const [transcriptionLoading, setTranscriptionLoading] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<VisualInteractionTarget | null>(null);
  const [selectedMoment, setSelectedMoment] = useState<VisualMoment | null>(null);
  const [explorationPath, setExplorationPath] = useState<GeneratedVisualMoment[]>([]);
  const [explorationPrompt, setExplorationPrompt] = useState("");
  const [explorationLoading, setExplorationLoading] = useState(false);
  const [explorationError, setExplorationError] = useState("");
  const [episodeReturnTime, setEpisodeReturnTime] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const requestVersion = useRef(0);
  const visualPreparationRequested = useRef(false);
  const prepareVisualsRef = useRef<(transcriptCues?: Cue[]) => Promise<void>>(async () => {});
  const currentCueIndex = useMemo(
    () => cues.findIndex((cue) => time >= cue.start && time < cue.end),
    [cues, time],
  );
  const authoredVisualMoments = useMemo(() => buildSanFranciscoTemplateMoments(cues), [cues]);
  const visualMoments = useMemo(
    () => [...authoredVisualMoments, ...aiMoments].sort((a, b) => getVisualPlaybackStart(a) - getVisualPlaybackStart(b)),
    [authoredVisualMoments, aiMoments],
  );
  const episodeVisual = useMemo(
    () => aiMoments.find((moment) => moment.data.type === "archival-photo" && moment.data.image &&
      time >= getVisualPlaybackStart(moment) && time < moment.end)
      ?? authoredVisualMoments.find((moment) => moment.templateId !== "generated-visual" && time >= moment.start && time < moment.end)
      ?? getActiveVisualMoment(aiMoments, time)
      ?? getActiveVisualMoment(visualMoments, time),
    [authoredVisualMoments, aiMoments, visualMoments, time],
  );
  const explorationVisual = explorationPath.at(-1);
  const contextualVisual = explorationVisual ?? episodeVisual;
  const fallbackVisual = contextualVisual ? null
    : getVisualOutsideRange(visualMoments, time) ?? (time === 0 ? aiMoments[0] ?? null : null);
  const activeVisual = visualLoading ? null : contextualVisual ?? fallbackVisual;
  const previewStart = fallbackVisual ? getVisualPlaybackStart(fallbackVisual) : null;
  const visualTimingLabel = previewStart === null
    ? ""
    : time < previewStart ? `Preview from ${formatTime(previewStart)} · ` : "Previous visual · ";
  const title = metadata?.title || (audio ? fileBaseName(audio.file.name) : "Your episode");
  const visualsReady = aiMoments.length > 0 && !visualLoading;

  useEffect(() => {
    if (view !== "player" || !showVisualToast || !visualsReady) return;
    const timeout = window.setTimeout(() => setShowVisualToast(false), 6000);
    return () => window.clearTimeout(timeout);
  }, [view, showVisualToast, visualsReady]);

  useEffect(() => {
    if (view === "player" && currentCueIndex >= 0) {
      document.getElementById(`cue-${currentCueIndex}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [currentCueIndex, view]);

  useEffect(() => {
    if (view === "player" && audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed, view]);

  useEffect(() => {
    let cancelled = false;
    uploadDebug("Checking AI configuration");
    void fetch("/api/visuals/prepare", { cache: "no-store" })
      .then(async (response) => {
        uploadDebug("AI configuration response", { status: response.status, ok: response.ok });
        if (!response.ok) throw new Error("AI configuration could not be checked.");
        return response.json() as Promise<{ configured?: boolean }>;
      })
      .then((result) => {
        uploadDebug("AI configuration resolved", { configured: Boolean(result.configured) });
        if (!cancelled) setAiConfiguration(result.configured ? "ready" : "missing");
      })
      .catch((cause: unknown) => {
        uploadDebug("AI configuration check failed", { error: cause instanceof Error ? cause.message : String(cause) });
        if (!cancelled) setAiConfiguration("unavailable");
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => () => {
    if (audio?.url) URL.revokeObjectURL(audio.url);
  }, [audio]);

  const setAudioFile = (file?: File) => {
    if (!file) return;
    uploadDebug("MP3 selected", { name: file.name, sizeBytes: file.size, mimeType: file.type || "unknown" });
    if (!file.name.toLowerCase().endsWith(".mp3") && file.type !== "audio/mpeg") {
      uploadDebug("MP3 rejected", { reason: "File extension and MIME type are not MP3" });
      setError("Choose an MP3 audio file to continue.");
      return;
    }
    setError("");
    requestVersion.current += 1;
    audioRef.current?.pause();
    setTime(0);
    setDuration(0);
    if (audio) {
      URL.revokeObjectURL(audio.url);
      setTranscriptFile(null);
      setCues([]);
      setMetadataFile(null);
      setMetadata(null);
    }
    setAiMoments([]);
    setVisualStatus("");
    setVisualLoading(false);
    setTranscriptGenerated(false);
    setTranscriptionLoading(false);
    setExplorationPath([]);
    setSelectedTarget(null);
    setSelectedMoment(null);
    setExplorationLoading(false);
    setAudio({ file, url: URL.createObjectURL(file) });
    uploadDebug("MP3 accepted", { name: file.name, sizeBytes: file.size });
  };

  const clearAudio = () => {
    requestVersion.current += 1;
    audioRef.current?.pause();
    setAudio((previous) => {
      if (previous) URL.revokeObjectURL(previous.url);
      return null;
    });
    setTranscriptFile(null);
    setMetadataFile(null);
    setMetadata(null);
    setCues([]);
    setTranscriptGenerated(false);
    setTime(0);
    setDuration(0);
    setPlaying(false);
    setAiMoments([]);
    setVisualStatus("");
    setVisualLoading(false);
    setTranscriptionLoading(false);
    setExplorationPath([]);
    setSelectedTarget(null);
    setSelectedMoment(null);
    setExplorationLoading(false);
    setView("setup");
  };

  const editEpisode = () => {
    audioRef.current?.pause();
    setView("setup");
  };

  const onTranscript = async (file?: File) => {
    if (!file) return;
    uploadDebug("VTT parsing started", { name: file.name, sizeBytes: file.size, mimeType: file.type || "unknown" });
    setError("");
    try {
      const parsed = parseVttText(await file.text());
      uploadDebug("VTT parsed", { name: file.name, cueCount: parsed.length, firstCueStart: parsed[0]?.start, lastCueEnd: parsed.at(-1)?.end });
      requestVersion.current += 1;
      setCues(parsed);
      setTranscriptFile(file);
      setTranscriptGenerated(false);
      setVisualLoading(false);
      setAiMoments([]);
      setVisualStatus("");
      setExplorationPath([]);
      setSelectedTarget(null);
      setSelectedMoment(null);
      setExplorationLoading(false);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "This WebVTT transcript could not be read.";
      uploadDebug("VTT parsing failed", { name: file.name, error: message });
      setError(message);
    }
  };

  const onMetadata = async (file?: File) => {
    if (!file) return;
    setError("");
    try {
      const parsed = parseEpisodeMetadata(await file.text());
      setMetadata(parsed);
      setMetadataFile(file);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "This episode metadata file could not be read.");
    }
  };

  const prepareVisuals = async (transcriptCues: Cue[] = cues) => {
    uploadDebug("Visual preparation requested", { cueCount: transcriptCues.length, aiConfiguration });
    if (!transcriptCues.length) {
      uploadDebug("Visual preparation skipped", { reason: "No transcript cues" });
      return;
    }
    if (aiConfiguration !== "ready") {
      uploadDebug("Visual preparation skipped", { reason: "AI is not ready", aiConfiguration });
      setVisualStatus(aiConfiguration === "missing" ? AI_SETUP_MESSAGE : "AI setup is still being checked. Refresh the page and try again.");
      return;
    }
    const version = ++requestVersion.current;
    const startedAt = Date.now();
    setVisualLoading(true);
    setVisualStatus("Preparing a sequence of visuals from the transcript…");
    try {
      const response = await fetch("/api/visuals/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, cues: transcriptCues }),
      });
      const result = await response.json() as { moments?: GeneratedVisualMoment[]; photoCount?: number; photoTarget?: number; error?: string; requestId?: string };
      uploadDebug("Visual preparation response", { status: response.status, ok: response.ok, requestId: result.requestId, durationMs: Date.now() - startedAt, momentCount: result.moments?.length, photoCount: result.photoCount, photoTarget: result.photoTarget, error: result.error });
      if (!response.ok) {
        const message = result.error || "Visual preparation failed. Try again.";
        const reference = result.requestId && !message.includes(result.requestId) ? ` Reference ID: ${result.requestId}.` : "";
        throw new Error(`${message}${reference}`);
      }
      if (version !== requestVersion.current) return;
      if (!result.moments?.length) throw new Error("No visuals were generated. Try preparing visuals again.");
      setAiMoments(result.moments);
      const photoStatus = typeof result.photoCount === "number" && typeof result.photoTarget === "number"
        ? result.photoCount < result.photoTarget
          ? ` Found ${result.photoCount} of ${result.photoTarget} planned archival photos.`
          : ` Includes ${result.photoCount} archival ${result.photoCount === 1 ? "photo" : "photos"}.`
        : "";
      setVisualStatus(`${result.moments.length} ${result.moments.length === 1 ? "visual" : "visuals"} will appear at the matching points in the episode.${photoStatus}`);
      setShowVisualToast(true);
    } catch (cause) {
      if (version !== requestVersion.current) return;
      const message = cause instanceof Error ? cause.message : "Visual preparation failed. Try again.";
      uploadDebug("Visual preparation failed in browser", { durationMs: Date.now() - startedAt, error: message });
      setVisualStatus(message);
    } finally {
      if (version === requestVersion.current) setVisualLoading(false);
    }
  };

  prepareVisualsRef.current = prepareVisuals;

  useEffect(() => {
    if (aiConfiguration === "checking" || !visualPreparationRequested.current) return;
    visualPreparationRequested.current = false;
    uploadDebug("Deferred visual preparation resumed", { aiConfiguration });
    if (aiConfiguration === "ready") void prepareVisualsRef.current();
    else setVisualStatus(aiConfiguration === "missing" ? AI_SETUP_MESSAGE : "AI setup could not be checked. Refresh the page and try again.");
  }, [aiConfiguration]);

  const transcribeForVisuals = async () => {
    if (!audio || transcriptionLoading) return;
    uploadDebug("Audio transcription requested", { name: audio.file.name, sizeBytes: audio.file.size, mimeType: audio.file.type || "unknown", aiConfiguration });
    if (aiConfiguration !== "ready") {
      uploadDebug("Audio transcription skipped", { reason: "AI is not ready", aiConfiguration });
      setVisualStatus(aiConfiguration === "missing" ? AI_SETUP_MESSAGE : "AI setup is still being checked. Refresh the page and try again.");
      return;
    }
    const version = requestVersion.current;
    const startedAt = Date.now();
    setTranscriptionLoading(true);
    setVisualStatus("Transcribing the MP3 into timestamped passages…");
    try {
      const form = new FormData();
      form.append("audio", audio.file, audio.file.name);
      const response = await fetch("/api/visuals/transcribe", { method: "POST", body: form });
      const result = await response.json() as { cues?: Cue[]; error?: string };
      uploadDebug("Audio transcription response", { status: response.status, ok: response.ok, durationMs: Date.now() - startedAt, cueCount: result.cues?.length, error: result.error });
      if (version !== requestVersion.current) return;
      if (!response.ok || !result.cues?.length) throw new Error(result.error || "Transcription failed. Try again.");
      setCues(result.cues);
      setTranscriptGenerated(true);
      setVisualStatus("Timestamped transcript ready. Preparing its visual sequence…");
      setTranscriptionLoading(false);
      await prepareVisuals(result.cues);
    } catch (cause) {
      if (version !== requestVersion.current) return;
      const message = cause instanceof Error ? cause.message : "Transcription failed. Try again.";
      uploadDebug("Audio transcription failed in browser", { durationMs: Date.now() - startedAt, error: message });
      setVisualStatus(message);
    } finally {
      if (version === requestVersion.current) setTranscriptionLoading(false);
    }
  };

  const selectVisualTarget = (target: VisualInteractionTarget) => {
    audioRef.current?.pause();
    setEpisodeReturnTime(audioRef.current?.currentTime ?? time);
    setSelectedTarget(target);
    setSelectedMoment(activeVisual);
    setExplorationPrompt(`Explore ${target.label} in more detail.`);
    setExplorationError("");
  };

  const askAboutCurrentMoment = () => {
    if (!cues.length) return;
    audioRef.current?.pause();
    setEpisodeReturnTime(audioRef.current?.currentTime ?? time);

    const nearestCue = currentCueIndex >= 0
      ? cues[currentCueIndex]
      : cues.reduce((nearest, cue) => Math.abs(cue.start - time) < Math.abs(nearest.start - time) ? cue : nearest, cues[0]);
    const nearbyCues = cues.filter((cue) => cue.end >= nearestCue.start - 90 && cue.start <= nearestCue.end + 90);
    const momentStart = nearbyCues[0]?.start ?? nearestCue.start;
    const momentEnd = nearbyCues.at(-1)?.end ?? nearestCue.end;
    const sourceMoment: VisualMoment = contextualVisual ?? {
      id: `live-passage-${Math.round(time)}`,
      templateId: "generated-visual",
      title: "Current episode passage",
      start: momentStart,
      end: momentEnd,
      data: {
        type: "concept-map",
        summary: nearestCue.text,
        points: [],
        provenance: "episode-grounded",
      },
    };
    const targetAt = Math.max(sourceMoment.start, Math.min(sourceMoment.end, time));
    const target: VisualInteractionTarget = {
      id: `current-moment-${Math.round(targetAt)}`,
      label: contextualVisual?.title ?? "Current passage",
      detail: contextualVisual?.templateId === "generated-visual"
        ? contextualVisual.data.summary
        : contextualVisual?.templateId === "regional-map"
          ? contextualVisual.data.summary
          : contextualVisual?.templateId === "biography"
            ? contextualVisual.data.role
            : nearestCue.text,
      at: targetAt,
      evidence: nearestCue.text,
    };
    setSelectedTarget(target);
    setSelectedMoment(sourceMoment);
    setExplorationPrompt(`Explore ${target.label} in more detail.`);
    setExplorationError("");
  };

  const closeVisualAssistant = () => {
    setSelectedTarget(null);
    setSelectedMoment(null);
    setExplorationError("");
  };

  const createExploration = async () => {
    if (!selectedMoment || !selectedTarget || !cues.length) return;
    if (aiConfiguration !== "ready") {
      setExplorationError(aiConfiguration === "missing" ? AI_SETUP_MESSAGE : "AI setup is still being checked. Refresh the page and try again.");
      return;
    }
    const prompt = explorationPrompt.trim();
    if (!prompt) {
      setExplorationError("Describe what you want the next visual to show.");
      return;
    }
    const version = requestVersion.current;
    setExplorationLoading(true);
    setExplorationError("");
    try {
      const response = await fetch("/api/visuals/explore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, cues, currentMoment: selectedMoment, target: selectedTarget, prompt }),
      });
      const result = await response.json() as { moment?: GeneratedVisualMoment; error?: string; requestId?: string };
      if (!response.ok || !result.moment) {
        const message = result.error || "Exploration generation failed. Try again.";
        const reference = result.requestId && !message.includes(result.requestId) ? ` Reference ID: ${result.requestId}.` : "";
        throw new Error(`${message}${reference}`);
      }
      if (version !== requestVersion.current) return;
      setExplorationPath((path) => [...path, result.moment as GeneratedVisualMoment]);
      setSelectedTarget(null);
      setSelectedMoment(null);
      setExplorationPrompt("");
    } catch (cause) {
      if (version !== requestVersion.current) return;
      setExplorationError(cause instanceof Error ? cause.message : "Exploration generation failed. Try again.");
    } finally {
      if (version === requestVersion.current) setExplorationLoading(false);
    }
  };

  const returnToEpisode = () => {
    const resumeAt = episodeReturnTime ?? time;
    setExplorationPath([]);
    setSelectedTarget(null);
    setSelectedMoment(null);
    setExplorationError("");
    seek(resumeAt);
    setEpisodeReturnTime(null);
    void audioRef.current?.play().catch(() => setError("The browser could not resume this MP3."));
  };

  const openEpisode = () => {
    uploadDebug("Open listening room clicked", { hasAudio: Boolean(audio), audioName: audio?.file.name, cueCount: cues.length, transcriptName: transcriptFile?.name, aiConfiguration, visualLoading, preparedMomentCount: aiMoments.length });
    if (!audio) {
      uploadDebug("Open listening room blocked", { reason: "No audio file" });
      setError("Add an MP3 file before opening your episode.");
      return;
    }
    setError("");
    setView("player");
    setTab("transcript");
    if (cues.length && !aiMoments.length && !visualLoading) {
      if (aiConfiguration === "ready") {
        uploadDebug("Opening episode will prepare visuals", { cueCount: cues.length });
        void prepareVisuals();
      } else if (aiConfiguration === "checking") {
        uploadDebug("Deferring visual preparation until AI check finishes", { cueCount: cues.length });
        visualPreparationRequested.current = true;
        setVisualStatus("Checking AI setup before preparing visuals…");
      } else {
        uploadDebug("Opening episode cannot prepare visuals", { reason: "AI configuration unavailable", aiConfiguration });
        setVisualStatus(aiConfiguration === "missing" ? AI_SETUP_MESSAGE : "AI setup could not be checked. Refresh the page and try again.");
      }
    } else {
      uploadDebug("Opening episode without visual preparation", { reason: cues.length ? "Visuals already prepared or in progress" : "No VTT cues loaded", cueCount: cues.length, preparedMomentCount: aiMoments.length, visualLoading });
    }
  };

  const seek = (next: number) => {
    const player = audioRef.current;
    if (!player) return;
    player.currentTime = Math.max(0, Math.min(duration || Number.MAX_SAFE_INTEGER, next));
    setTime(player.currentTime);
  };

  const togglePlayback = () => {
    const player = audioRef.current;
    if (!player) return;
    if (player.paused) void player.play().catch(() => setError("The browser could not play this MP3."));
    else player.pause();
  };

  const onAudioChange = (event: ChangeEvent<HTMLAudioElement>) => {
    setTime(event.currentTarget.currentTime || 0);
    if (Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration);
  };

  const chapters = metadata?.chapters ?? [];

  return (
    <main className="site-shell">
      <header className="topbar">
        <a className="brand" href="#home" onClick={(event) => { event.preventDefault(); editEpisode(); }} aria-label="Visipod home">
          <span className="brand-mark" aria-hidden="true">◖</span><span>Visipod</span>
        </a>
        <div className="topbar-meta"><span className="eyebrow">A listening room</span><span className="topbar-divider" /> <span>Private by design</span></div>
        {view === "player" && <button className="text-button" type="button" onClick={editEpisode}>← Edit episode</button>}
      </header>

      {view === "setup" ? (
        <section className="setup-view" aria-labelledby="setup-title">
          <div className="setup-heading">
            <span className="eyebrow">Make room to listen</span>
            <h1 id="setup-title">Bring an episode.<br /><em>Stay with the ideas.</em></h1>
            <p>Your audio stays in this browser. Add an optional transcript or episode notes to make listening easier to follow.</p>
          </div>
          <div className="setup-layout">
            <section className="setup-main">
              <label className="upload-drop" htmlFor="audio-upload">
                <span className="upload-icon" aria-hidden="true">↑</span>
                <span className="upload-title">{audio ? "Replace your audio" : "Choose an MP3 episode"}</span>
                <span className="upload-hint">Select a file from your device · MP3</span>
                <input id="audio-upload" type="file" accept="audio/mpeg,.mp3" onChange={(event) => setAudioFile(event.target.files?.[0])} />
              </label>
              {audio && <div className="asset-card"><span className="asset-file-icon">♫</span><span className="asset-copy"><strong className="file-name">{audio.file.name}</strong><small className="file-meta">{(audio.file.size / 1024 / 1024).toFixed(1)} MB · Ready to listen</small></span><button className="text-button" type="button" onClick={clearAudio}>Remove</button></div>}
              <div className="optional-assets">
                <div className="section-label"><span>Optional companions</span><span>Help your episode feel more connected</span></div>
                <label className="asset-card asset-picker" htmlFor="vtt-upload"><span className="asset-file-icon">T</span><span className="asset-copy"><strong>Timestamped transcript</strong><small className="file-meta">WebVTT file (.vtt)</small></span><span className="asset-action">{transcriptFile ? "Replace" : "Add file"}</span><input id="vtt-upload" type="file" accept=".vtt,text/vtt" onChange={(event) => void onTranscript(event.target.files?.[0])} /></label>
                {transcriptFile && <p className="attached-file">Added: {transcriptFile.name} · {cues.length} timed passages <button type="button" onClick={() => { requestVersion.current += 1; setTranscriptFile(null); setCues([]); setTranscriptGenerated(false); setAiMoments([]); setVisualStatus(""); setVisualLoading(false); setTranscriptionLoading(false); setExplorationPath([]); setSelectedTarget(null); setSelectedMoment(null); setExplorationLoading(false); }}>Remove</button></p>}
                <label className="asset-card asset-picker" htmlFor="metadata-upload"><span className="asset-file-icon">⌘</span><span className="asset-copy"><strong>Episode details</strong><small className="file-meta">JSON: title, creator, language, chapters</small></span><span className="asset-action">{metadataFile ? "Replace" : "Add file"}</span><input id="metadata-upload" type="file" accept=".json,application/json" onChange={(event) => void onMetadata(event.target.files?.[0])} /></label>
                {metadataFile && <p className="attached-file">Added: {metadataFile.name} <button type="button" onClick={() => { setMetadataFile(null); setMetadata(null); }}>Remove</button></p>}
              </div>
              {error && <p className="error-message" role="alert">{error}</p>}
              <button className="primary-button setup-submit" type="button" onClick={openEpisode} disabled={!audio}>Open listening room <span aria-hidden="true">↗</span></button>
              <p className="privacy-note"><span aria-hidden="true">◉</span> Playback is local. AI sends the transcript; MP3 transcription requires your separate action.</p>
            </section>
            <aside className="setup-side">
              <div className="setup-note-number">01 <span>·</span> Listen first</div>
              <h2>A quieter way to follow along.</h2>
              <p>Keep the episode at the center. Move through it at your pace, with your own transcript close at hand.</p>
              <div className="note-rule" />
              <div className="setup-note-number">02 <span>·</span> Your materials</div>
              <p className="small-note">No account or stored episode. Playback is local; AI processing is optional.</p>
              <div className="decorative-orbit" aria-hidden="true"><span /><span /><span /></div>
            </aside>
          </div>
        </section>
      ) : (
        <section className="player-view" aria-label="Episode listening room">
          <div className="player-header"><button className="back-link" type="button" onClick={editEpisode}>← <span>Edit episode</span></button><div className="episode-heading"><span className="eyebrow">Now listening</span><h1>{title}</h1>{metadata?.creator && <p>{metadata.creator}</p>}{metadata?.language && <span className="language-tag">{metadata.language}</span>}</div><div className="player-header-spacer" /></div>
          {cues.length > 0 && visualStatus && (
            <div className="visual-status-note" data-state={visualLoading ? "processing" : visualsReady ? "ready" : undefined}>
              <div className="visual-status-copy" role="status">
                {visualLoading && <strong>Generating visuals</strong>}
                {visualsReady && <strong>Visuals ready</strong>}
                <span>{visualLoading ? "You can keep listening while we prepare the episode visuals." : visualStatus}</span>
              </div>
              {!aiMoments.length && !visualLoading && aiConfiguration === "ready" && (
                <button className="secondary-button" type="button" onClick={() => void prepareVisuals()}>Retry visual preparation</button>
              )}
              {visualLoading && <span className="visual-status-track" aria-hidden="true" />}
            </div>
          )}
          {showVisualToast && visualsReady && (
            <div className="visual-ready-toast">
              <span className="visual-ready-icon" aria-hidden="true">✓</span>
              <div><strong>Visuals ready</strong><span>{aiMoments.length} {aiMoments.length === 1 ? "visual added" : "visuals added"} to this episode</span></div>
              <button type="button" onClick={() => setShowVisualToast(false)} aria-label="Dismiss visuals ready notification">×</button>
            </div>
          )}
          <div className="player-layout">
            <section className="canvas-panel" aria-label="Visual listening canvas">
              <div className="canvas-topline"><span className="canvas-kicker"><span className="live-dot" /> {activeVisual ? activeVisual.templateId === "biography" ? "BIOGRAPHY" : activeVisual.templateId === "regional-map" ? "REGIONAL MAP" : `${activeVisual.data.type.toLocaleUpperCase()} · ${activeVisual.data.parentId ? "EXPLORATION" : activeVisual.data.provenance === "episode-grounded" ? "TRANSCRIPT-GROUNDED" : "AI VISUAL"}` : "Listening canvas"}</span><div className="canvas-actions"><button className="canvas-ai-trigger" type="button" disabled={!cues.length || explorationLoading || aiConfiguration !== "ready"} title={aiConfiguration === "missing" ? AI_SETUP_MESSAGE : cues.length ? "Ask AI about this visual moment" : "Add a timed transcript or transcribe the episode to ask AI"} onClick={askAboutCurrentMoment}>✳ <span>Ask AI</span></button><span className="canvas-index">AUDIO · {formatTime(time)}{explorationPath.length > 0 && <button className="return-episode-button" type="button" onClick={returnToEpisode}>← Return to episode</button>}</span></div></div>
              {activeVisual ? (
                <div className="canvas-visual-scroll" key={activeVisual.id}>
                  <VisualTemplateRenderer moment={activeVisual} currentTime={Math.max(time, previewStart ?? time)} onSelectTarget={selectVisualTarget} onSeek={seek} />
                </div>
              ) : (
                <div className="canvas-placeholder">
                  <div className="placeholder-symbol" aria-hidden="true"><span /><span /><span /></div>
                  <span className="eyebrow">{visualLoading ? "Preparing visuals" : "A little space to think"}</span>
                  <h2>{visualLoading ? <>Finding the<br /><em>visual moments.</em></> : <>Listen for what<br /><em>comes into focus.</em></>}</h2>
                  <p>{visualLoading ? "You can listen while visuals are being prepared." : cues.length ? "No visual is scheduled for this passage." : visualStatus || "Add a timestamped transcript to prepare synchronized visual moments."}</p>
                  {!cues.length && audio && <div className="canvas-transcription-action">
                    <p>{aiConfiguration === "missing" ? AI_SETUP_MESSAGE : aiConfiguration === "checking" ? "Checking AI setup…" : aiConfiguration === "unavailable" ? "Could not check AI setup. Refresh the page and try again." : "To create synchronized visuals, this action sends the MP3 to OpenAI for timestamped transcription."}</p>
                    <button className="secondary-button" type="button" disabled={transcriptionLoading || aiConfiguration !== "ready"} onClick={() => void transcribeForVisuals()}>{transcriptionLoading ? "Transcribing episode…" : "Transcribe MP3 & prepare visuals"}</button>
                  </div>}
                  <span className="canvas-hairline" />
                </div>
              )}
              {selectedTarget && selectedMoment && <aside className="canvas-ai-card" aria-label="Ask AI about selected visual element">
                <header className="canvas-ai-card-header"><div><span className="eyebrow">Ask AI · visual context</span><h3>{selectedTarget.label}</h3></div><button className="canvas-ai-close" type="button" aria-label="Close AI prompt" onClick={closeVisualAssistant}>×</button></header>
                <p className="canvas-ai-detail">{selectedTarget.detail}</p>
                {selectedTarget.evidence && <blockquote className="target-evidence">“{selectedTarget.evidence}”<cite>Episode transcript</cite></blockquote>}
                <label className="explore-prompt-label" htmlFor="canvas-ai-prompt">What would you like to explore?</label>
                <textarea id="canvas-ai-prompt" className="explore-prompt-input" value={explorationPrompt} onChange={(event) => setExplorationPrompt(event.target.value)} maxLength={1200} />
                {explorationError && <p className="error-message" role="alert">{explorationError}</p>}
                <button className="primary-button canvas-ai-submit" type="button" disabled={explorationLoading || !explorationPrompt.trim()} onClick={() => void createExploration()}>{explorationLoading ? "Creating visual branch…" : "Ask AI & add visual"}</button>
              </aside>}
              <div className="canvas-caption"><span>{activeVisual ? `${visualTimingLabel}${activeVisual.title}` : "THE EPISODE, IN ITS OWN TIME"}</span><span>{audio ? fileBaseName(audio.file.name) : ""}</span></div>
            </section>
            <aside className="side-panel">
              <div className="panel-tabs" role="tablist" aria-label="Episode tools"><button type="button" role="tab" aria-selected={tab === "transcript"} className={tab === "transcript" ? "active" : ""} onClick={() => setTab("transcript")}>Transcript <span>{cues.length || "—"}</span></button><button type="button" role="tab" aria-selected={tab === "explore"} className={tab === "explore" ? "active" : ""} onClick={() => setTab("explore")}>Visual path <span>↗</span></button></div>
              {tab === "transcript" ? <div className="transcript-list" role="tabpanel" aria-label="Transcript passages">{cues.length ? cues.map((cue, index) => <button id={`cue-${index}`} key={`${cue.start}-${index}`} type="button" aria-current={index === currentCueIndex ? "true" : undefined} className={`cue-row ${index === currentCueIndex ? "current" : ""}`} onClick={() => seek(cue.start)}><span className="cue-time">{formatTime(cue.start)}</span><span className="cue-text">{cue.text}</span></button>) : <div className="empty-state"><span className="empty-state-mark">T</span><h3>No transcript yet</h3><p>Add a WebVTT file when you want timed passages alongside your episode.</p><button className="secondary-button" type="button" onClick={editEpisode}>Add a transcript</button></div>}</div> : <div className="visual-path-panel" role="tabpanel" aria-label="Visual exploration path">
                <div className="explore-glyph" aria-hidden="true">↗</div><span className="eyebrow">Visual path</span>
                {explorationPath.length ? <><h3>{activeVisual?.title}</h3><p>{activeVisual?.templateId === "generated-visual" ? activeVisual.data.summary : "Connected to the selected episode moment."}</p><ol className="visual-path-list">{explorationPath.map((moment, index) => <li key={moment.id}><span>{String(index + 1).padStart(2, "0")}</span>{moment.title}</li>)}</ol><button className="secondary-button" type="button" onClick={returnToEpisode}>Return to episode and resume</button></> : <><h3>No detour yet</h3><p>Click an element in the visual, or use <strong>Ask AI</strong> above the canvas. Your question and the current episode passage will guide the next visual.</p></>}
              </div>}
            </aside>
          </div>
          <div className="player-dock"><div className="dock-episode"><span className="dock-art" aria-hidden="true">◖</span><span><strong>{title}</strong><small>{audio ? fileBaseName(audio.file.name) : "Local audio"}</small></span></div><div className="transport"><button type="button" className="skip-button" aria-label="Back 15 seconds" onClick={() => seek(time - 15)}>↶<small>15</small></button><button type="button" className="play-button" aria-label={playing ? "Pause" : "Play"} onClick={togglePlayback}>{playing ? "Ⅱ" : "▶"}</button><button type="button" className="skip-button" aria-label="Forward 15 seconds" onClick={() => seek(time + 15)}>↷<small>15</small></button></div><div className="timeline-wrap"><div className="timeline-labels"><span>{formatTime(time)}</span><span>{formatTime(duration)}</span></div><input className="timeline" aria-label="Seek audio" type="range" min={0} max={duration || 1} step={0.1} value={Math.min(time, duration || 0)} onChange={(event) => seek(Number(event.target.value))} style={{ "--progress": `${duration ? (time / duration) * 100 : 0}%` } as CSSProperties} /></div><div className="dock-options"><label className="speed-control"><span className="sr-only">Playback speed</span><select value={speed} onChange={(event) => { const next = Number(event.target.value); setSpeed(next); if (audioRef.current) audioRef.current.playbackRate = next; }}>{[0.75, 1, 1.25, 1.5, 1.75, 2].map((value) => <option key={value} value={value}>{value}×</option>)}</select></label>{chapters.length > 0 && <label className="chapter-select"><span className="sr-only">Jump to chapter</span><select defaultValue="" onChange={(event) => { if (event.target.value !== "") seek(Number(event.target.value)); }}><option value="">Chapters</option>{chapters.map((chapter, index) => <option key={index} value={chapter.start}>{chapter.title}</option>)}</select></label>}</div><audio ref={audioRef} src={audio?.url} aria-label="Episode audio" onTimeUpdate={onAudioChange} onDurationChange={onAudioChange} onError={() => setError("This MP3 could not be opened by the browser.")} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} preload="metadata" />
          </div>
          {error && <p className="error-message player-error" role="alert">{error}</p>}
          <div className="episode-research"><ResearchChat key={audio?.url} episode={title} excerpt={cues[currentCueIndex]?.text ?? ""} /></div>
          <footer className="footer-status"><span><span className="status-dot" /> Audio in this browser</span><span>{transcriptFile || transcriptGenerated ? "Transcript ready" : "Audio is ready"}</span></footer>
        </section>
      )}
    </main>
  );
}
