import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  queuedTasks: [] as Array<() => Promise<unknown>>,
  sendEmailDetailed: vi.fn(),
}));

vi.mock("./background", () => ({
  runInBackground: (task: () => Promise<unknown>) => {
    mocks.queuedTasks.push(task);
  },
}));

vi.mock("./email", () => ({
  sendEmailDetailed: mocks.sendEmailDetailed,
}));

import { queueAccountWelcomeEmail } from "./accountWelcome";

describe("email de boas-vindas da conta", () => {
  beforeEach(() => {
    mocks.queuedTasks.length = 0;
    mocks.sendEmailDetailed.mockReset();
    mocks.sendEmailDetailed.mockResolvedValue({ success: true, id: "welcome_test" });
  });

  it("não agenda envio para contas existentes ou sem email", () => {
    queueAccountWelcomeEmail({ email: "existing@example.com", firstName: "Ana" }, false);
    queueAccountWelcomeEmail({ email: "  " }, true);
    queueAccountWelcomeEmail({}, true);

    expect(mocks.queuedTasks).toHaveLength(0);
    expect(mocks.sendEmailDetailed).not.toHaveBeenCalled();
  });

  it("agenda o envio em segundo plano com destinatário normalizado e template transacional", async () => {
    queueAccountWelcomeEmail({
      email: "  New.User@Example.com ",
      firstName: "Ana",
    }, true);

    expect(mocks.queuedTasks).toHaveLength(1);
    expect(mocks.sendEmailDetailed).not.toHaveBeenCalled();

    await mocks.queuedTasks[0]();

    expect(mocks.sendEmailDetailed).toHaveBeenCalledWith(expect.objectContaining({
      to: "new.user@example.com",
      subject: "Bem-vindo à MD Recargas — a sua conta está pronta",
      fromType: "noreply",
      text: expect.stringContaining("Olá, Ana!"),
      html: expect.stringContaining("Bem-vindo à MD Recargas, Ana."),
    }));
  });
});
