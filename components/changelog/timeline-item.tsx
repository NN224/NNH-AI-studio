"use client";

import type { ChangelogEntry } from "@/config/changelog";

interface TimelineItemProps {
  entry: ChangelogEntry;
  index: number;
  isLast: boolean;
}

export function TimelineItem({ entry, index, isLast }: TimelineItemProps) {
  const stats = {
    new: entry.changes.filter((c) => c.type === "new").length,
    improved: entry.changes.filter((c) => c.type === "improved").length,
    fix: entry.changes.filter((c) => c.type === "fix").length,
  };

  return (
    <>
      {/* Terminal Window for Latest Version */}
      {entry.isCurrent && index === 0 && (
        <div className="terminal-window mb-10">
          <div className="terminal-header">
            <span className="terminal-dot red"></span>
            <span className="terminal-dot yellow"></span>
            <span className="terminal-dot green"></span>
            <span className="terminal-title">changelog — nnh-ai-studio</span>
          </div>
          <div className="terminal-body">
            <div className="command-line">
              <span className="prompt">❯</span>
              <span className="command">nnh changelog --latest</span>
            </div>
            <div className="output">
              <pre className="ascii-logo">
                {` _   _ _   _ _   _    _    ___   ____  _             _ _       
| \\ | | \\ | | | | |  / \\  |_ _| / ___|| |_ _   _  __| (_) ___  
|  \\| |  \\| | |_| | / _ \\  | |  \\___ \\| __| | | |/ _\` | |/ _ \\ 
| |\\  | |\\  |  _  |/ ___ \\ | |   ___) | |_| |_| | (_| | | (_) |
|_| \\_|_| \\_|_| |_/_/   \\_\\___| |____/ \\__|\\__,_|\\__,_|_|\\___/ `}
              </pre>
              <p className="info-line">
                Version: <span>{entry.version}</span>
              </p>
              <p className="info-line">
                Codename: <span>{entry.codename}</span>
              </p>
              <p className="info-line">
                Released: <span>{entry.date}</span>
              </p>
              <p className="info-line">
                Status: <span style={{ color: "#00ff88" }}>● Current</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Version Block */}
      <div className="version-block">
        <div className="version-header">
          <span className="version-tag">{entry.version}</span>
          <span className="version-codename"># {entry.codename}</span>
          {entry.isCurrent && (
            <span className="current-indicator">Current</span>
          )}
          <span className="version-date">{entry.date}</span>
        </div>

        <div className="changes-table">
          {entry.changes.map((change, changeIndex) => (
            <div key={changeIndex} className="change-row">
              <div className={`change-type ${change.type}`}>
                <span className="type-icon"></span>
                <span>
                  {change.type === "new" && "feat"}
                  {change.type === "improved" && "improve"}
                  {change.type === "fix" && "fix"}
                  {change.type === "breaking" && "breaking"}
                </span>
              </div>
              <div className="change-content">
                <h4>{change.title}</h4>
                {change.description && <p>{change.description}</p>}
              </div>
            </div>
          ))}
        </div>

        <div className="summary-stats">
          {stats.new > 0 && (
            <div className="stat-item new">
              <span className="count">{stats.new}</span>
              <span>new {stats.new === 1 ? "feature" : "features"}</span>
            </div>
          )}
          {stats.improved > 0 && (
            <div className="stat-item improved">
              <span className="count">{stats.improved}</span>
              <span>improvement{stats.improved > 1 ? "s" : ""}</span>
            </div>
          )}
          {stats.fix > 0 && (
            <div className="stat-item fix">
              <span className="count">{stats.fix}</span>
              <span>bug {stats.fix === 1 ? "fix" : "fixes"}</span>
            </div>
          )}
        </div>
      </div>

      {!isLast && <hr className="divider" />}
    </>
  );
}
