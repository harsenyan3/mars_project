/** Thrown when server environment variables are missing; `missing` names every one. */
export class MissingEnvError extends Error {
  readonly missing: string[];
  constructor(missing: string[]) {
    super(`Missing environment variable${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}`);
    this.name = 'MissingEnvError';
    this.missing = missing;
  }
}

/** Reads the named environment variables, or throws MissingEnvError listing every absent one. */
export function requireEnv<K extends string>(...names: K[]): Record<K, string> {
  const values = {} as Record<K, string>;
  const missing: string[] = [];
  for (const name of names) {
    const value = process.env[name];
    if (value) values[name] = value;
    else missing.push(name);
  }
  if (missing.length) throw new MissingEnvError(missing);
  return values;
}
