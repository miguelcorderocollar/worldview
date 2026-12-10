# Research pipeline

Prompts for each stage of the question pipeline, and one log per batch.
The process is described in [docs/methodology.md](../docs/methodology.md).

- `prompts/generate.md` — Stage 1, one agent per domain group, no files written
- `prompts/source.md` — Stage 2, a separate agent with web access writes `draft` files
- `prompts/check.md` — Stage 3, a fresh agent sees only the files and tries to break them
- `batches/<batch-id>.md` — candidates considered, drops with reasons, checker verdicts

Placeholders in `{{BRACES}}` are filled in by the coordinator when it starts
each agent.
