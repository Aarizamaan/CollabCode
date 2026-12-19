import api from './api';
import type { DebugAgentResult, ExecutionResult } from '../types';

interface DebugJobStatus {
  jobId: string;
  status: 'RUNNING' | 'COMPLETED' | 'FAILED';
  result: DebugAgentResult | null;
  error: string | null;
}

export const executionService = {
  async checkHealth(): Promise<{ status: string }> {
    const response = await api.get<{ status: string }>('/health', { timeout: 65000 });
    return response.data;
  },

  async executeCode(
    roomCode: string,
    language: string,
    code: string,
    stdin: string
  ): Promise<ExecutionResult> {
    const response = await api.post<ExecutionResult>('/rooms/execute', {
      roomCode,
      language,
      code,
      stdin,
    });
    return response.data;
  },

  async askAi(
    roomCode: string,
    question: string,
    language?: string,
    code?: string
  ): Promise<string> {
    const response = await api.post<{ answer: string }>('/agent/ask', {
      roomCode,
      question,
      language,
      code,
    });
    return response.data.answer;
  },

  async debugWithAgent(
    roomCode: string,
    language: string,
    code: string,
    stdin: string,
    issueDescription: string
  ): Promise<DebugAgentResult> {
    const startRes = await api.post<DebugJobStatus>('/agent/debug', {
      roomCode,
      language,
      code,
      stdin,
      issueDescription,
    });

    const jobId = startRes.data.jobId;
    const maxPolls = 120; // ~3 minutes
    for (let i = 0; i < maxPolls; i++) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const pollRes = await api.get<DebugJobStatus>(`/agent/debug/${encodeURIComponent(jobId)}`);
      if (pollRes.data.status === 'COMPLETED' && pollRes.data.result) {
        return pollRes.data.result;
      }
      if (pollRes.data.status === 'FAILED') {
        throw new Error(pollRes.data.error || 'Debug agent failed');
      }
    }
    throw new Error('Debug agent timed out');
  },
};
