#!/usr/bin/env bash
#
# Installs the skills in this repo for Claude Code.
#
# Usage:
#   ./install.sh [options] [skill ...]      (no skill names = all of them)
#
# Options:
#   --copy          Copy the skills instead of linking them. By default each skill is
#                   symlinked, so a `git pull` here updates it straight away.
#   --repo PATH     Install into PATH/.claude/skills (shared with that repo) instead of
#                   ~/.claude/skills (just you). Implies --copy, since a link would point
#                   at your machine only.
#   --list          List the skills in this repo and exit.
#   -h, --help      Show this help.
#
# Extras for code-explainer:
#   --with-stills   Install Python Playwright + Chromium, so Claude Code can check frames.
#   --with-voice [ENGINE]
#                   Install a voiceover engine: piper (default, offline) or edge-tts.
#   --exclude PATH  Add explainers/ to PATH's local git exclude (done automatically with --repo).

set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SOURCE_DIR="$HERE/skills"

COPY=false
REPO=""
EXCLUDE_REPO=""
WITH_STILLS=false
WITH_VOICE=""
WANTED=()
PIPER_VOICE="en_GB-alan-medium"
PIPER_VOICES_DIR="$HOME/.local/share/piper-voices"

say()  { printf '\033[1;34m==>\033[0m %s\n' "$*"; }
ok()   { printf '\033[1;32m ✓\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m !\033[0m %s\n' "$*"; }
die()  { printf '\033[1;31m ✗\033[0m %s\n' "$*" >&2; exit 1; }
usage() { sed -n '3,22p' "$0" | sed 's/^# \{0,1\}//'; exit 0; }

# pip install that works on Ubuntu/Debian's "externally managed" Python too.
pip_install() {
  python3 -m pip install --user --quiet "$@" 2>/dev/null \
    || python3 -m pip install --user --quiet --break-system-packages "$@"
}

all_skills() {
  for d in "$SOURCE_DIR"/*/; do
    [[ -f "$d/SKILL.md" ]] && basename "$d"
  done
}

# ── Parse arguments ──────────────────────────────────────────────────
while [[ $# -gt 0 ]]; do
  case "$1" in
    --copy)        COPY=true; shift ;;
    --repo)        REPO="${2:?--repo needs a path}"; COPY=true; shift 2 ;;
    --exclude)     EXCLUDE_REPO="${2:?--exclude needs a path}"; shift 2 ;;
    --with-stills) WITH_STILLS=true; shift ;;
    --with-voice)
      if [[ "${2:-}" == "piper" || "${2:-}" == "edge-tts" ]]; then WITH_VOICE="$2"; shift 2
      else WITH_VOICE="piper"; shift; fi ;;
    --list)
      for s in $(all_skills); do
        desc="$(sed -n 's/^description: *//p' "$SOURCE_DIR/$s/SKILL.md" | head -n 1)"
        printf '  %-22s %s\n' "$s" "${desc:0:90}"
      done
      exit 0 ;;
    -h|--help)     usage ;;
    -*)            die "Unknown option: $1 (try --help)" ;;
    *)             WANTED+=("$1"); shift ;;
  esac
done

