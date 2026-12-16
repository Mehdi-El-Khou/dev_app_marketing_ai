"use client";

import React, { useEffect, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Film,
  Music2,
  Camera,
  Mic,
  Type,
  Volume2,
  VolumeX,
  Sparkles,
  Waves,
} from "lucide-react";
import { VideoScene } from "@/lib/types";

interface VideoStoryboardPlayerProps {
  scenes: VideoScene[];
  companyName: string;
  primaryColor?: string;
  secondaryColor?: string;
  videoConceptType?: string;
  musicMood?: string;
  soundDesign?: string;
  fallbackImage?: string;
}

export function VideoStoryboardPlayer({
  scenes,
  companyName,
  primaryColor = "#4F46E5",
  secondaryColor = "#F59E0B",
  videoConceptType,
  musicMood,
  soundDesign,
  fallbackImage,
}: VideoStoryboardPlayerProps) {
  const [activeScene, setActiveScene] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setActiveScene(0);
    setProgress(0);
  }, [scenes]);

  // Lecture voix-off IA en français (Web Speech API) synchronisée avec la scène active
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    if (!voiceEnabled || !playing || !scenes[activeScene]?.voiceover) return;

    const utter = new SpeechSynthesisUtterance(scenes[activeScene].voiceover);
    utter.lang = "fr-FR";
    utter.rate = 1.06;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [activeScene, voiceEnabled, playing, scenes]);

  useEffect(() => {
    if (!playing || scenes.length === 0) return;
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setActiveScene((s) => (s + 1) % scenes.length);
          return 0;
        }
        return prev + 2; // ~5s per scene
      });
    }, 100);
    return () => clearInterval(interval);
  }, [playing, scenes.length]);

  if (!scenes || scenes.length === 0) return null;

  const scene = scenes[activeScene] || scenes[0];
  const imgSrc = scene.imageUrl || fallbackImage;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
          <Film className="w-4 h-4 text-indigo-600" />
          Lecteur Reels / TikTok 9:16
          {scene.videoUrl && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
              HD MP4
            </span>
          )}
        </span>

        <button
          type="button"
          onClick={() => setVoiceEnabled(!voiceEnabled)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
            voiceEnabled
              ? "bg-indigo-600 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
        >
          {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          {voiceEnabled ? "Voix-off IA active" : "Écouter voix-off IA"}
        </button>
      </div>

      {/* Concept & Audio badges */}
      {(videoConceptType || musicMood || soundDesign) && (
        <div className="flex flex-wrap gap-1.5 text-[10px]">
          {videoConceptType && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 font-bold">
              <Sparkles className="w-3 h-3" />
              Concept : {videoConceptType}
            </span>
          )}
          {musicMood && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold">
              <Music2 className="w-3 h-3 text-pink-500" />
              {musicMood}
            </span>
          )}
        </div>
      )}

      {/* 9:16 Smartphone Reels / TikTok Player with REAL MP4 Video */}
      <div className="relative mx-auto w-full max-w-[285px] aspect-[9/16] rounded-[30px] overflow-hidden bg-slate-950 border-[6px] border-slate-900 shadow-2xl">
        {scene.videoUrl ? (
          <video
            key={`${activeScene}-${scene.videoUrl}`}
            src={scene.videoUrl}
            poster={imgSrc}
            autoPlay={playing}
            muted
            loop
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          imgSrc && (
            <img
              key={`${activeScene}-${imgSrc}`}
              src={imgSrc}
              alt={scene.title}
              className="w-full h-full object-cover transition-transform duration-[5000ms] ease-out"
              style={{
                transform: playing ? `scale(${1 + (progress / 100) * 0.12})` : "scale(1.03)",
              }}
            />
          )
        )}

        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/10 to-black/85 pointer-events-none" />

        {/* Segmented Progress Bars */}
        <div className="absolute top-3 left-3 right-3 flex gap-1 z-10">
          {scenes.map((s, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setActiveScene(idx);
                setProgress(0);
              }}
              className="h-1 flex-1 bg-white/30 rounded-full overflow-hidden"
              aria-label={`Scène ${idx + 1}`}
            >
              <div
                className="h-full bg-white rounded-full transition-all duration-100"
                style={{
                  width:
                    idx < activeScene
                      ? "100%"
                      : idx === activeScene
                      ? `${progress}%`
                      : "0%",
                }}
              />
            </button>
          ))}
        </div>

        {/* Top Bar */}
        <div className="absolute top-6 left-3.5 right-3.5 flex items-center justify-between z-10">
          <div className="flex items-center gap-2">
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-extrabold border border-white/40 shadow-sm"
              style={{ backgroundColor: primaryColor }}
            >
              {companyName.slice(0, 2).toUpperCase()}
            </span>
            <div className="text-white">
              <div className="text-[11px] font-bold leading-none drop-shadow-xs">{companyName}</div>
              <div className="text-[9px] text-white/85 mt-0.5 font-semibold">{scene.timecode} • {scene.title}</div>
            </div>
          </div>
          {scene.sfx && (
            <span className="px-2 py-0.5 rounded-full bg-amber-400/95 text-slate-950 text-[9px] font-extrabold max-w-[95px] truncate">
              🔊 {scene.sfx}
            </span>
          )}
        </div>

        {/* Center Viral TikTok Kinetic Caption */}
        <div className="absolute inset-x-4 top-[44%] -translate-y-1/2 text-center z-10">
          <div
            className="inline-block px-4 py-2.5 rounded-2xl shadow-xl border-2 border-white/25"
            style={{ backgroundColor: activeScene === 0 ? secondaryColor : "rgba(15,23,42,0.82)" }}
          >
            <p
              className={`font-black text-[15px] uppercase tracking-tight leading-tight ${
                activeScene === 0 ? "text-slate-950" : "text-white"
              }`}
            >
              {scene.onScreenText}
            </p>
          </div>
        </div>

        {/* Bottom Voiceover Subtitle & Player Controls */}
        <div className="absolute bottom-3 left-3 right-3 space-y-2.5 z-10">
          <div className="px-3 py-2 rounded-xl bg-black/75 backdrop-blur-xs border border-white/10 text-[11px] text-white leading-snug">
            <span className="text-amber-300 font-bold mr-1">🎙️</span>
            {scene.voiceover}
          </div>

          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] text-white/85 font-semibold truncate max-w-[165px]">
              🎬 {scene.cameraMove}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlaying(!playing)}
                className="w-8 h-8 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-md hover:scale-105 transition-transform"
                title={playing ? "Pause" : "Lecture"}
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveScene(0);
                  setProgress(0);
                  setPlaying(true);
                }}
                className="w-8 h-8 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-white/30"
                title="Rejouer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Sound Design Strip */}
      {soundDesign && (
        <div className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-[11px] text-slate-700 flex items-start gap-2">
          <Waves className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
          <span>
            <strong>Sound Design :</strong> {soundDesign}
          </span>
        </div>
      )}

      {/* Complete 4-Scene Production Storyboard */}
      <div className="space-y-2">
        <div className="text-[11px] font-bold text-slate-800">
          Storyboard de tournage ({scenes.length} plans — cliquez pour prévisualiser) :
        </div>
        <div className="grid grid-cols-1 gap-2">
          {scenes.map((s, idx) => {
            const active = idx === activeScene;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setActiveScene(idx);
                  setProgress(0);
                }}
                className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-start gap-2.5 ${
                  active
                    ? "bg-indigo-50/80 border-indigo-400 shadow-2xs"
                    : "bg-white border-slate-200 hover:border-slate-300"
                }`}
              >
                {s.imageUrl && (
                  <img
                    src={s.imageUrl}
                    alt={s.title}
                    className="w-12 h-16 rounded-lg object-cover shrink-0 border border-slate-200"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-indigo-700">
                      {s.timecode} • {s.title}
                    </span>
                    {s.sfx && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 truncate max-w-[110px]">
                        {s.sfx}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-700 flex items-start gap-1">
                    <Camera className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-1">{s.visualDescription}</span>
                  </div>
                  <div className="text-[11px] text-slate-900 flex items-start gap-1">
                    <Type className="w-3 h-3 text-indigo-500 shrink-0 mt-0.5" />
                    <span className="font-bold line-clamp-1">{s.onScreenText}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-start gap-1">
                    <Mic className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{s.voiceover}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
