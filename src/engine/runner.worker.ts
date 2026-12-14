import {
  evaluateDuel,
  evaluateMobCodeTask,
  evaluateTowerBossDuel,
  runLabSandbox,
  type DuelEvaluationRequest,
  type DuelEvaluationResult,
  type LabRunRequest,
  type LabRunResult,
  type MobCodeEvalRequest,
  type MobCodeEvalResult,
  type TowerBossDuelRequest,
} from './validator';

export type WorkerInbound =
  | { id: number; kind: 'DUEL_SHORTQUEST'; payload: DuelEvaluationRequest }
  | { id: number; kind: 'RUN_LAB'; payload: LabRunRequest }
  | { id: number; kind: 'EVAL_MOB_CODE'; payload: MobCodeEvalRequest }
  | { id: number; kind: 'DUEL_TOWER_BOSS'; payload: TowerBossDuelRequest };

export type WorkerResultPayload = DuelEvaluationResult | LabRunResult | MobCodeEvalResult;

export interface WorkerOutbound {
  id: number;
  result?: WorkerResultPayload;
  error?: string;
}

self.onmessage = (event: MessageEvent<WorkerInbound>) => {
  const msg = event.data;
  try {
    let result: WorkerResultPayload;
    if (msg.kind === 'RUN_LAB') {
      result = runLabSandbox(msg.payload);
    } else if (msg.kind === 'EVAL_MOB_CODE') {
      result = evaluateMobCodeTask(msg.payload);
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
