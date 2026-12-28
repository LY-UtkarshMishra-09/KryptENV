"use strict";

const {
  SECRET_PATTERNS,
  ENTROPY_ASSIGNMENT_SOURCE,
  PLACEHOLDER_TOKENS,
} = require("./patterns");

function shannonEntropy(value) {
  if (!value) return 0;
  const counts = new Map();
  for (const ch of value) {
    counts.set(ch, (counts.get(ch) || 0) + 1);
  }
  let entropy = 0;
  for (const count of counts.values()) {
    const p = count / value.length;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

function isPlaceholder(value) {
  const lower = value.toLowerCase();
  return PLACEHOLDER_TOKENS.some((token) => lower.includes(token));
}

function computeLineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 10) starts.push(i + 1);
  }
  return starts;
}

function indexToPos(lineStarts, index) {
  let low = 0;
  let high = lineStarts.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (lineStarts[mid] <= index) low = mid + 1;
    else high = mid - 1;
  }
  const line = Math.max(0, high);
  return { line, character: index - lineStarts[line] };
}

function lineHasIgnore(text, lineStarts, line) {
  const start = lineStarts[line];
  const end = line + 1 < lineStarts.length ? lineStarts[line + 1] : text.length;
  return text.slice(start, end).includes("kryptenv-ignore");
}

function hasOverlap(ranges, start, end) {
  return ranges.some((r) => start < r.end && end > r.start);
}

function compileCustomPatterns(customPatterns) {
  const patterns = [];
  const invalidPatterns = [];
  if (!Array.isArray(customPatterns)) {
    return { patterns, invalidPatterns };
  }
  for (const raw of customPatterns) {
    if (typeof raw !== "string" || !raw.trim()) continue;
    try {
      patterns.push({
        name: "Custom Secret Pattern",
        defaultKey: "CUSTOM_SECRET",
        regex: new RegExp(raw, "g"),
      });
    } catch {
      invalidPatterns.push(raw);
    }
  }
  return { patterns, invalidPatterns };
}

function scanText(text, options = {}) {
  const entropyThreshold =
    typeof options.entropyThreshold === "number" ? options.entropyThreshold : 3.8;
  const { patterns: customPatterns, invalidPatterns } = compileCustomPatterns(
    options.customPatterns
  );

  const lineStarts = computeLineStarts(text);
  const findings = [];
  const matchedRanges = [];

  const runRule = (regex, label, defaultKey, severity) => {
    regex.lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      if (match[0].length === 0) {
        regex.lastIndex++;
        continue;
      }
      const start = match.index;
      const end = start + match[0].length;
      const startPos = indexToPos(lineStarts, start);
      if (lineHasIgnore(text, lineStarts, startPos.line)) continue;
      if (hasOverlap(matchedRanges, start, end)) continue;

      const endPos = indexToPos(lineStarts, end);
      matchedRanges.push({ start, end });
      findings.push({
        start,
        end,
        line: startPos.line,
        column: startPos.character,
        endLine: endPos.line,
        endColumn: endPos.character,
        value: match[0],
        label,
        defaultKey,
        severity,
      });
    }
  };

  for (const rule of SECRET_PATTERNS) {
    runRule(new RegExp(rule.source, "g"), rule.name, rule.defaultKey, "error");
  }
  for (const rule of customPatterns) {
    runRule(rule.regex, rule.name, rule.defaultKey, "error");
  }

  const entropyRegex = new RegExp(ENTROPY_ASSIGNMENT_SOURCE, "gi");
  let match;
  while ((match = entropyRegex.exec(text)) !== null) {
    const value = match[3];
    const valueStart = match.index + match[0].length - 1 - value.length;
    const valueEnd = valueStart + value.length;
    const startPos = indexToPos(lineStarts, valueStart);

    if (lineHasIgnore(text, lineStarts, startPos.line)) continue;
    if (hasOverlap(matchedRanges, valueStart, valueEnd)) continue;
    if (isPlaceholder(value)) continue;

    const entropy = shannonEntropy(value);
    if (entropy < entropyThreshold) continue;

    const endPos = indexToPos(lineStarts, valueEnd);
    matchedRanges.push({ start: valueStart, end: valueEnd });
    findings.push({
      start: valueStart,
      end: valueEnd,
      line: startPos.line,
      column: startPos.character,
      endLine: endPos.line,
      endColumn: endPos.character,
      value,
      label: `High-entropy secret (${entropy.toFixed(2)})`,
      defaultKey: "SECRET_KEY",
      severity: "warning",
    });
  }

  return { findings, invalidPatterns };
}

module.exports = {
  shannonEntropy,
  isPlaceholder,
  compileCustomPatterns,
  scanText,
};