/**
 * Normalises tool parts from chat messages into one shape for rendering.
 *
 * AI SDK v6 streams tool parts as `tool-<toolName>` (or `dynamic-tool`) with
 * states input-streaming / input-available / output-available / output-error.
 * Chats persisted before the upgrade still carry the legacy `tool-invocation`
 * part. Reading only the legacy shape hid every tool card, including the
 * Approve / Reject cards the assistant tells the user to press.
 */

import { getReplyApprovalPayload } from "./tool-result-renderer";

export interface ToolCallResolution {
  status: "approved" | "rejected";
  detail?: string;
}

interface NormalizedToolInvocation {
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

/** A message as the chat hook hands it over; only `parts` is read. */
interface MessageWithParts {
  readonly parts?: ReadonlyArray<RawPart> | null;
}

const REPLY_TOOLS = new Set([
  "reply_to_review",
  "generate_multi_strategy_reply",
]);

function isApprovalResult(tool: NormalizedToolInvocation): boolean {
  if (tool.state !== "result" || tool.resolution !== undefined) return false;
  const data =
    typeof tool.result === "object" &&
    tool.result !== null &&
    !Array.isArray(tool.result)
      ? (tool.result as Record<string, unknown>)
      : null;
  if (data === null) return false;
  if (REPLY_TOOLS.has(tool.toolName))
    return getReplyApprovalPayload(data) !== null;
  return data.requiresConfirmation === true && typeof data.action === "string";
}

/** True while an Approve / Reject card is on screen and unanswered: it owns the one orange. */
export function hasPendingApproval(
  messages: ReadonlyArray<MessageWithParts>,
): boolean {
  return messages.some((message) =>
    (message.parts ?? []).some((part) => {
      const tool = normalizeToolPart(part);
      return tool !== null && isApprovalResult(tool);
    }),
  );
}
