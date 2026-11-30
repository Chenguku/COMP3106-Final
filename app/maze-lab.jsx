"use client";

import { useEffect, useMemo, useState } from "react";
import { generateMaze, searchMaze } from "../lib/maze.mjs";

const initialSettings = { seed: 3106, size: 21, loops: true };
const initialPlayback = { cursor: 0, playing: false };
const maxSeed = 4294967295;

const algorithms = {
  bfs: { label: "BFS", description: "Breadth-first search explores in order of distance from the start." },
  dfs: { label: "DFS", description: "Depth-first search follows one branch before backtracking." },
  astar: { label: "A*", description: "A* prioritizes the lowest cost using Manhattan distance to the goal." },
  fly: { label: "Fly", description: "Fly placeholder. Uses the same search as A*." },
};

const legend = [
  ["start", "Start"], ["goal", "Goal"], ["explored", "Explored"], ["current", "Current"], ["path", "Path"],
];

function MazeBoard({ maze, trace, cursor }) {
  const explored = new Set(trace.expanded.slice(0, cursor));
  const path = new Set(trace.path.slice(0, Math.max(0, cursor - trace.expanded.length)));
  const current = trace.expanded[cursor - 1];

  return (
    <>
      <div
        className="maze-grid"
        style={{ "--size": maze.size }}
        role="img"
        aria-label={`${maze.size} by ${maze.size} maze with the start at top left and the goal at bottom right`}
      >
        {maze.open.map((open, cell) => {
          let state = open ? "passage" : "wall";
          if (explored.has(cell)) state = "explored";
          if (path.has(cell)) state = "path";
          if (cell === current) state = "current";
          if (cell === maze.start) state = "start";
          if (cell === maze.goal) state = "goal";
          return <span key={cell} className={`cell ${state}`} />;
        })}
      </div>
      <ul className="legend" aria-label="Maze legend">
        {legend.map(([state, label]) => (
          <li key={state}><span className={`swatch ${state}`} aria-hidden="true" />{label}</li>
        ))}
      </ul>
    </>
  );
}

