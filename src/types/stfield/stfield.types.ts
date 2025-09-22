export type StringRule =
  | { type: "lowercase"; message?: string }
  | { type: "uppercase"; message?: string }
  | { type: "nospaces"; message?: string }
  | { type: "number"; message?: string }
  | { type: "specialchar"; message?: string }
  | { type: "domains"; value: string[]; message?: string }
  | { type: "min"; value: number; message?: string }
  | { type: "max"; value: number; message?: string }
  | { type: "regex"; value: RegExp; message?: string };