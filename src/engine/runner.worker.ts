import {
  evaluateDuel,
  evaluateTowerBossDuel,
  runScriptSandbox,
  type DuelEvaluationRequest,
  type DuelEvaluationResult,
  type ScriptSandboxRequest,
  type TowerBossDuelRequest,
} from './validator';
import type { PyScriptExecResult } from './pythonRunner';

export type WorkerInbound =
  | { id: number; kind: 'DUEL_SHORTQUEST'; payload: DuelEvaluationRequest }
  | { id: number; kind: 'DUEL_TOWER_BOSS'; payload: TowerBossDuelRequest }
  | { id: number; kind: 'RUN_SCRIPT'; payload: ScriptSandboxRequest };

export type WorkerResultPayload = DuelEvaluationResult | PyScriptExecResult;

export interface WorkerOutbound {
  id: number;
  result?: WorkerResultPayload;
  error?: string;
}

self.onmessage = (event: MessageEvent<WorkerInbound>) => {
  const msg = event.data;
  try {
    let result: WorkerResultPayload;
    if (msg.kind === 'RUN_SCRIPT') {
      result = runScriptSandbox(msg.payload);
    } else if (msg.kind === 'DUEL_TOWER_BOSS') {
      result = evaluateTowerBossDuel(msg.payload);
    } else {
      result = evaluateDuel(msg.payload);
    }
    const out: WorkerOutbound = { id: msg.id, result };
    self.postMessage(out);
  } catch (err) {
    const out: WorkerOutbound = {
      id: msg.id,
      error: err instanceof Error ? err.message : 'Lỗi worker thực thi',
    };
    self.postMessage(out);
  }
};
