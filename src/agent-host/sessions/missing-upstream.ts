// The agents that turned out to have nothing of a session Kettu archived, restored or deleted,
// gathered for the request that asked, so the user hears that only Kettu's own copy changed.

import { AsyncLocalStorage } from 'node:async_hooks'
import { harnessOf, type AgentId } from '@shared/agents'
import type { SessionChangeOutcome } from '@shared/session-change'
import type { SessionRecord } from '../storage'

export function isEphemeralCodex(record: SessionRecord): boolean {
  return (
    record.acpSessionId !== '' &&
    record.ephemeralId === record.acpSessionId &&
    harnessOf(record.agentId) === 'codex'
  )
}

/** Only persisted threads can be renamed, archived, restored or deleted upstream. */
export function upstreamThreads(
  record: SessionRecord,
): { agentId: AgentId; acpSessionId: string }[] {
  const current = isEphemeralCodex(record)
    ? []
    : [{ agentId: record.agentId, acpSessionId: record.acpSessionId }]
  return [...current, ...(record.earlier ?? [])].filter((owner) => owner.acpSessionId !== '')
}

const asked = new AsyncLocalStorage<Set<string>>()

/** Notes that `agent` had nothing of the session; without a request that asked, nobody is told. */
export function noteMissingUpstream(agent: string): void {
  asked.getStore()?.add(agent)
}

export async function withMissingUpstream(
  run: () => Promise<unknown>,
): Promise<SessionChangeOutcome> {
  const agents = new Set<string>()
  await asked.run(agents, run)
  return agents.size > 0 ? { notFoundIn: [...agents] } : {}
}
