import { evaluateDuel, type DuelEvaluationRequest, type DuelEvaluationResult } from './validator';

interface WorkerInbound {
  id: number;
  payload: DuelEvaluationRequest;
}

interface WorkerOutbound {
  id: number;
  result?: DuelEvaluationResult;
  error?: string;
}

self.onmessage = (event: MessageEvent<WorkerInbound>) => {
  const { id, payload } = event.data;
  try {
    const result = evaluateDuel(payload);
    const msg: WorkerOutbound = { id, result };
    self.postMessage(msg);
  } catch (err) {
    const msg: WorkerOutbound = {
      id,
      error: err instanceof Error ? err.message : 'Lỗi worker thực thi',
    };
    self.postMessage(msg);
  }
};
