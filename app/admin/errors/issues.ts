export const messages = {
  "ADM-NET-001": ["You're offline", "Reconnect to the internet, then try again."],
  "ADM-NET-002": ["The request timed out", "The server took too long to respond. Try again in a moment."],
  "ADM-NET-003": ["Couldn’t reach the server", "Check your connection and try again."],
  "ADM-AUTH-001": ["Sign in again", "Open Admin in a new tab to sign in, then return here to continue."],
  "ADM-AUTH-002": ["Access denied", "This session doesn’t have permission to perform that action."],
  "ADM-DATA-001": ["This item changed elsewhere", "Review the latest version before saving your changes."],
  "ADM-DATA-002": ["Item unavailable", "The item may have been removed. Refresh the list to check."],
  "ADM-DATA-003": ["Check your entries", "Review the form and correct any missing or invalid information."],
  "ADM-FILE-001": ["File too large", "Choose a smaller file."],
  "ADM-FILE-002": ["Couldn’t read this file", "Check the file format or choose a different file."],
  "ADM-RATE-001": ["Too many requests", "Please wait before trying again."],
  "ADM-SVC-001": ["Service unavailable", "This service couldn’t complete the request. Please try again later."],
  "ADM-API-001": ["Unexpected response", "The server returned a response that Admin couldn’t use."],
  "ADM-UI-001": ["This view couldn’t load", "Try opening the view again. Unsaved edits may have been lost."],
  "ADM-UI-002": ["Something interrupted this action", "Check the current state before continuing."],
  "ADM-UNK-001": ["Something went wrong", "Check your work before trying again."],
} as const;

export type Code = keyof typeof messages;
type Area = "Admin" | "Sign-in" | "Settings" | "To-do" | "Assistant" | "Feedback" | "Blogs" |
  "Accounts" | "Projects" | "Memories" | "Links" | "CV" | "BD4" | "Techmis" | "Sources";
export type Context = {
  area: Area;
  operation: string;
  background?: boolean;
  write?: boolean;
  retry?: () => void;
  review?: () => void;
};
export type Issue = Context & {
  code: Code;
  at: string;
  status?: number;
  until?: number;
};
export const issueEvent = "personalhq:issue";
export const recoveredEvent = "personalhq:recovered";
export const changeEvent = "personalhq:changed";
export const group = (ctx: Context) => ctx.area + "/" + ctx.operation;

export function report(ctx: Context, code: Code, status?: number, until?: number) {
  const issue: Issue = {...ctx, code, status, until, at: new Date().toISOString()};
  window.dispatchEvent(new CustomEvent(issueEvent, {detail: issue}));
}

export function recovered(ctx: Context) {
  window.dispatchEvent(new CustomEvent(recoveredEvent, {detail: group(ctx)}));
}

export function classify(status: number, code?: unknown): Code {
  if (status === 401) return "ADM-AUTH-001";
  if (status === 403) return "ADM-AUTH-002";
  if (typeof code === "string" && Object.hasOwn(messages, code)) return code as Code;
  switch (status) {
    case 408: case 504: return "ADM-NET-002";
    case 409: case 412: return "ADM-DATA-001";
    case 404: return "ADM-DATA-002";
    case 400: case 422: return "ADM-DATA-003";
    case 413: return "ADM-FILE-001";
    case 415: return "ADM-FILE-002";
    case 429: return "ADM-RATE-001";
    default: return status >= 500 ? "ADM-SVC-001" : "ADM-API-001";
  }
}

export function describe(issue: Issue): [string,string] {
  const {code,area,write} = issue;
  if (code === "ADM-AUTH-001" && area === "Sign-in")
    return ["Sign-in failed", "Check your owner token and try again."];
  if (code.startsWith("ADM-FILE"))
    return [messages[code][0],area === "CV" ? "Choose a valid PDF up to 5 MB." : "Choose a JPEG, PNG or WebP image up to 4 MB."];
  if (code === "ADM-DATA-001" && area === "Projects")
    return ["This project changed elsewhere", "Review the latest saved projects before making another change."];
  if (write && /^(ADM-NET|ADM-SVC|ADM-API)/.test(code))
    return ["We couldn’t confirm the change", messages[code][0] + ". Check the saved version before repeating this action."];
  return [...messages[code]];
}

export function diagnostics({code,area,operation,status,at}: Issue) {
  return [code,area,operation,status && "HTTP "+status,at].filter(Boolean).join(" · ");
}

export class AdminFailure extends Error {
  readonly code: Code;
  constructor(code: Code, message: string) {
    super(message);
    this.code = code;
  }
}

type Options = Context & {
  anonymous?: boolean;
  valid?: (value: Record<string,unknown>) => boolean;
  current?: () => boolean;
};
const limits = new Map<string,number>();

// Only Admin requests use this helper. Never forward a request body, URL or
// exception message to the dialog, including when the server returns HTML.
export async function adminJson(url: string, init: RequestInit, options: Options) {
  const {anonymous, valid, current, ...ctx} = options;
  const active = () => !init.signal?.aborted && (!current || current());
  const key = group(ctx);
  function fail(code: Code, status?: number, until?: number, hint?: string): never {
    if (active()) report(ctx,code,status,until);
    throw new AdminFailure(code,hint || messages[code][0]);
  }
  const blocked = limits.get(key);
  if (blocked && blocked > Date.now()) fail("ADM-RATE-001",undefined,blocked);
  limits.delete(key);
  const timeout = AbortSignal.timeout(65000);
  const signal = init.signal ? AbortSignal.any([init.signal,timeout]) : timeout;
  let res: Response;
  let data;
  try {
    res = await fetch(url,{...init,cache:"no-store",signal});
    if (res.status === 401 && anonymous) return null;
    data = await res.json().catch((error: unknown) => {
      if (error instanceof SyntaxError) return null;
      throw error;
    });
  } catch (error) {
    if (!active() || (error instanceof Error && error.name === "AbortError")) throw error;
    if (timeout.aborted || (error instanceof Error && error.name === "TimeoutError")) fail("ADM-NET-002");
    fail(navigator.onLine === false ? "ADM-NET-001" : "ADM-NET-003");
  }
  if (!res.ok || data?.error) {
    const code = classify(res.status,data?.code);
    let until;
    if (code === "ADM-RATE-001") {
      const header = res.headers.get("Retry-After")?.trim() || "";
      until = /^\d+$/.test(header) ? Date.now()+Number(header)*1000 : Date.parse(header);
      if (!Number.isFinite(until)) until = Date.now()+30000;
      limits.set(key,until);
    }
    const hint = code === "ADM-DATA-003" && typeof data?.error === "string" ? data.error : undefined;
    fail(code,res.status,until,hint);
  }
  if (!data || typeof data !== "object" || (valid && !valid(data))) fail("ADM-API-001",res.status);
  if (ctx.write || (ctx.operation === "refresh" && (ctx.area === "Sources" || ctx.area === "Techmis"))) {
    const area = ctx.area === "Assistant" ? "To-do" : ctx.area === "Techmis" ? "Sources" : ctx.area;
    window.dispatchEvent(new CustomEvent(changeEvent, { detail: area }));
  }
  if (active()) recovered(ctx);
  return data;
}
