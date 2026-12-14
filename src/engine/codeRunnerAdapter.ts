import type { DuelEvaluationRequest, DuelEvaluationResult } from './validator';
import { evaluateDuel } from './validator';

export interface CodeRunnerAdapter {
  evaluate(request: DuelEvaluationRequest): Promise<DuelEvaluationResult>;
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

  evaluate(request: DuelEvaluationRequest): Promise<DuelEvaluationResult> {
    const worker = this.ensureWorker();
    if (!worker) {
      return Promise.resolve(evaluateDuel(request));
    }

    const id = ++this.reqId;
    return new Promise<DuelEvaluationResult>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        // Hard kill runaway worker and recreate cleanly
        this.dispose();
        resolve({
          tier: 'HARD_FAIL',
          playerSteps: 2000,
          botSteps: 50,
          playerTrace: [0, 2000],
          botTrace: [0, 50],
          isLuckUpset: false,
          shouldRacePlayback: false,
          reasonShort: 'Quá tải thời gian thực thi',
          stepLimitHit: true,
        });
      }, 2500);

      const onMessage = (e: MessageEvent<{ id: number; result?: DuelEvaluationResult; error?: string }>) => {
        if (e.data.id !== id) return;
        cleanup();
        if (e.data.error) reject(new Error(e.data.error));
        else if (e.data.result) resolve(e.data.result);
      };

      const onError = (err: ErrorEvent) => {
        cleanup();
        reject(new Error(err.message || 'Lỗi Web Worker'));
      };

      const cleanup = () => {
        window.clearTimeout(timeout);
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
      };

      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);
      worker.postMessage({ id, payload: request });
    });
  }

  dispose(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}
