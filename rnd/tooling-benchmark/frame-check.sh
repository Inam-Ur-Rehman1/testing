#!/usr/bin/env bash
# The exact frame-check command CI runs (and its negative control runs): fails when verify_frames.py fails, even
# though its output is piped into tee for the run summary. Usage: bash rnd/tooling-benchmark/frame-check.sh <dir>
set -euo pipefail
python3 -W ignore "$(dirname "$0")/verify_frames.py" "$1" | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"
