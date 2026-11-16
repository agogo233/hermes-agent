// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { installImeCommitCapture } from "./pty-ime";

describe("installImeCommitCapture", () => {
  afterEach(() => vi.useRealTimers());

  it("forwards the commit, then clears the textarea before xterm's deferred read", () => {
    vi.useFakeTimers();
    const textarea = document.createElement("textarea");
    // xterm registers its compositionend listener first (Terminal.open) and
    // reads textarea.value in a setTimeout(0) after the event.
    const seenByXtermAtEvent: string[] = [];
    const seenByXtermAfterTick: string[] = [];
    textarea.addEventListener("compositionend", () => {
      seenByXtermAtEvent.push(textarea.value);
      setTimeout(() => seenByXtermAfterTick.push(textarea.value), 0);
    });

    const onCommit = vi.fn();
    const remove = installImeCommitCapture(textarea, onCommit);

    textarea.value = "好啊的";
    textarea.dispatchEvent(new CompositionEvent("compositionend", { data: "啊" }));

    expect(onCommit).toHaveBeenCalledExactlyOnceWith("啊");
    expect(seenByXtermAtEvent).toEqual(["好啊的"]);
    vi.runAllTimers();
    expect(seenByXtermAfterTick).toEqual([""]);

    remove();
  });

  it("clears the residue even for a cancelled (empty) composition", () => {
    const textarea = document.createElement("textarea");
    const onCommit = vi.fn();
    const remove = installImeCommitCapture(textarea, onCommit);

    textarea.value = "好的";
    textarea.dispatchEvent(new CompositionEvent("compositionend", { data: "" }));

    expect(onCommit).toHaveBeenCalledExactlyOnceWith("");
    expect(textarea.value).toBe("");

    remove();
  });

  it("stops forwarding and clearing after removal", () => {
    const textarea = document.createElement("textarea");
    const onCommit = vi.fn();
    const remove = installImeCommitCapture(textarea, onCommit);
    remove();

    textarea.value = "好的";
    textarea.dispatchEvent(new CompositionEvent("compositionend", { data: "啊" }));

    expect(onCommit).not.toHaveBeenCalled();
    expect(textarea.value).toBe("好的");
  });
});
