type BackgroundTask = () => Promise<unknown> | unknown;

/**
 * Executa uma tarefa secundária sem bloquear a resposta principal.
 * Qualquer falha fica registada, mas não rejeita a operação que já foi concluída.
 */
export function runInBackground(task: BackgroundTask, label: string): void {
  void Promise.resolve()
    .then(task)
    .catch((error) => {
      console.error(`[Background:${label}]`, error);
    });
}
