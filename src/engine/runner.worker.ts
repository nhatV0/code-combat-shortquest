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
import { runRobotLevel } from './robot/robotSim';
import { runPidLab } from './robot/pidSim';
import type { PidLabKind, PidRunResult, RobotGridLevel, RobotLevelRun } from './robot/robotTypes';

export interface RobotRunRequest {
  level: RobotGridLevel;
  code: string;
}
export interface PidRunRequest {
  lab: PidLabKind;
  code: string;
}

export type WorkerInbound =
  | { id: number; kind: 'DUEL_SHORTQUEST'; payload: DuelEvaluationRequest }
  | { id: number; kind: 'DUEL_TOWER_BOSS'; payload: TowerBossDuelRequest }
  | { id: number; kind: 'RUN_SCRIPT'; payload: ScriptSandboxRequest }
  | { id: number; kind: 'RUN_ROBOT'; payload: RobotRunRequest }
  | { id: number; kind: 'RUN_PID'; payload: PidRunRequest };

export type WorkerResultPayload = DuelEvaluationResult | PyScriptExecResult | RobotLevelRun | PidRunResult;

export interface WorkerOutbound {
  id: number;
  result?: WorkerResultPayload;
  error?: string;
}

self.onmessage = (event: MessageEvent<WorkerInbound>) => {
  const msg = event.data;
  try {
    let result: WorkerResultPayload;
    if (msg.kind === 'RUN_ROBOT') {
      result = runRobotLevel(msg.payload.level, msg.payload.code);
    } else if (msg.kind === 'RUN_PID') {
      result = runPidLab(msg.payload.lab, msg.payload.code);
    } else if (msg.kind === 'RUN_SCRIPT') {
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
