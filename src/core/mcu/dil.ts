/** Kod Python mu? (Belgede dil etiketi olmasa da anlaşılır) */
export const isPython = (s: string) => !/\bvoid\s+(setup|loop)\s*\(/.test(s) && /^\s*(import\s+\w+\s*($|,|as\b|#)|from\s+[\w.]+\s+import\b|def\s+\w+\s*\(.*\)\s*(->.*)?:|while\s+.+:\s*($|#)|for\s+\w+\s+in\s+.+:|print\s*\((?!.*;\s*$)|class\s+\w+.*:\s*$)/m.test(s)