[[ ${#WANTED[@]} -gt 0 ]] || mapfile -t WANTED < <(all_skills)
[[ ${#WANTED[@]} -gt 0 ]] || die "No skills found in $SOURCE_DIR"

if [[ -n "$REPO" ]]; then
  [[ -d "$REPO" ]] || die "Repo folder not found: $REPO"
  REPO="$(cd "$REPO" && pwd)"
  SKILLS_DIR="$REPO/.claude/skills"
  EXCLUDE_REPO="${EXCLUDE_REPO:-$REPO}"
else
  SKILLS_DIR="$HOME/.claude/skills"
fi
mkdir -p "$SKILLS_DIR"
BACKUP_DIR="$HOME/.claude/skill-backups"

# ── Install each skill ───────────────────────────────────────────────
say "Installing into $SKILLS_DIR ($($COPY && echo copies || echo links))"
for skill in "${WANTED[@]}"; do
  src="$SOURCE_DIR/$skill"
  [[ -f "$src/SKILL.md" ]] || die "No skill called '$skill' (try --list)"
  target="$SKILLS_DIR/$skill"

  # Already linked to this repo: nothing to do.
  if ! $COPY && [[ -L "$target" && "$(readlink -f "$target")" == "$(readlink -f "$src")" ]]; then
    ok "$skill (already linked)"
    continue
  fi
  # Anything else in the way gets backed up, outside the skills folder so it isn't loaded twice.
  if [[ -e "$target" || -L "$target" ]]; then
    if [[ -L "$target" ]]; then
      rm "$target"
    else
      mkdir -p "$BACKUP_DIR"
      backup="$BACKUP_DIR/$skill-$(date +%Y%m%d-%H%M%S)"
      mv "$target" "$backup"
      warn "Existing $skill moved to $backup"
    fi
  fi

  if $COPY; then
    # Copy without build leftovers.
    mkdir -p "$target"
    (cd "$src" && tar cf - --exclude=node_modules --exclude=dist --exclude=output .) | (cd "$target" && tar xf -)
  else
    ln -s "$src" "$target"
  fi
  [[ -f "$target/SKILL.md" ]] || die "Install failed for $skill"
  ok "$skill"
done

# ── code-explainer extras ────────────────────────────────────────────
wants_explainer=false
for s in "${WANTED[@]}"; do [[ "$s" == "code-explainer" ]] && wants_explainer=true; done

if [[ -n "$EXCLUDE_REPO" ]] && $wants_explainer; then
  GIT_DIR="$(git -C "$EXCLUDE_REPO" rev-parse --git-dir 2>/dev/null || true)"
  if [[ -z "$GIT_DIR" ]]; then
    warn "$EXCLUDE_REPO isn't a git repo; skipped the git exclude"
  else
    [[ "$GIT_DIR" = /* ]] || GIT_DIR="$EXCLUDE_REPO/$GIT_DIR"
    EXCLUDE_FILE="$GIT_DIR/info/exclude"
    mkdir -p "$(dirname "$EXCLUDE_FILE")"; touch "$EXCLUDE_FILE"
    if grep -qxF 'explainers/' "$EXCLUDE_FILE"; then
      ok "explainers/ already excluded from git in $EXCLUDE_REPO"
    else
      printf '\n# code-explainer animations (local only)\nexplainers/\n' >> "$EXCLUDE_FILE"
      ok "Added explainers/ to $EXCLUDE_FILE"
    fi
  fi
fi

if $wants_explainer; then
  say "Checking code-explainer prerequisites"
  if command -v node >/dev/null 2>&1 && (( $(node -p 'process.versions.node.split(".")[0]') >= 20 )); then
    ok "Node $(node -v)"
  else
    warn "Node 20 or later is needed (e.g. nvm install 22)"
  fi
fi

if $WITH_STILLS; then
  say "Installing Playwright + Chromium for the stills check"
  command -v python3 >/dev/null 2>&1 || die "python3 is needed for --with-stills"
  if pip_install playwright; then
    # --with-deps installs Chromium's system libraries and may ask for your sudo password.
    python3 -m playwright install --with-deps chromium && ok "Playwright ready"
  else
    warn "Couldn't install Playwright; try: sudo apt install python3-pip, then re-run"
  fi
fi

if [[ -n "$WITH_VOICE" ]]; then
  command -v python3 >/dev/null 2>&1 || die "python3 is needed for --with-voice"
  case ":$PATH:" in *":$HOME/.local/bin:"*) ;; *)
    export PATH="$HOME/.local/bin:$PATH"
    warn "Add ~/.local/bin to your PATH (e.g. in ~/.bashrc) so 'piper' / 'edge-tts' are found later" ;;
  esac

  if [[ "$WITH_VOICE" == "piper" ]]; then
    say "Installing Piper (offline voice)"
    if pip_install piper-tts; then
      ok "Piper installed"
      mkdir -p "$PIPER_VOICES_DIR"
      if [[ -f "$PIPER_VOICES_DIR/$PIPER_VOICE.onnx" ]]; then
        ok "Voice $PIPER_VOICE already downloaded"
      else
        say "Downloading voice $PIPER_VOICE (about 60 MB, one-off)"
        if python3 -m piper_tts.download_voices "$PIPER_VOICE" --data-dir "$PIPER_VOICES_DIR" >/dev/null 2>&1 \
          || python3 -m piper.download_voices "$PIPER_VOICE" --data-dir "$PIPER_VOICES_DIR" >/dev/null 2>&1; then
          ok "Voice saved to $PIPER_VOICES_DIR"
        else
          warn "Couldn't download the voice now; 'npm run voice' will try again on first use"
        fi
      fi
    else
      warn "Couldn't install piper-tts; try: sudo apt install python3-pip, then re-run"
    fi
  else
    say "Installing edge-tts (online Microsoft voices)"
    pip_install edge-tts && ok "edge-tts installed" || warn "Couldn't install edge-tts"
    if command -v ffmpeg >/dev/null 2>&1; then
      ok "ffmpeg found"
    else
      say "Installing ffmpeg (may ask for your sudo password)"
      sudo apt-get install -y ffmpeg >/dev/null && ok "ffmpeg installed" || warn "Install it yourself: sudo apt install ffmpeg"
    fi
    warn "To use it, set \"engine\": \"edge-tts\" in explainers/voice.config.json"
  fi
fi

echo
say "Done. Reload VS Code (Command Palette → 'Developer: Reload Window') so Claude Code picks up the skills."
$COPY || echo "   They're linked to this folder, so 'git pull' here updates them."
