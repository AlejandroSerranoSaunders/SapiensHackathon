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
import { buildSanFranciscoTemplateMoments, getActiveVisualMoment } from "@/lib/visual-template-moments";
import { VisualTemplateRenderer } from "@/components/visual-template-renderer";

type LoadedFile = { file: File; url: string };

export default function Home() {
  const [audio, setAudio] = useState<LoadedFile | null>(null);
  const [transcriptFile, setTranscriptFile] = useState<File | null>(null);
  const [metadataFile, setMetadataFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<EpisodeMetadata | null>(null);
  const [cues, setCues] = useState<Cue[]>([]);
  const [error, setError] = useState("");
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [view, setView] = useState<"setup" | "player">("setup");
  const [tab, setTab] = useState<"transcript" | "explore">("transcript");
  const audioRef = useRef<HTMLAudioElement>(null);
  const currentCueIndex = useMemo(
    () => cues.findIndex((cue) => time >= cue.start && time < cue.end),
    [cues, time],
  );
  const visualMoments = useMemo(() => buildSanFranciscoTemplateMoments(cues), [cues]);
  const activeVisual = useMemo(() => getActiveVisualMoment(visualMoments, time), [visualMoments, time]);
  const title = metadata?.title || (audio ? fileBaseName(audio.file.name) : "Your episode");

  useEffect(() => {
    if (view === "player" && currentCueIndex >= 0) {
      document.getElementById(`cue-${currentCueIndex}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [currentCueIndex, view]);

  useEffect(() => {
    if (view === "player" && audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed, view]);

  useEffect(() => () => {
    if (audio?.url) URL.revokeObjectURL(audio.url);
  }, [audio]);

  const setAudioFile = (file?: File) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".mp3") && file.type !== "audio/mpeg") {
      setError("Choose an MP3 audio file to continue.");
      return;
    }
    setError("");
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
    setAudio({ file, url: URL.createObjectURL(file) });
  };

  const clearAudio = () => {
    audioRef.current?.pause();
    setAudio((previous) => {
      if (previous) URL.revokeObjectURL(previous.url);
      return null;
    });
    setTranscriptFile(null);
    setMetadataFile(null);
    setMetadata(null);
    setCues([]);
    setTime(0);
    setDuration(0);
    setPlaying(false);
    setView("setup");
  };

  const editEpisode = () => {
    audioRef.current?.pause();
    setView("setup");
  };

  const onTranscript = async (file?: File) => {
    if (!file) return;
    setError("");
    try {
      const parsed = parseVttText(await file.text());
      setCues(parsed);
      setTranscriptFile(file);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "This WebVTT transcript could not be read.");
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

  const openEpisode = () => {
    if (!audio) {
      setError("Add an MP3 file before opening your episode.");
      return;
    }
    setError("");
    setView("player");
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
        <a className="brand" href="#home" onClick={(event) => { event.preventDefault(); editEpisode(); }} aria-label="Stillpoint home">
          <span className="brand-mark" aria-hidden="true">◖</span><span>stillpoint</span>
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
                {transcriptFile && <p className="attached-file">Added: {transcriptFile.name} · {cues.length} timed passages <button type="button" onClick={() => { setTranscriptFile(null); setCues([]); }}>Remove</button></p>}
                <label className="asset-card asset-picker" htmlFor="metadata-upload"><span className="asset-file-icon">⌘</span><span className="asset-copy"><strong>Episode details</strong><small className="file-meta">JSON: title, creator, language, chapters</small></span><span className="asset-action">{metadataFile ? "Replace" : "Add file"}</span><input id="metadata-upload" type="file" accept=".json,application/json" onChange={(event) => void onMetadata(event.target.files?.[0])} /></label>
                {metadataFile && <p className="attached-file">Added: {metadataFile.name} <button type="button" onClick={() => { setMetadataFile(null); setMetadata(null); }}>Remove</button></p>}
              </div>
              {error && <p className="error-message" role="alert">{error}</p>}
              <button className="primary-button setup-submit" type="button" onClick={openEpisode} disabled={!audio}>Open listening room <span aria-hidden="true">↗</span></button>
              <p className="privacy-note"><span aria-hidden="true">◉</span> Your files are read locally and never uploaded.</p>
            </section>
            <aside className="setup-side">
              <div className="setup-note-number">01 <span>·</span> Listen first</div>
              <h2>A quieter way to follow along.</h2>
              <p>Keep the episode at the center. Move through it at your pace, with your own transcript close at hand.</p>
              <div className="note-rule" />
              <div className="setup-note-number">02 <span>·</span> Your materials</div>
              <p className="small-note">No account, upload, or processing service. Playback happens in your browser.</p>
              <div className="decorative-orbit" aria-hidden="true"><span /><span /><span /></div>
            </aside>
          </div>
        </section>
      ) : (
        <section className="player-view" aria-label="Episode listening room">
          <div className="player-header"><button className="back-link" type="button" onClick={editEpisode}>← <span>Edit episode</span></button><div className="episode-heading"><span className="eyebrow">Now listening</span><h1>{title}</h1>{metadata?.creator && <p>{metadata.creator}</p>}{metadata?.language && <span className="language-tag">{metadata.language}</span>}</div><div className="player-header-spacer" /></div>
          <div className="player-layout">
            <section className="canvas-panel" aria-label="Visual listening canvas">
              <div className="canvas-topline"><span className="canvas-kicker"><span className="live-dot" /> {activeVisual ? `${activeVisual.templateId === "biography" ? "BIOGRAPHY" : "REGIONAL MAP"} TEMPLATE` : "Listening canvas"}</span><span className="canvas-index">AUDIO · {formatTime(time)}</span></div>
              {activeVisual ? <VisualTemplateRenderer moment={activeVisual} currentTime={time} onSeek={seek} /> : <div className="canvas-placeholder"><div className="placeholder-symbol" aria-hidden="true"><span /><span /><span /></div><span className="eyebrow">A little space to think</span><h2>{visualMoments.length ? <>No template at<br /><em>this passage yet.</em></> : <>Listen for what<br /><em>comes into focus.</em></>}</h2><p>{visualMoments.length ? "The included templates are tied to the biography and annexation passages in the San Francisco episode." : "Visual templates will appear here when a prepared visual moment matches the current transcript passage."}</p><span className="canvas-hairline" /></div>}
              <div className="canvas-caption"><span>{activeVisual ? activeVisual.title.toLocaleUpperCase() : "THE EPISODE, IN ITS OWN TIME"}</span><span>{audio ? fileBaseName(audio.file.name) : ""}</span></div>
            </section>
            <aside className="side-panel">
              <div className="panel-tabs" role="tablist" aria-label="Episode tools"><button type="button" role="tab" aria-selected={tab === "transcript"} className={tab === "transcript" ? "active" : ""} onClick={() => setTab("transcript")}>Transcript <span>{cues.length || "—"}</span></button><button type="button" role="tab" aria-selected={tab === "explore"} className={tab === "explore" ? "active" : ""} onClick={() => setTab("explore")}>Explore <span>↗</span></button></div>
              {tab === "transcript" ? <div className="transcript-list" role="tabpanel" aria-label="Transcript passages">{cues.length ? cues.map((cue, index) => <button id={`cue-${index}`} key={`${cue.start}-${index}`} type="button" aria-current={index === currentCueIndex ? "true" : undefined} className={`cue-row ${index === currentCueIndex ? "current" : ""}`} onClick={() => seek(cue.start)}><span className="cue-time">{formatTime(cue.start)}</span><span className="cue-text">{cue.text}</span></button>) : <div className="empty-state"><span className="empty-state-mark">T</span><h3>No transcript yet</h3><p>Add a WebVTT file when you want timed passages alongside your episode.</p><button className="secondary-button" type="button" onClick={editEpisode}>Add a transcript</button></div>}</div> : <div className="exploration-placeholder" role="tabpanel"><div className="explore-glyph" aria-hidden="true">✳</div><span className="eyebrow">Explore a moment</span><h3>{activeVisual ? "The template is ready." : "Follow a thought further."}</h3><p>{activeVisual ? "This visual is rendered from transcript-linked template data. Prompt-generated branches will be available when the visual engine is connected." : "When a visual moment is active, its ideas can be explored further once the visual engine is connected."}</p><textarea className="prompt-box" disabled aria-label="Exploration prompt" placeholder={activeVisual ? "Prompt exploration is not connected yet" : "No visual moment is active"} /><span className="prompt-explanation">The template renderer is active; prompt generation is not connected.</span></div>}
            </aside>
          </div>
          <div className="player-dock"><div className="dock-episode"><span className="dock-art" aria-hidden="true">◖</span><span><strong>{title}</strong><small>{audio ? fileBaseName(audio.file.name) : "Local audio"}</small></span></div><div className="transport"><button type="button" className="skip-button" aria-label="Back 15 seconds" onClick={() => seek(time - 15)}>↶<small>15</small></button><button type="button" className="play-button" aria-label={playing ? "Pause" : "Play"} onClick={togglePlayback}>{playing ? "Ⅱ" : "▶"}</button><button type="button" className="skip-button" aria-label="Forward 15 seconds" onClick={() => seek(time + 15)}>↷<small>15</small></button></div><div className="timeline-wrap"><div className="timeline-labels"><span>{formatTime(time)}</span><span>{formatTime(duration)}</span></div><input className="timeline" aria-label="Seek audio" type="range" min={0} max={duration || 1} step={0.1} value={Math.min(time, duration || 0)} onChange={(event) => seek(Number(event.target.value))} style={{ "--progress": `${duration ? (time / duration) * 100 : 0}%` } as CSSProperties} /></div><div className="dock-options"><label className="speed-control"><span className="sr-only">Playback speed</span><select value={speed} onChange={(event) => { const next = Number(event.target.value); setSpeed(next); if (audioRef.current) audioRef.current.playbackRate = next; }}>{[0.75, 1, 1.25, 1.5, 1.75, 2].map((value) => <option key={value} value={value}>{value}×</option>)}</select></label>{chapters.length > 0 && <label className="chapter-select"><span className="sr-only">Jump to chapter</span><select defaultValue="" onChange={(event) => { if (event.target.value !== "") seek(Number(event.target.value)); }}><option value="">Chapters</option>{chapters.map((chapter, index) => <option key={index} value={chapter.start}>{chapter.title}</option>)}</select></label>}</div><audio ref={audioRef} src={audio?.url} aria-label="Episode audio" onTimeUpdate={onAudioChange} onDurationChange={onAudioChange} onError={() => setError("This MP3 could not be opened by the browser.")} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} preload="metadata" />
          </div>
          {error && <p className="error-message player-error" role="alert">{error}</p>}
          <footer className="footer-status"><span><span className="status-dot" /> In this browser</span><span>{transcriptFile ? "Transcript ready" : "Audio is ready"}</span></footer>
        </section>
      )}
    </main>
  );
}