export default function MazeLab() {
  const [settings, setSettings] = useState(initialSettings);
  const [seedField, setSeedField] = useState(String(initialSettings.seed));
  const [algorithm, setAlgorithm] = useState("bfs");
  const [speed, setSpeed] = useState(2);
  const [playback, setPlayback] = useState(initialPlayback);

  const maze = useMemo(
    () => generateMaze(settings.size, settings.seed, settings.loops),
    [settings.size, settings.seed, settings.loops],
  );
  const trace = useMemo(() => searchMaze(maze, algorithm), [maze, algorithm]);
  const totalFrames = trace.expanded.length + trace.path.length;
  const { cursor, playing } = playback;
  const complete = cursor === totalFrames;
  const expanded = Math.min(cursor, trace.expanded.length);

  useEffect(() => {
    if (!playing) return;

    const timer = window.setInterval(() => {
      setPlayback((previous) => {
        if (!previous.playing) return previous;
        const next = Math.min(previous.cursor + 1, totalFrames);
        return { cursor: next, playing: next < totalFrames };
      });
    }, 48 / speed);

    return () => window.clearInterval(timer);
  }, [playing, speed, totalFrames]);

  function updateSettings(changes) {
    setSettings((previous) => ({ ...previous, ...changes }));
    setPlayback(initialPlayback);
  }

  function newMaze() {
    let seed = window.crypto.getRandomValues(new Uint32Array(1))[0];
    if (seed === settings.seed) seed = (seed + 1) >>> 0;
    setSeedField(String(seed));
    updateSettings({ seed });
  }

  function loadSeed(event) {
    event.preventDefault();
    const seed = Number(seedField);
    setSeedField(String(seed));
    updateSettings({ seed });
  }

  function togglePlayback() {
    setPlayback({ cursor: complete ? 0 : cursor, playing: !playing });
  }

  function step() {
    setPlayback((previous) => ({ cursor: Math.min(previous.cursor + 1, totalFrames), playing: false }));
  }

  let status = "Ready";
  if (complete) status = trace.path.length ? "Path found" : "No path found";
  else if (playing) status = "Running";
  else if (cursor > 0) status = "Paused";

  let playLabel = "Run search";
  if (playing) playLabel = "Pause";
  else if (complete) playLabel = "Replay";
  else if (cursor > 0) playLabel = "Resume";

  return (
    <div className="lab">
      <section className="panel board-panel" aria-labelledby="maze-heading">
        <div className="panel-heading board-heading">
          <div>
            <h2 id="maze-heading">Maze</h2>
            <p className="board-meta">{maze.size} × {maze.size}<span aria-hidden="true"> / </span>Seed {settings.seed}</p>
          </div>
          <button type="button" className="button new-maze" onClick={newMaze}>New maze</button>
        </div>
        <MazeBoard maze={maze} trace={trace} cursor={cursor} />
      </section>

      <section className="panel control-panel" aria-labelledby="search-heading">
        <div className="panel-heading">
          <h2 id="search-heading">Search</h2>
          <p className="status" role="status" data-complete={complete}>{status}</p>
        </div>

        <fieldset className="algorithm-picker" aria-describedby="algorithm-description">
          <legend className="sr-only">Algorithm</legend>
          {Object.entries(algorithms).map(([value, { label }]) => (
            <label key={value} className="algorithm-option">
              <input
                className="sr-only"
                type="radio"
                name="algorithm"
                value={value}
                checked={algorithm === value}
                onChange={() => {
                  setAlgorithm(value);
                  setPlayback(initialPlayback);
                }}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <p className="algorithm-description" id="algorithm-description">{algorithms[algorithm].description}</p>

        <div className="playback">
          <button type="button" className="button primary" onClick={togglePlayback}>
            <span className={playing ? "pause-icon" : "play-icon"} aria-hidden="true" />
            {playLabel}
          </button>
          <button type="button" className="button" onClick={step} disabled={complete || playing}>Step</button>
          <button type="button" className="button" onClick={() => setPlayback(initialPlayback)} disabled={!playing && cursor === 0}>Reset</button>
        </div>

        <div className="speed-row">
          <label htmlFor="speed">Playback speed</label>
          <select id="speed" value={speed} onChange={(event) => setSpeed(Number(event.target.value))}>
            {[1, 2, 4, 8].map((rate) => <option key={rate} value={rate}>{rate}×</option>)}
          </select>
        </div>

        <dl className="stats">
          <div><dt>Cells explored</dt><dd>{expanded}</dd></div>
          <div><dt>Path length</dt><dd>{complete && trace.path.length ? `${trace.path.length - 1} moves` : "—"}</dd></div>
        </dl>
      </section>

      <section className="panel control-panel settings-panel" aria-labelledby="settings-heading">
        <h2 id="settings-heading">Maze settings</h2>
        <form className="seed-form" onSubmit={loadSeed}>
          <label htmlFor="seed">Seed</label>
          <div className="seed-controls">
            <input
              type="number"
              inputMode="numeric"
              id="seed"
              min="0"
              max={maxSeed}
              required
              value={seedField}
              onChange={(event) => setSeedField(event.target.value)}
            />
            <button type="submit" className="button">Load</button>
          </div>
        </form>

        <div className="maze-options">
          <div className="size-control">
            <label htmlFor="size">Size</label>
            <select id="size" value={settings.size} onChange={(event) => updateSettings({ size: Number(event.target.value) })}>
              {[11, 15, 21].map((size) => <option key={size} value={size}>{size} × {size}</option>)}
            </select>
          </div>
          <label className="loop-option">
            <input type="checkbox" checked={settings.loops} onChange={(event) => updateSettings({ loops: event.target.checked })} />
            Allow loops
          </label>
        </div>
      </section>
    </div>
  );
}
