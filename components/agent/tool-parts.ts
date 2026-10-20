/**
 * Normalises tool parts from chat messages into one shape for rendering.
 *
 * AI SDK v6 streams tool parts as `tool-<toolName>` (or `dynamic-tool`) with
 * states input-streaming / input-available / output-available / output-error.
 * Chats persisted before the upgrade still carry the legacy `tool-invocation`
 * part. Reading only the legacy shape hid every tool card, including the
 * Approve / Reject cards the assistant tells the user to press.
 */

export interface ToolCallResolution {
  status: "approved" | "rejected";
  detail?: string;
}

export interface NormalizedToolInvocation {
  toolInvocationId: string;
  toolName: string;
  args: Record<string, unknown>;
  state: "pending" | "result" | "error";
  result?: unknown;
  resolution?: ToolCallResolution;
}

/** Any message part; only `type` is guaranteed. */
type RawPart = { readonly type: string };

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function parseResolution(value: unknown): ToolCallResolution | undefined {
  if (value !== null && typeof value === "object") {
    const candidate = value as Record<string, unknown>;
    if (candidate.status === "approved" || candidate.status === "rejected") {
      return {
        status: candidate.status,
        ...(typeof candidate.detail === "string"
          ? { detail: candidate.detail }
          : {}),
      };
    }
  }
  return undefined;
}

function fromV6Part(
  rawPart: RawPart,
  toolName: string,
): NormalizedToolInvocation {
  const part = rawPart as Record<string, unknown>;
  const state = asString(part.state);
  const resolution = parseResolution(part.resolution);
  const base = {
    toolInvocationId: asString(part.toolCallId),
    toolName,
    args: asRecord(part.input),
    ...(resolution ? { resolution } : {}),
  };
  if (state === "output-available") {
    return { ...base, state: "result", result: part.output };
  }
  if (state === "output-error" || state === "output-denied") {
    return { ...base, state: "error", result: part.errorText };
  }
  return { ...base, state: "pending" };
}

export function normalizeToolPart<T extends RawPart>(
  part: T,
): NormalizedToolInvocation | null {
  if (part.type === "tool-invocation") {
    const fields = part as Record<string, unknown>;
    const legacy = asRecord(fields.toolInvocation ?? fields);
    const state = asString(legacy.state);
    const resolution = parseResolution(legacy.resolution ?? fields.resolution);

    return {
      toolInvocationId: asString(legacy.toolInvocationId ?? legacy.toolCallId),
      toolName: asString(legacy.toolName),
      args: asRecord(legacy.args),
      state:
        state === "result" ? "result" : state === "error" ? "error" : "pending",
      result: legacy.result,
      ...(resolution ? { resolution } : {}),
    };
  }
  if (part.type === "dynamic-tool") {
    return fromV6Part(
      part,
      asString((part as Record<string, unknown>).toolName),
    );
  }
  if (part.type.startsWith("tool-")) {
    return fromV6Part(part, part.type.slice("tool-".length));
  }
  return null;
}
