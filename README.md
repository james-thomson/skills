# Skills

My skills for Claude Code (and Claude), kept in one place.

| Skill | What it does |
|---|---|
| [code-explainer](skills/code-explainer/SKILL.md) | Turns a PR or piece of code into a short 3Blue1Brown-style animated explainer, with optional voiceover. Built on [Canvas Commons](https://github.com/canvas-commons/canvas-commons). |

## Install

In WSL (or any Linux/macOS shell):

```bash
git clone https://github.com/james-thomson/skills.git ~/skills
cd ~/skills
./install.sh                              # all skills, linked into ~/.claude/skills
./install.sh code-explainer --with-voice  # one skill, plus its voiceover engine
```

Then reload VS Code so Claude Code picks them up.

Skills are **symlinked** by default, so `git pull` updates them straight away. Other options:

- `--copy` copies instead of linking (use this if a symlinked skill isn't picked up).
- `--repo ~/code/some-repo` installs into that repo's `.claude/skills/` so everyone working on it gets
  the skill. This copies rather than links.
- `--list` shows the skills available.
- code-explainer extras: `--with-voice [piper|edge-tts]`, `--with-stills`, `--exclude PATH`.
  See `./install.sh --help`.

## Adding a skill

1. Make a folder under `skills/` named after the skill, e.g. `skills/pr-review/`.
2. Put a `SKILL.md` in it with front matter:

   ```markdown
   ---
   name: pr-review
   description: One sentence on what it does and when Claude should use it.
   ---

   Instructions…
   ```

3. Add any supporting files (templates, scripts, references) alongside it.
4. Add a row to the table above, commit, and run `./install.sh pr-review`.

The `description` matters most: it's what Claude reads to decide when to use the skill.

## Layout

```
install.sh                 installs skills into Claude Code
skills/
  code-explainer/
    SKILL.md               the instructions Claude follows
    template/              the Canvas Commons project and component kit it copies into a repo
```
