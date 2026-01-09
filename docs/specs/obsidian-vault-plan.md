# Obsidian Vault Specification & Implementation Plan

## Goal

Set up this Obsidian vault so Claude Code can reliably create and maintain:

- Obsidian Markdown notes (.md) with wikilinks, embeds, callouts, and properties/frontmatter
- Obsidian Bases (.base) for database-style views
- JSON Canvas (.canvas) for visual maps

## Context

We installed the Obsidian plugin/skills for Claude Code (obsidian-skills). Now we need team conventions and guardrails.

## Requirements

### 1. Root Configuration (CLAUDE.md)

Create a `CLAUDE.md` at the vault root that defines:

- **Folder structure & naming conventions:** Clear hierarchy.
- **Frontmatter schema:** Required keys and allowed values.
- **Wikilink & tagging conventions:** Standardized linking.
- **Update Rules:** Avoid breaking links, preserve IDs when updating existing notes.
- **Media Policy:** Do not modify binary attachments.

### 2. Templates Structure

Create a `Templates/` folder containing these 4 core templates:

- **Meeting Note**
- **Project Brief**
- **Research Note**
- **Decision Log**
  _Constraint:_ Each must include frontmatter and a consistent section structure.

### 3. Database Views (Obsidian Bases)

Design 2 example Bases (.base):

- **Projects Dashboard:** Columns for status, owner, due date, priority.
- **Action Items Tracker:** Columns for owner, due date, source note link.
  _Requirement:_ Provide YAML skeletons mapping to frontmatter fields.

### 4. Visual Mapping (Canvas)

Plan 1 example Canvas:

- **Project Discovery Workflow:** Nodes, links, grouping strategy.
- Define node types and naming rules.

## Constraints

- Keep everything compatible with standard Obsidian.
- Use plain text files only.
- Do not delete or rename existing files unless explicitly instructed.
- Prefer incremental edits.
