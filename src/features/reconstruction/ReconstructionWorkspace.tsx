import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  BadgeDollarSign,
  Download,
  FileArchive,
  Map,
  Play,
  Scale,
  Server,
  Star,
  Upload,
  Video,
} from "lucide-react";
import {
  createCase,
  getApiBase,
  getArtifact,
  getCase,
  listTools,
  setApiBase,
  type Artifact,
  type CaseSummary,
} from "../../api/client";
import { APP_BUILT_AT, APP_COMMIT, APP_VERSION } from "../../generated/version";
import { PLACEHOLDER_NOTE, withPlaceholderNote } from "./placeholderNote";
import { sampleArtifact } from "./sampleArtifact";
import { loadLastArtifact, saveLastArtifact } from "./storage";

const SceneViewer = lazy(() => import("./SceneViewer"));

const repoUrl = "https://github.com/baditaflorin/accident-reconstructor";
const deployGuideUrl = `${repoUrl}/blob/main/deploy/README.md`;
const paypalUrl = "https://www.paypal.com/paypalme/florinbadita";

export function ReconstructionWorkspace() {
  const [apiBaseInput, setApiBaseInput] = useState(getApiBase);
  const [apiBase, setCurrentApiBase] = useState(getApiBase);
  const [caseName, setCaseName] = useState("Intersection reconstruction");
  const [scaleMeters, setScaleMeters] = useState(10);
  const [files, setFiles] = useState<File[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [summary, setSummary] = useState<CaseSummary | null>(null);
  const [artifact, setArtifact] = useState<Artifact | null>(null);
  const [toast, setToast] = useState("");
  const mainPanelRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    loadLastArtifact().then((cached) => {
      if (cached) {
        setArtifact(withPlaceholderNote(cached));
      }
    });
  }, []);

  const toolsQuery = useQuery({
    queryKey: ["tools", apiBase],
    queryFn: () => listTools(apiBase),
    enabled: apiBase !== "",
  });
  const connected = apiBase !== "" && toolsQuery.isSuccess;

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (files.length === 0) {
        throw new Error("Add at least one dashcam or phone video first.");
      }
      const created = await createCase({
        apiBase,
        caseName,
        scaleMeters,
        files,
      });
      setSummary(created);
      const completed = await pollUntilComplete(
        apiBase,
        created.id,
        setSummary,
      );
      const nextArtifact = withPlaceholderNote(
        await getArtifact(apiBase, completed.id),
      );
      setArtifact(nextArtifact);
      await saveLastArtifact(nextArtifact);
      return nextArtifact;
    },
    onError(error) {
      if (error instanceof TypeError) {
        setToast(`No answer from ${apiBase}.`);
        return;
      }
      setToast(
        error instanceof Error ? error.message : "Reconstruction failed.",
      );
    },
  });

  const isExample = artifact?.caseId === sampleArtifact.caseId;
  const metrics = useMemo(() => {
    if (!artifact) {
      return [];
    }
    return [
      [
        isExample ? "Speed (example)" : "Speed (placeholder)",
        `${artifact.speed.meanKph.toFixed(1)} km/h`,
      ],
      ["Points on the road", String(artifact.points.length)],
      ["Videos", String(artifact.uploads.length)],
    ];
  }, [artifact, isExample]);

  function applyApiBase() {
    const next = apiBaseInput.trim().replace(/\/$/, "");
    setToast("");
    setApiBase(next);
    setCurrentApiBase(next);
    if (next !== "" && next === apiBase) {
      void toolsQuery.refetch();
    }
  }

  function openExample() {
    setArtifact(sampleArtifact);
    if (window.matchMedia("(max-width: 980px)").matches) {
      // After the page has grown by the report and the numbers.
      requestAnimationFrame(() => mainPanelRef.current?.scrollIntoView());
    }
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragActive(false);
    if (event.dataTransfer.files.length === 0) {
      return;
    }
    if (connected) {
      handleFiles(event.dataTransfer.files);
    } else {
      setToast(
        "Nothing was sent. No server is connected, so your video stayed on this computer.",
      );
    }
  }

  function handleFiles(nextFiles: FileList | File[]) {
    setFiles(Array.from(nextFiles));
    setToast("");
  }

  function downloadArtifact() {
    if (!artifact) {
      return;
    }
    const blob = new Blob([JSON.stringify(artifact, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${artifact.caseId}-reconstruction.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div
      className="app-shell"
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
    >
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Scale size={23} />
          </div>
          <div>
            <h1>Accident Reconstructor</h1>
            <p>
              A 3D viewer for crash scenes. Not finished: it cannot measure your
              video yet.
            </p>
          </div>
        </div>
        <nav className="top-actions" aria-label="Project links">
          <a
            className="btn btn-dark"
            href={repoUrl}
            target="_blank"
            rel="noreferrer"
            title="Star the GitHub repository"
          >
            <Star size={17} />
            Star on GitHub
          </a>
          <a
            className="btn"
            href={paypalUrl}
            target="_blank"
            rel="noreferrer"
            title="Support the project on PayPal"
          >
            <BadgeDollarSign size={17} />
            Support
          </a>
        </nav>
      </header>

      <main className="workspace">
        <aside className="side-panel" aria-label="Reconstruction controls">
          <section className="section">
            <h2>Works here, without a server</h2>
            <p>
              Look at an example crash scene in 3D and save it as a file. The
              example is invented, not a real accident.
            </p>
            <div className="button-row">
              <button
                className="btn btn-primary"
                type="button"
                onClick={openExample}
              >
                <Map size={16} />
                Open the example
              </button>
              <button
                className="btn"
                type="button"
                disabled={!artifact}
                onClick={downloadArtifact}
              >
                <Download size={16} />
                Save as JSON
              </button>
            </div>
          </section>

          <section className="section">
            <h2>Your own video needs your own server</h2>
            <p>
              No server stands behind this page, so it cannot read a video. You
              can run one yourself:{" "}
              <a href={deployGuideUrl} target="_blank" rel="noreferrer">
                deploy guide
              </a>
              . {PLACEHOLDER_NOTE}
            </p>
            <div className="field">
              <label htmlFor="api-base">Address of your server</label>
              <input
                id="api-base"
                className="input"
                type="url"
                placeholder="http://localhost:8080"
                value={apiBaseInput}
                onChange={(event) => setApiBaseInput(event.target.value)}
              />
            </div>
            <div className="button-row">
              <button className="btn" type="button" onClick={applyApiBase}>
                <Server size={16} />
                Connect
              </button>
              <span className="hint" role="status">
                {connectionStatus(apiBase, toolsQuery)}
              </span>
            </div>
            {toast && (
              <div className="toast" role="alert">
                {toast}
              </div>
            )}
          </section>

          {connected && (
            <section className="section">
              <h2>Send a video</h2>
              <div className="field">
                <label htmlFor="case-name">Case name</label>
                <input
                  id="case-name"
                  className="input"
                  value={caseName}
                  onChange={(event) => setCaseName(event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="scale-meters">
                  Measured road reference in meters
                </label>
                <input
                  id="scale-meters"
                  className="input"
                  min="1"
                  step="0.5"
                  type="number"
                  value={scaleMeters}
                  onChange={(event) =>
                    setScaleMeters(Number(event.target.value))
                  }
                />
              </div>
              <label
                className="drop-zone"
                data-active={dragActive}
                onDragEnter={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
              >
                <input
                  className="sr-only"
                  type="file"
                  multiple
                  accept="video/*"
                  onChange={(event) => handleFiles(event.target.files ?? [])}
                />
                <span>
                  <Upload size={26} aria-hidden="true" />
                  <strong>Drop dashcam and phone videos</strong>
                  <span className="hint">or click to choose files</span>
                </span>
              </label>
              <div className="file-list" aria-live="polite">
                {files.map((file) => (
                  <div className="file-row" key={`${file.name}-${file.size}`}>
                    <span>
                      <Video size={15} aria-hidden="true" /> {file.name}
                    </span>
                    <span className="badge">{formatBytes(file.size)}</span>
                  </div>
                ))}
              </div>
              <p className="hint">Run sends the videos to {apiBase}.</p>
              {summary && (
                <>
                  <div
                    className="progress"
                    aria-label={`Progress ${summary.progress}%`}
                  >
                    <span style={{ width: `${summary.progress}%` }} />
                  </div>
                  <p className="hint">{summary.message}</p>
                </>
              )}
              <div className="button-row">
                <button
                  className="btn btn-primary"
                  type="button"
                  disabled={uploadMutation.isPending || files.length === 0}
                  onClick={() => uploadMutation.mutate()}
                >
                  <Play size={16} />
                  Run
                </button>
                {summary?.status === "complete" && summary.artifactUrl && (
                  <a
                    className="btn"
                    href={`${apiBase}${summary.artifactUrl}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <FileArchive size={16} />
                    API Artifact
                  </a>
                )}
              </div>
            </section>
          )}

          {artifact && (
            <section className="section">
              <h2>{isExample ? "Report of the example" : "Report"}</h2>
              <div className="report">{artifact.reportMarkdown}</div>
            </section>
          )}
        </aside>

        <section
          ref={mainPanelRef}
          className="main-panel"
          aria-label="Reconstruction visualization"
        >
          {artifact && (
            <div className="result-note" role="note">
              <strong>
                {isExample
                  ? "Example. Invented numbers, not a real accident."
                  : `Not a measurement. ${PLACEHOLDER_NOTE}`}
              </strong>
              <span>
                Red box: the car. Blue line: its path. Light cones: places of
                the cameras. Dots: points on the road.
              </span>
            </div>
          )}
          <Suspense
            fallback={
              <div className="viewer-shell">
                <div className="canvas-empty">Loading 3D scene...</div>
              </div>
            }
          >
            <SceneViewer artifact={artifact} />
          </Suspense>
          <div className="evidence-strip">
            {metrics.map(([label, value]) => (
              <div className="metric" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="footer">
        <span>
          Version {APP_VERSION} · commit {APP_COMMIT} · built{" "}
          {formatBuiltAt(APP_BUILT_AT)}
        </span>
        <span className="footer-links">
          <a href={repoUrl}>
            https://github.com/baditaflorin/accident-reconstructor
          </a>
          <a href={paypalUrl}>https://www.paypal.com/paypalme/florinbadita</a>
        </span>
      </footer>
    </div>
  );
}

function connectionStatus(
  apiBase: string,
  query: { isSuccess: boolean; isFetching: boolean },
) {
  if (apiBase === "") {
    return "No server connected.";
  }
  if (query.isFetching) {
    return `Asking ${apiBase}...`;
  }
  return query.isSuccess
    ? `Connected to ${apiBase}.`
    : `No answer from ${apiBase}.`;
}

async function pollUntilComplete(
  apiBase: string,
  caseId: string,
  onUpdate: (summary: CaseSummary) => void,
) {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const next = await getCase(apiBase, caseId);
    onUpdate(next);
    if (next.status === "complete") {
      return next;
    }
    if (next.status === "failed") {
      throw new Error(next.error?.message ?? "Reconstruction failed.");
    }
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  throw new Error("Timed out waiting for reconstruction.");
}

function formatBytes(value: number) {
  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

function formatBuiltAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toISOString().slice(0, 10);
}
