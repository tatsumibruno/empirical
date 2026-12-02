#!/usr/bin/env bash
# Grader validation: reference implementation of the hidden spec.
node "$(dirname "$0")/../acceptance/reference.js" "$1"
