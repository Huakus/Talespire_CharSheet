// @vitest-environment happy-dom
import { afterEach, expect, it } from "vitest";
import { mountChatGPTConnection } from "../../src/ui/chatgpt-connection";

afterEach(() => document.body.replaceChildren());

it("does not contact the auxiliary on mount and rejects non-local or malformed URLs", () => {
  mountChatGPTConnection(document.body);
  const details = document.querySelector("details")!;
  expect(details.open).toBe(false);
  const field = details.querySelector("input")!;
  const form = details.querySelector("form")!;
  for (const url of ["https://example.org/", "http://127.0.0.1:18371/probe/short/", "http://127.0.0.1:18371.evil.invalid/"]) {
    field.value = url;
    const event = new Event("submit", { cancelable: true });
    form.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(details.querySelector("iframe")).toBeNull();
    expect(field.value).toBe("");
  }
  expect(details.querySelector("[data-chatgpt-status]")!.textContent).toContain("URL local");
});
