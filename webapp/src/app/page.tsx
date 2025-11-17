"use client";

import Image from "next/image";
import {
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import styles from "./page.module.css";

type GenerationStatus = "idle" | "processing" | "completed";

type ModelOption = {
  id: string;
  name: string;
  description: string;
  strengths: string[];
  defaults: {
    duration: number;
    motion: number;
  };
};

type GenerationResult = {
  videoUrl: string;
  prompt: string;
  modelId: string;
  modelName: string;
  duration: number;
  motionStrength: number;
  seed: number;
  loop: boolean;
  timestamp: number;
};

const MODEL_OPTIONS: ModelOption[] = [
  {
    id: "flux-i2v",
    name: "Flux I2V Turbo",
    description: "Fast render passes tuned for vibrant social-ready loops.",
    strengths: [
      "2s - 6s seamless loops",
      "Bold color retention",
      "Prompt aligned motion beats",
    ],
    defaults: {
      duration: 4,
      motion: 60,
    },
  },
  {
    id: "haiper-v",
    name: "Haiper Vision XL",
    description: "High fidelity generation with strong cinematic lighting.",
    strengths: [
      "Director-grade lighting",
      "Detailed subjects & textures",
      "Slow, controlled camera moves",
    ],
    defaults: {
      duration: 6,
      motion: 45,
    },
  },
  {
    id: "runway-gen3",
    name: "Runway Gen-3 Alpha",
    description: "Latest diffusion core optimized for storytelling beats.",
    strengths: [
      "Context-aware actions",
      "Smooth parallax moments",
      "Best for 16:9 editorial cuts",
    ],
    defaults: {
      duration: 8,
      motion: 50,
    },
  },
];

const SAMPLE_VIDEOS = [
  "https://cdn.coverr.co/videos/coverr-desert-mountains-2727/1080p.mp4",
  "https://cdn.coverr.co/videos/coverr-city-lights-traffic-5461/1080p.mp4",
  "https://cdn.coverr.co/videos/coverr-waves-from-above-1616/1080p.mp4",
];

const INITIAL_MODEL = MODEL_OPTIONS[0];
const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

export default function Home() {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [modelId, setModelId] = useState<string>(INITIAL_MODEL.id);
  const [duration, setDuration] = useState(INITIAL_MODEL.defaults.duration);
  const [motionStrength, setMotionStrength] = useState(
    INITIAL_MODEL.defaults.motion,
  );
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 999999));
  const [loopVideo, setLoopVideo] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [status, setStatus] = useState<GenerationStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const progressTimer = useRef<number | null>(null);
  const completionTimer = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedModel = useMemo(
    () => MODEL_OPTIONS.find((model) => model.id === modelId) ?? INITIAL_MODEL,
    [modelId],
  );

  const clearTimers = () => {
    if (progressTimer.current) {
      window.clearInterval(progressTimer.current);
      progressTimer.current = null;
    }
    if (completionTimer.current) {
      window.clearTimeout(completionTimer.current);
      completionTimer.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, []);

  const attachImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (PNG, JPG, HEIC).");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setImagePreview((previous) => {
      if (previous) {
        URL.revokeObjectURL(previous);
      }
      return previewUrl;
    });
    setImageFile(file);
    setError(null);
  };

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      attachImageFile(file);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const droppedFile = event.dataTransfer.files?.[0];
    if (droppedFile) {
      attachImageFile(droppedFile);
    }
  };

  const handleDropzoneClick = () => {
    fileInputRef.current?.click();
  };

  const handleDropzoneKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleDropzoneClick();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!imageFile) {
      setError("Upload a reference image to build motion from.");
      return;
    }
    if (!prompt.trim()) {
      setError("Describe the motion you want to see in the prompt field.");
      return;
    }

    clearTimers();
    setError(null);
    setStatus("processing");
    setProgress(4);
    setResult(null);

    const promptSnapshot = prompt.trim();
    const modelSnapshot = selectedModel;
    const durationSnapshot = duration;
    const motionSnapshot = motionStrength;
    const seedSnapshot = seed;
    const loopSnapshot = loopVideo;

    progressTimer.current = window.setInterval(() => {
      setProgress((previous) => {
        if (previous >= 92) {
          return previous;
        }
        const nextStep = previous + Math.random() * 8 + 2;
        return Math.min(nextStep, 92);
      });
    }, 380);

    const completionDelay = 4500 + Math.random() * 2000;
    completionTimer.current = window.setTimeout(() => {
      clearTimers();
      setProgress(100);
      setStatus("completed");
      setResult({
        videoUrl:
          SAMPLE_VIDEOS[seedSnapshot % SAMPLE_VIDEOS.length] ??
          SAMPLE_VIDEOS[0],
        prompt: promptSnapshot,
        modelId: modelSnapshot.id,
        modelName: modelSnapshot.name,
        duration: durationSnapshot,
        motionStrength: motionSnapshot,
        seed: seedSnapshot,
        loop: loopSnapshot,
        timestamp: Date.now(),
      });
    }, completionDelay);
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <span className={styles.badge}>Image → Video Studio</span>
          <h1>Transform still frames into cinematic motion</h1>
          <p>
            Upload a hero frame, craft the motion with natural language, and let
            the model rebuild the scene in motion. Swap diffusion cores to match
            the mood and storytelling cadence you have in mind.
          </p>
        </header>

        <div className={styles.formLayout}>
          <section className={styles.formCard}>
            <form className={styles.form} onSubmit={handleSubmit}>
              <div className={styles.sectionHeading}>
                <div>
                  <h2>Source Frame</h2>
                  <p>Choose a high-quality still frame to anchor the motion.</p>
                </div>
                {imageFile && (
                  <span className={styles.filePill}>
                    {imageFile.name} · {(imageFile.size / 1024 / 1024).toFixed(1)}{" "}
                    MB
                  </span>
                )}
              </div>

              <div
                role="button"
                tabIndex={0}
                className={[
                  styles.dropzone,
                  isDragging ? styles.dropzoneActive : "",
                  imagePreview ? styles.dropzoneWithImage : "",
                ].join(" ")}
                onClick={handleDropzoneClick}
                onKeyDown={handleDropzoneKeyDown}
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                }}
                onDrop={handleDrop}
              >
                {imagePreview ? (
                  <div className={styles.previewThumb}>
                    <Image
                      src={imagePreview}
                      alt="Selected reference frame"
                      fill
                      sizes="(max-width: 720px) 100vw, (max-width: 1140px) 80vw, 50vw"
                      className={styles.previewImage}
                      unoptimized
                    />
                    <span className={styles.replaceHint}>Replace image</span>
                  </div>
                ) : (
                  <div className={styles.dropzoneEmpty}>
                    <div className={styles.dropzoneIcon} aria-hidden>
                      <svg
                        width="48"
                        height="48"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M12 4L12 20"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                        <path
                          d="M7 9L12 4L17 9"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M5 16V17C5 18.6569 6.34315 20 8 20H16C17.6569 20 19 18.6569 19 17V16"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                    <p>
                      Drag &amp; drop your hero frame or{" "}
                      <span className={styles.accent}>browse files</span>
                    </p>
                    <small>PNG, JPG, HEIC up to 12 MB</small>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  id="frame-upload"
                  type="file"
                  accept="image/*"
                  className={styles.dropzoneInput}
                  onChange={handleFileInput}
                />
              </div>

              <div className={styles.sectionHeading}>
                <div>
                  <h2>Prompt the motion</h2>
                  <p>
                    Describe the action, atmosphere, camera moves, and pacing you
                    want.
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.promptPreset}
                  onClick={() =>
                    setPrompt(
                      "A drone pushes through golden hour clouds, revealing a neon city skyline that slowly lights up as dusk settles.",
                    )
                  }
                >
                  Use a sample prompt
                </button>
              </div>

              <textarea
                className={styles.promptInput}
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="e.g. A cinematic reveal pushing through the forest canopy into a misty waterfall, glowing particles swirling in the air."
                rows={5}
              />

              <div className={styles.sectionHeading}>
                <div>
                  <h2>Choose a generation model</h2>
                  <p>Each model balances fidelity, speed, and motion nuance.</p>
                </div>
              </div>

              <div className={styles.modelList}>
                {MODEL_OPTIONS.map((model) => {
                  const isActive = model.id === selectedModel.id;
                  return (
                    <label
                      key={model.id}
                      className={[
                        styles.modelOption,
                        isActive ? styles.modelOptionActive : "",
                      ].join(" ")}
                    >
                      <input
                        type="radio"
                        name="model"
                        value={model.id}
                        checked={isActive}
                        onChange={() => {
                          setModelId(model.id);
                          setDuration(model.defaults.duration);
                          setMotionStrength(model.defaults.motion);
                        }}
                      />
                      <div className={styles.modelHeader}>
                        <h3>{model.name}</h3>
                        <span>{model.description}</span>
                      </div>
                      <ul className={styles.modelStrengths}>
                        {model.strengths.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    </label>
                  );
                })}
              </div>

              <div className={styles.advancedRow}>
                <button
                  type="button"
                  className={styles.advancedToggle}
                  onClick={() => setShowAdvanced((value) => !value)}
                  aria-expanded={showAdvanced}
                >
                  <span>Advanced controls</span>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden
                    className={showAdvanced ? styles.iconRotated : undefined}
                  >
                    <path
                      d="M6 9L12 15L18 9"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <span className={styles.advancedHint}>
                  Duration, motion, and seed carry into the renderer.
                </span>
              </div>

              {showAdvanced && (
                <div className={styles.advancedGrid}>
                  <label className={styles.slider}>
                    <span>Clip length · {duration}s</span>
                    <input
                      type="range"
                      min={2}
                      max={12}
                      step={1}
                      value={duration}
                      onChange={(event) => setDuration(Number(event.target.value))}
                    />
                  </label>
                  <label className={styles.slider}>
                    <span>Motion intensity · {motionStrength}%</span>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={5}
                      value={motionStrength}
                      onChange={(event) =>
                        setMotionStrength(Number(event.target.value))
                      }
                    />
                  </label>
                  <label className={styles.seedRow}>
                    <span>Seed</span>
                    <div className={styles.seedControls}>
                      <input
                        type="number"
                        min={0}
                        max={999999}
                        inputMode="numeric"
                        value={seed}
                        onChange={(event) => {
                          const nextSeed = Number(event.target.value);
                          if (Number.isNaN(nextSeed)) {
                            setSeed(0);
                            return;
                          }
                          setSeed(clamp(Math.floor(nextSeed), 0, 999999));
                        }}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setSeed(
                            clamp(
                              Math.floor(Math.random() * 999999),
                              0,
                              999999,
                            ),
                          )
                        }
                      >
                        Randomize
                      </button>
                    </div>
                  </label>
                  <label className={styles.checkbox}>
                    <input
                      type="checkbox"
                      checked={loopVideo}
                      onChange={(event) => setLoopVideo(event.target.checked)}
                    />
                    <span>Loop playback on completion</span>
                  </label>
                </div>
              )}

              <div className={styles.ctaRow}>
                <button
                  type="submit"
                  className={styles.generateButton}
                  disabled={status === "processing"}
                >
                  {status === "processing" ? "Generating..." : "Generate video"}
                </button>
                <div className={styles.statusTray}>
                  <div className={styles.progressBar}>
                    <div
                      className={styles.progressFill}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className={styles.statusRow}>
                    <span className={styles.statusLabel}>
                      {status === "processing"
                        ? "Rendering frames"
                        : status === "completed"
                        ? "Generation complete"
                        : "Awaiting inputs"}
                    </span>
                    <span className={styles.statusValue}>
                      {Math.round(progress)}%
                    </span>
                  </div>
                  {error && <p className={styles.error}>{error}</p>}
                </div>
              </div>
            </form>
          </section>

          <section className={styles.previewCard}>
            <div className={styles.previewHeader}>
              <h2>Live preview</h2>
              <p>
                Monitor the generated motion, frame-by-frame details, and core
                metadata for the selected model.
              </p>
            </div>

            <div className={styles.previewSurface}>
              {result ? (
                <video
                  key={result.timestamp}
                  className={styles.resultVideo}
                  src={result.videoUrl}
                  controls
                  loop={result.loop}
                  muted
                  autoPlay
                  poster={imagePreview ?? undefined}
                />
              ) : (
                <div className={styles.placeholder}>
                  <div className={styles.placeholderGlow} />
                  <h3>Generated clips will appear here</h3>
                  <p>
                    Set your prompt and render settings, then hit generate to see
                    motion previews.
                  </p>
                  <ul>
                    {selectedModel.strengths.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className={styles.metaPanel}>
              <div className={styles.metaRow}>
                <span className={styles.metaLabel}>Model</span>
                <span className={styles.metaValue}>{selectedModel.name}</span>
              </div>
              <div className={styles.metaRow}>
                <span className={styles.metaLabel}>Clip length</span>
                <span className={styles.metaValue}>{duration}s</span>
              </div>
              <div className={styles.metaRow}>
                <span className={styles.metaLabel}>Motion intensity</span>
                <span className={styles.metaValue}>{motionStrength}%</span>
              </div>
              <div className={styles.metaRow}>
                <span className={styles.metaLabel}>Seed</span>
                <span className={styles.metaValue}>{seed}</span>
              </div>
            </div>

            {result && (
              <div className={styles.resultSummary}>
                <h3>Latest render</h3>
                <p>{result.prompt}</p>
                <div className={styles.resultTags}>
                  <span>{result.modelName}</span>
                  <span>{result.duration}s</span>
                  <span>Motion {result.motionStrength}%</span>
                  <span>Seed {result.seed}</span>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
