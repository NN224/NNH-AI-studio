export interface PersistedToolInvocation {
  type: "tool-invocation";
  toolInvocationId: string;
  toolName: string;
  args: Record<string, unknown>;
  state: "pending" | "result" | "error";
  result?: unknown;
}

interface PersistableToolCall {
  toolCallId: string;
  toolName: string;
  input: unknown;
}

interface PersistableToolResult {
  toolCallId: string;
  output: unknown;
}

function toRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function isPersistedToolInvocation(
  value: unknown,
): value is PersistedToolInvocation {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    candidate.type === "tool-invocation" &&
    typeof candidate.toolInvocationId === "string" &&
    candidate.toolInvocationId.trim() !== "" &&
    typeof candidate.toolName === "string" &&
    candidate.toolName.trim() !== ""
  );
}

function isPersistableToolCall(value: unknown): value is PersistableToolCall {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.toolCallId === "string" &&
    candidate.toolCallId.trim() !== "" &&
    typeof candidate.toolName === "string" &&
    candidate.toolName.trim() !== ""
  );
}

function isPersistableToolResult(
  value: unknown,
): value is PersistableToolResult {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.toolCallId === "string" &&
    candidate.toolCallId.trim() !== "" &&
    "output" in candidate
  );
}

export function buildPersistedToolInvocations(
  toolCalls: unknown[],
  toolResults: unknown[],
): PersistedToolInvocation[] {
  const resultMap = new Map<string, PersistableToolResult>(
    toolResults
      .filter(isPersistableToolResult)
      .map((result) => [result.toolCallId, result]),
  );

  return toolCalls.filter(isPersistableToolCall).map((toolCall) => {
    const result = resultMap.get(toolCall.toolCallId);

    return {
      type: "tool-invocation" as const,
      toolInvocationId: toolCall.toolCallId,
      toolName: toolCall.toolName,
      args: toRecord(toolCall.input),
      state: result !== undefined ? ("result" as const) : ("pending" as const),
      result: result?.output,
    };
  });
}

export function extractPersistedToolInvocations(
  value: unknown,
): PersistedToolInvocation[] {
  if (Array.isArray(value)) {
    if (value.every(isPersistedToolInvocation)) {
      return value;
    }

    return buildPersistedToolInvocations(value, []);
  }

  if (value === null || typeof value !== "object") {
    return [];
  }

  const payload = value as Record<string, unknown>;

  if (Array.isArray(payload.toolInvocations)) {
    return payload.toolInvocations.filter(isPersistedToolInvocation);
  }

  if (Array.isArray(payload.toolCalls) || Array.isArray(payload.toolResults)) {
    return buildPersistedToolInvocations(
      Array.isArray(payload.toolCalls) ? payload.toolCalls : [],
      Array.isArray(payload.toolResults) ? payload.toolResults : [],
    );
  }

  return [];
}
