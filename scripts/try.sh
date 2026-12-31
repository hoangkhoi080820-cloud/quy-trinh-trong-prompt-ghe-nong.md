#!/bin/bash
# Thử nhiều bộ hằng số song song: scripts/try.sh "a=1 b=2" "a=2"
for X in "$@"; do ( o=$(npx tsx scripts/probe3.ts $X; npx tsx scripts/probe2.ts $X | head -2; npx tsx scripts/probe.ts ${N:-60} $X | tr -d '\n' | cut -c1-440); echo "== $X
$o" ) & done; wait
