<!-- Fixes #<issue>, when this PR comes from an issue. -->

<!-- spec:start -->

## Task

<!-- What to build: context, Type, Scope, Acceptance criteria, Evidence, Test plan, Out of scope
     and the base commit. issue.sh writes it; the worker only ticks its checkboxes. -->
<!-- spec:end -->

## Summary

<!-- One or two sentences: what changed and why, in terms of the Task. -->

## Changes

-

## Evidence

<!-- What the Task's Evidence section asks for, before (base commit) and after (this branch).
     screenshots / video: one row per screen or flow, images from .claude/issue-agent/evidence.sh.
     tests: one row per acceptance criterion: test name, file:line, ❌ before / ✅ after.
     output: the same command before and after, in code blocks. -->

| Shows | Before | After |
| ----- | ------ | ----- |
|       |        |       |

## How it was checked

| Command         | Result |
| --------------- | ------ |
| `bun run check` |        |

## Risk and rollback

<!-- What could break, and how to undo it. "Low: docs only" is a fine answer. -->

## Out of scope and follow-ups

<!-- What this PR deliberately leaves alone, and any follow-up work. -->

## Preview

<!-- preview:start -->
<!-- .claude/issue-agent/preview.sh <pr number> replaces this with a live GitHub Pages link. -->
<!-- preview:end -->

## Review guide

<!-- For the reviewer: what to focus on for this change, and where in the diff. The author
     leaves the checklist unticked; the reviewer ticks it. -->

**Focus:**

- [ ] It does what the Task asks, and every ticked acceptance criterion really holds
- [ ] The evidence shows each acceptance criterion holding, and "before" is really the base commit
- [ ] Nothing outside the Task's scope changed
- [ ] The commands under "How it was checked" pass on this branch
- [ ] Commits read `<type>(<scope>): <summary> (#n)` with `Why`, `What` and `Checked`
