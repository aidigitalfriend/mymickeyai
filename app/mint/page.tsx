'use client';

import { useEffect, useState } from 'react';
import UniversalAgentChat from '@/universal-chat/UniversalAgentChat';
import { DEFAULT_AGENT, getAgentById } from '@/app/agents/agent-registry';

export default function MintAppPage() {
  const [agent, setAgent] = useState(DEFAULT_AGENT);

  useEffect(() => {
    const requestedAgent = new URLSearchParams(window.location.search).get('agentId');
    if (requestedAgent) setAgent(getAgentById(requestedAgent));
  }, []);

  return <UniversalAgentChat key={agent.id} agent={agent} />;
}
