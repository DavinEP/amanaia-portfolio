import sanitizeHtml from "sanitize-html";

export type SanitizeResult = {
  html: string;
  stripped: boolean;
  plain: string;
  empty: boolean;
};

function escapeText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function decodeBasic(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

function plainFromHtml(html: string): string {
  return decodeBasic(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|h2|h3|li)>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/\s+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim(),
  );
}

function wrapPlain(input: string): string {
  const blocks = input
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  if (blocks.length === 0) return "";
  return blocks
    .map((block) => `<p>${escapeText(block).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "h2", "h3", "ul", "ol", "li", "a", "strong", "em", "br"],
  allowedAttributes: {
    a: ["href", "rel", "target"],
  },
  allowedSchemes: ["https"],
  allowProtocolRelative: false,
  disallowedTagsMode: "discard",
  transformTags: {
    b: "strong",
    i: "em",
    a: (tagName, attribs) => ({
      tagName: "a",
      attribs: {
        href: attribs.href ?? "",
        rel: "noopener noreferrer",
        target: "_blank",
      },
    }),
  },
};

function hadDisallowed(source: string): boolean {
  return (
    /<!--/.test(source) ||
    /on[a-z]+\s*=/i.test(source) ||
    /javascript:/i.test(source) ||
    /<(script|iframe|form|style|object|embed|img|svg)\b/i.test(source) ||
    /style\s*=/i.test(source)
  );
}

export function sanitizeRichText(input: string, maxLen: number): SanitizeResult {
  const source = input ?? "";
  if (!source.trim()) {
    return { html: "", stripped: false, plain: "", empty: true };
  }
  if (!/<[a-zA-Z/!]/.test(source)) {
    const html = wrapPlain(source.slice(0, maxLen));
    const plain = plainFromHtml(html);
    return { html, stripped: false, plain, empty: !plain };
  }

  const html = sanitizeHtml(source, OPTIONS);
  const plain = plainFromHtml(html);
  const stripped = hadDisallowed(source);
  return { html, stripped, plain, empty: !plain.trim() };
}

export function escapeHtml(value: string): string {
  return escapeText(value ?? "");
}

export function clip(value: string, max: number): string {
  if (value.length <= max) return value;
  return value.slice(0, max).trimEnd();
}
