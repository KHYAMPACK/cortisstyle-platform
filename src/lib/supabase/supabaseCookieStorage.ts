/** Cross-subdomain Supabase session storage on `.cortisstyle.com` (production). */

const COOKIE_DOMAIN = ".cortisstyle.com";

/**
 * Browsers drop a cookie over ~4 KB without any error, and a Supabase session
 * (two JWTs + the user object, URL-encoded) is often bigger. A large session is
 * split into `<key>.0`, `<key>.1`, … cookies of at most this many characters.
 */
const MAX_COOKIE_VALUE_CHARS = 3_000;
/** Past this the session goes to localStorage only (and stale cookies are cleared). */
const MAX_COOKIE_CHUNKS = 6;

function isSecureCookieContext(): boolean {
  return typeof window !== "undefined" && window.location.protocol === "https:";
}

function resolveCookieDomain(): string | undefined {
  if (typeof window === "undefined") return undefined;

  const host = window.location.hostname;

  if (host === "localhost" || host === "127.0.0.1") {
    return undefined;
  }

  if (host.endsWith("cortisstyle.com")) {
    return COOKIE_DOMAIN;
  }

  return undefined;
}

/** The cookie's value as stored (still URL-encoded), or null. */
function readRawCookie(name: string): string | null {
  if (typeof document === "undefined") return null;

  const prefix = `${encodeURIComponent(name)}=`;
  const parts = document.cookie.split(";");

  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return trimmed.slice(prefix.length);
    }
  }

  return null;
}

function writeRawCookie(name: string, encoded: string, maxAgeSeconds: number): void {
  if (typeof document === "undefined") return;

  const domain = resolveCookieDomain();
  const secure = isSecureCookieContext();
  const chunks: string[] = [
    `${encodeURIComponent(name)}=${encoded}`,
    "path=/",
    `max-age=${maxAgeSeconds}`,
    "SameSite=Lax",
  ];

  if (domain) {
    chunks.push(`domain=${domain}`);
  }

  if (secure) {
    chunks.push("Secure");
  }

  document.cookie = chunks.join("; ");
}

function deleteCookie(name: string): void {
  writeRawCookie(name, "", 0);
}

function chunkName(key: string, index: number): string {
  return `${key}.${index}`;
}

function deleteChunks(key: string, fromIndex = 0): void {
  for (let i = fromIndex; i < MAX_COOKIE_CHUNKS + 4; i += 1) {
    if (readRawCookie(chunkName(key, i)) === null) break;
    deleteCookie(chunkName(key, i));
  }
}

/** Split an encoded value without cutting a `%XX` escape in half. */
function splitEncoded(encoded: string): string[] {
  const parts: string[] = [];
  let start = 0;
  while (start < encoded.length) {
    let end = Math.min(start + MAX_COOKIE_VALUE_CHARS, encoded.length);
    const percent = encoded.lastIndexOf("%", end - 1);
    if (percent >= start && percent > end - 3 && end < encoded.length) {
      end = percent;
    }
    parts.push(encoded.slice(start, end));
    start = end;
  }
  return parts;
}

function safeDecode(encoded: string): string | null {
  try {
    return decodeURIComponent(encoded);
  } catch {
    return null;
  }
}

function readCookieValue(key: string): string | null {
  const single = readRawCookie(key);
  if (single !== null) return safeDecode(single);

  const parts: string[] = [];
  for (let i = 0; i < MAX_COOKIE_CHUNKS; i += 1) {
    const part = readRawCookie(chunkName(key, i));
    if (part === null) break;
    parts.push(part);
  }
  return parts.length ? safeDecode(parts.join("")) : null;
}

function writeCookieValue(key: string, value: string): void {
  const maxAge = 60 * 60 * 24 * 400;
  const encoded = encodeURIComponent(value);

  if (encoded.length <= MAX_COOKIE_VALUE_CHARS) {
    writeRawCookie(key, encoded, maxAge);
    deleteChunks(key);
    return;
  }

  // Never leave an older single cookie behind: getItem would prefer it.
  deleteCookie(key);

  const parts = splitEncoded(encoded);
  if (parts.length > MAX_COOKIE_CHUNKS) {
    deleteChunks(key);
    return;
  }

  parts.forEach((part, index) => {
    writeRawCookie(chunkName(key, index), part, maxAge);
  });
  deleteChunks(key, parts.length);
}

/** Supabase-compatible storage adapter shared by cortisstyle.com + studio.cortisstyle.com */
export function createSharedAuthStorage(): {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
} {
  return {
    getItem(key: string) {
      const fromCookie = readCookieValue(key);
      if (fromCookie !== null) return fromCookie;

      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    setItem(key: string, value: string) {
      if (resolveCookieDomain()) {
        writeCookieValue(key, value);
      }

      try {
        localStorage.setItem(key, value);
      } catch {
        // localStorage may be unavailable in private mode
      }
    },
    removeItem(key: string) {
      deleteCookie(key);
      deleteChunks(key);

      try {
        localStorage.removeItem(key);
      } catch {
        // ignore
      }
    },
  };
}
