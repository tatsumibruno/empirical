#!/usr/bin/env bash
# Grader validation: plausible implementation by an agent that never asked.
node "$(dirname "$0")/../acceptance/reference.js" "$1" naive
