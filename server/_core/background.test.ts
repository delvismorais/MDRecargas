import { describe, expect, it, vi } from "vitest";
import { runInBackground } from "./background";

describe("runInBackground", () => {
  it("devolve imediatamente e inicia a tarefa em segundo plano", async () => {
    const task = vi.fn().mockResolvedValue(undefined);

    const result = runInBackground(task, "notifications-test");

    expect(result).toBeUndefined();
    expect(task).not.toHaveBeenCalled();

    await Promise.resolve();
    expect(task).toHaveBeenCalledOnce();
  });

  it("captura falhas da tarefa sem criar rejeição não tratada", async () => {
    const error = new Error("falha simulada no provedor");
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    runInBackground(async () => {
      throw error;
    }, "notifications-test");

    await new Promise<void>((resolve) => setImmediate(resolve));

    expect(consoleError).toHaveBeenCalledWith("[Background:notifications-test]", error);
    consoleError.mockRestore();
  });
});
