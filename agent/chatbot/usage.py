"""Report each reply's token usage to the chat UI."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from pydantic_ai import RunContext
from pydantic_ai.capabilities import AbstractCapability
from pydantic_ai.messages import ModelResponse, UserPromptPart
from pydantic_ai.run import AgentRunResult
from pydantic_ai.usage import RunUsage


@dataclass
class ReportUsage(AbstractCapability[Any]):
    """Write the run's token usage into the reply's `UIMessage.metadata.usage`.

    `Agent.to_web()` sends the metadata of the run's final `ModelResponse` as the
    reply's message metadata, and pydantic-ai puts nothing there but a timestamp, so
    without this the UI can only estimate from the message text. This writes
    `result.usage`: the whole run, every model request in its tool loop included,
    not the final request's `ModelResponse.usage`.

    Answering a tool approval starts a second run that writes to the same assistant
    message, and the client deep-merges each run's metadata into it, so the second
    run would replace the first one's figures. That run's history ends with the
    message it continues, whose metadata the adapter restored from the client, and
    its usage is carried into the total.
    """

    async def after_run(
        self, ctx: RunContext[Any], *, result: AgentRunResult[Any]
    ) -> AgentRunResult[Any]:
        carried = _carried_usage(result)
        reported = {
            key: value + carried.get(key, 0)
            for key, value in _figures(result.usage).items()
        }
        response = result.response
        response.metadata = {**(response.metadata or {}), 'usage': reported}
        return result


def _figures(usage: RunUsage) -> dict[str, int]:
    """The `RunUsage` fields the UI reads (`src/lib/usage.ts`), under its camelCase keys.

    `totalTokens` is written out: `RunUsage` computes it rather than storing it, so
    it is not in the object's own serialized form.
    """
    return {
        'inputTokens': usage.input_tokens,
        'outputTokens': usage.output_tokens,
        'totalTokens': usage.total_tokens,
        'cacheReadTokens': usage.cache_read_tokens,
        'cacheWriteTokens': usage.cache_write_tokens,
        'requests': usage.requests,
        'toolCalls': usage.tool_calls,
    }


def _carried_usage(result: AgentRunResult[Any]) -> dict[str, int]:
    """Usage already on the assistant message this run continues, if it continues one.

    A run that starts a new turn has history ending in that turn's user prompt, and
    carries nothing. A run that continues a message has history ending in that
    message's responses. It may be several, when the reply ran a tool loop before
    the call that waited for approval, and the adapter restores the message's
    metadata onto the first of them, so all of them are searched.
    """
    new = len(result.new_messages())
    history = result.all_messages()[: -new or None]
    for message in reversed(history):
        if isinstance(message, ModelResponse):
            carried = (message.metadata or {}).get('usage')
            if isinstance(carried, dict):
                return {
                    key: value
                    for key, value in carried.items()
                    if isinstance(value, int)
                }
        elif any(isinstance(part, UserPromptPart) for part in message.parts):
            return {}
    return {}
