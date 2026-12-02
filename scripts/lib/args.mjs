/**
 * Minimal CLI parsing shared by scripts: `--flag` becomes true, `--key=value` a string.
 * Positional arguments are collected in `_`.
 */
export function parseArgs(argv = process.argv.slice(2)) {
  const args = { _: [] };
  for (const raw of argv) {
    if (!raw.startsWith("--")) {
      args._.push(raw);
      continue;
    }
    const body = raw.slice(2);
    const eq = body.indexOf("=");
    if (eq === -1) args[toCamel(body)] = true;
    else args[toCamel(body.slice(0, eq))] = body.slice(eq + 1);
  }
  return args;
}

function toCamel(name) {
  return name.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

/** Parses "2023", "2023-2025" or "2023,2025" into a sorted list of years. */
export function parseYears(value, { min = 1950, max = 2100 } = {}) {
  if (value === undefined || value === true || value === "") return null;
  const years = new Set();
  for (const part of String(value).split(",")) {
    const [from, to = from] = part.split("-").map((s) => Number.parseInt(s.trim(), 10));
    if (!Number.isInteger(from) || !Number.isInteger(to) || from > to) {
      throw new Error(`Invalid year range: ${part}`);
    }
    for (let y = from; y <= to; y += 1) {
      if (y < min || y > max) throw new Error(`Year out of range ${min}-${max}: ${y}`);
      years.add(y);
    }
  }
  return [...years].sort((a, b) => a - b);
}

export function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name} in environment`);
  return value;
}
