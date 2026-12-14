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
import type { WorkerInbound, WorkerOutbound } from './runner.worker';

export interface CodeRunnerAdapter {
  evaluate(request: DuelEvaluationRequest): Promise<DuelEvaluationResult>;
  runLab(request: LabRunRequest): Promise<LabRunResult>;
  evaluateMob(request: MobCodeEvalRequest): Promise<MobCodeEvalResult>;
  evaluateTowerBoss(request: TowerBossDuelRequest): Promise<DuelEvaluationResult>;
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
    timeoutFallback: () => T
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
      const timeout = window.setTimeout(() => {
        this.dispose();
        resolve(timeoutFallback());
      }, 2500);

      const onMessage = (e: MessageEvent<WorkerOutbound>) => {
        if (e.data.id !== id) return;
        cleanup();
        if (e.data.error) {
          // Graceful sync fallback prevents frozen Mob/Lab screens if worker errors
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
        window.clearTimeout(timeout);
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

  runLab(request: LabRunRequest): Promise<LabRunResult> {
    return this.dispatch<LabRunResult>(
      'RUN_LAB',
      request,
      () => runLabSandbox(request),
      () => ({
        passed: request.step.check.expectStatus === 'STEP_LIMIT',
        triggeredExpectedError: request.step.check.expectStatus === 'STEP_LIMIT',
        status: 'STEP_LIMIT',
        stdout: '',
        steps: 2000,
        errorMessage: 'Vượt giới hạn thời gian thực thi (lặp vô hạn)',
        feedback:
          request.step.check.expectStatus === 'STEP_LIMIT'
            ? 'Chính xác! Đã kích hoạt trần bước do vòng lặp vô hạn.'
            : 'Vượt giới hạn thời gian thực thi (lặp vô hạn).',
      })
    );
  }

  evaluateMob(request: MobCodeEvalRequest): Promise<MobCodeEvalResult> {
    return this.dispatch<MobCodeEvalResult>(
      'EVAL_MOB_CODE',
      request,
      () => evaluateMobCodeTask(request),
      () => ({
        passed: false,
        nearMiss: false,
        steps: 2000,
        reasonShort: 'Quá tải thời gian thực thi',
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

  dispose(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}
