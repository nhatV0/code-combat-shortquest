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
import type { PidRunRequest, RobotRunRequest, WorkerInbound, WorkerOutbound } from './runner.worker';
import { runRobotLevel } from './robot/robotSim';
import { runPidLab } from './robot/pidSim';
import type { PidRunResult, RobotLevelRun } from './robot/robotTypes';

export interface CodeRunnerAdapter {
  evaluate(request: DuelEvaluationRequest): Promise<DuelEvaluationResult>;
  evaluateTowerBoss(request: TowerBossDuelRequest): Promise<DuelEvaluationResult>;
  runScript(request: ScriptSandboxRequest): Promise<PyScriptExecResult>;
  runRobot(request: RobotRunRequest): Promise<RobotLevelRun>;
  runPid(request: PidRunRequest): Promise<PidRunResult>;
  dispose(): void;
}

export class WorkerCodeRunnerAdapter implements CodeRunnerAdapter {
  private worker: Worker | null = null;
  private reqId = 0;

  private ensureWorker(): Worker | null {
    if (typeof Worker === 'undefined') return null;
    if (!this.worker) {
      this.worker = new Worker(new URL('./runner.worker.ts', import.meta.url), {
        type: 'module',
      });
    }
    return this.worker;
  }

  private dispatch<T>(
    kind: WorkerInbound['kind'],
    payload: unknown,
    fallbackSync: () => T,
    timeoutFallback: () => T,
    timeoutMs = 2500
  ): Promise<T> {
    let worker: Worker | null = null;
    try {
      worker = this.ensureWorker();
    } catch {
      return Promise.resolve(fallbackSync());
    }
    if (!worker) {
      return Promise.resolve(fallbackSync());
    }

    const id = ++this.reqId;
    return new Promise<T>((resolve) => {
      const timeout = globalThis.setTimeout(() => {
        this.dispose();
        resolve(timeoutFallback());
      }, timeoutMs);

      const onMessage = (e: MessageEvent<WorkerOutbound>) => {
        if (e.data.id !== id) return;
        cleanup();
        if (e.data.error) {
          resolve(fallbackSync());
        } else if (e.data.result !== undefined) {
          resolve(e.data.result as T);
        } else {
          resolve(fallbackSync());
        }
      };

      const onError = () => {
        cleanup();
        this.dispose();
        resolve(fallbackSync());
      };

      const cleanup = () => {
        globalThis.clearTimeout(timeout);
        worker?.removeEventListener('message', onMessage);
        worker?.removeEventListener('error', onError);
      };

      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);
      try {
        worker.postMessage({ id, kind, payload } as WorkerInbound);
      } catch {
        cleanup();
        this.dispose();
        resolve(fallbackSync());
      }
    });
  }

  evaluate(request: DuelEvaluationRequest): Promise<DuelEvaluationResult> {
    return this.dispatch<DuelEvaluationResult>(
      'DUEL_SHORTQUEST',
      request,
      () => evaluateDuel(request),
      () => ({
        tier: 'HARD_FAIL',
        playerSteps: 2000,
        botSteps: 50,
        playerTrace: [0, 2000],
        botTrace: [0, 50],
        isLuckUpset: false,
        shouldRacePlayback: false,
        reasonShort: 'Quá tải thời gian thực thi',
        stepLimitHit: true,
      })
    );
  }

  evaluateTowerBoss(request: TowerBossDuelRequest): Promise<DuelEvaluationResult> {
    return this.dispatch<DuelEvaluationResult>(
      'DUEL_TOWER_BOSS',
      request,
      () => evaluateTowerBossDuel(request),
      () => ({
        tier: 'HARD_FAIL',
        playerSteps: 2000,
        botSteps: 50,
        playerTrace: [0, 2000],
        botTrace: [0, 50],
        isLuckUpset: false,
        shouldRacePlayback: false,
        reasonShort: 'Quá tải thời gian thực thi',
        stepLimitHit: true,
      })
    );
  }

  runScript(request: ScriptSandboxRequest): Promise<PyScriptExecResult> {
    return this.dispatch<PyScriptExecResult>(
      'RUN_SCRIPT',
      request,
      () => runScriptSandbox(request),
      () => ({
        status: 'STEP_LIMIT',
        stdout: '',
        stdoutLines: [],
        steps: request.maxSteps ?? 600,
        tracePoints: [0, request.maxSteps ?? 600],
        errorMessage: 'Quá tải thời gian thực thi (lặp vô hạn)',
      })
    );
  }

  runRobot(request: RobotRunRequest): Promise<RobotLevelRun> {
    return this.dispatch<RobotLevelRun>(
      'RUN_ROBOT',
      request,
      () => runRobotLevel(request.level, request.code),
      () => ({
        status: 'ERROR',
        worldIndex: 0,
        run: {
          status: 'ERROR',
          frames: [],
          message: 'Câu thần chú chạy quá lâu — có vòng lặp vô hạn không?',
          moves: 0,
          actions: 0,
          stdout: '',
        },
        worldsPassed: 0,
        worldsTotal: request.level.worlds.length,
        stars: 0,
        codeLines: 0,
        conceptUsed: false,
      }),
      6000
    );
  }

  runPid(request: PidRunRequest): Promise<PidRunResult> {
    return this.dispatch<PidRunResult>(
      'RUN_PID',
      request,
      () => runPidLab(request.lab, request.code),
      () => ({
        status: 'ERROR',
        message: 'Hàm điều khiển chạy quá lâu',
        samples: [],
        metrics: { finalError: 0, overshoot: 0, settleTime: null, meanAbsError: 0, crashed: false },
        stars: 0,
      }),
      6000
    );
  }

  dispose(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}
