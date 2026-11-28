export type LineBucket = "ready" | "waiting" | "blocked" | "noOffer" | "closed";

export type Tone = "error" | "warning" | "info" | "success" | "neutral";

export interface Source {
  label: string;
  href: string;
}

export type Doc = Record<string, unknown>;

export type Row = Record<string, unknown>;

export type Where = Record<string, unknown>;
