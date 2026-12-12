import { isToolUIPart } from 'ai'
import { describe, expect, it } from 'vitest'

import { TestChat, getServerPort } from '../chat-client'
import { parseUsage } from '../../src/lib/usage'

// The test server mounts an `Agent.to_web()` app here, served by pydantic-ai's own
// chat route and adapter. Its stream says what `to_web()` itself says, so these
// specs check what a real `to_web()` backend reports, not the test server's
// `UsageAdapter`.
const WEB_API = '/web/api'

async function webModelId(port: number, name: string): Promise<string> {
  const res = await fetch(`http://127.0.0.1:${port}${WEB_API}/configure`)
  if (!res.ok) throw new Error(`${WEB_API}/configure returned ${res.status}`)
  const config = (await res.json()) as { models: { id: string; name: string }[] }
  const model = config.models.find((entry) => entry.name === name)
  if (!model) throw new Error(`Model "${name}" not found in the to_web() config`)
  return model.id
}

describe('usage from an Agent.to_web() backend', () => {
  it('reports the whole run on the reply, tool loop included', async () => {
    const port = getServerPort()
    const model = await webModelId(port, 'tool')
    const chat = new TestChat(port, `${WEB_API}/chat`)

    await chat.sendMessage({ text: 'weather in Lisbon' }, { body: { model } })

    // `to_web()` on its own sends a timestamp as the reply's metadata and nothing
    // else, which left the UI estimating from the message text.
    const usage = parseUsage(chat.lastMessage?.metadata)
    // Two model requests: the one that called the tool, and the answer that read
    // its result. Reporting only the last request's usage would say one.
    expect(usage).toMatchObject({ requests: 2, toolCalls: 1 })
    expect(usage?.totalTokens).toBeGreaterThan(0)
    expect(usage?.totalTokens).toBe((usage?.inputTokens ?? 0) + (usage?.outputTokens ?? 0))
  })

  it("reports each reply's own run, not the conversation so far", async () => {
    const port = getServerPort()
    const model = await webModelId(port, 'tool')
    const chat = new TestChat(port, `${WEB_API}/chat`)

    await chat.sendMessage({ text: 'weather in Lisbon' }, { body: { model } })
    await chat.sendMessage({ text: 'and in Porto' }, { body: { model } })

    // The second turn answers from the tool result already in the history: one
    // request. Carrying usage forward is only for a run that continues the same
    // message; had this turn picked up the first reply's figures it would say 3,
    // and the conversation total would count the first reply twice.
    const replies = chat.messages.filter((message) => message.role === 'assistant')
    expect(replies.map((reply) => parseUsage(reply.metadata)?.requests)).toEqual([2, 1])
  })

  it('accumulates both legs of an approval continuation onto the one message', async () => {
    const port = getServerPort()
    const model = await webModelId(port, 'approval')
    const chat = new TestChat(port, `${WEB_API}/chat`)

    await chat.sendMessage({ text: 'email alice' }, { body: { model } })

    const pending = chat.lastMessage?.parts.find(isToolUIPart)
    if (pending?.state !== 'approval-requested') throw new Error(`expected an approval, got ${pending?.state}`)
    const firstLeg = parseUsage(chat.lastMessage?.metadata)
    expect(firstLeg?.requests).toBe(1)

    await chat.addToolApprovalResponse({ id: pending.approval.id, approved: true })
    // The client answers an approval by re-sending the same trailing assistant
    // message and deep-merges the second run's metadata into it, so the second
    // run has to carry the first one's figures or they are lost.
    await chat.sendMessage(undefined, { body: { model } })

    const both = parseUsage(chat.lastMessage?.metadata)
    expect(both?.requests).toBe(2)
    expect(both?.totalTokens).toBeGreaterThan(firstLeg?.totalTokens ?? 0)
  })

  it('carries the first leg when the approval follows a tool call in the same reply', async () => {
    const port = getServerPort()
    const model = await webModelId(port, 'lookup-then-approval')
    const chat = new TestChat(port, `${WEB_API}/chat`)

    await chat.sendMessage({ text: 'email alice the weather' }, { body: { model } })

    const pending = chat.lastMessage?.parts.filter(isToolUIPart).find((part) => part.state === 'approval-requested')
    if (pending?.state !== 'approval-requested') throw new Error('expected an approval after the lookup')
    // The lookup, then the call that needs approval: two requests.
    expect(parseUsage(chat.lastMessage?.metadata)?.requests).toBe(2)

    await chat.addToolApprovalResponse({ id: pending.approval.id, approved: true })
    await chat.sendMessage(undefined, { body: { model } })

    // Sent back, this message is several model responses, and pydantic-ai puts its
    // metadata on the first of them, not on the one the second run continues from.
    expect(parseUsage(chat.lastMessage?.metadata)?.requests).toBe(3)
  })
})
