import { describe, expect, it } from "vitest";
import { getFriendlyErrorMessage } from "./errorMessages";

describe("getFriendlyErrorMessage", () => {
  it("extracts a useful validation message from a tRPC Zod payload", () => {
    expect(getFriendlyErrorMessage({ data: { zodError: { fieldErrors: { uid: ["ID deve conter apenas números"] } } } })).toBe("ID deve conter apenas números");
  });

  it("extracts a useful message from a serialized validation error", () => {
    const payload = JSON.stringify([{ origin: "string", code: "invalid_format", message: "ID deve conter apenas números" }]);
    expect(getFriendlyErrorMessage({ message: payload })).toBe("ID deve conter apenas números");
  });

  it("hides database and stack details", () => {
    expect(getFriendlyErrorMessage({ message: "Failed query: select * from orders" }, "Não foi possível concluir.")).toBe("Não foi possível concluir.");
    expect(getFriendlyErrorMessage({ message: "ReferenceError: useAuth is not defined at Login.tsx:20" }, "Tente novamente.")).toBe("Tente novamente.");
  });
});
