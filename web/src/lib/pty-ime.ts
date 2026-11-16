/**
 * Captures IME commits on xterm's helper textarea and clears it afterwards.
 *
 * xterm's CompositionHelper records `start = textarea.value.length` when a
 * composition begins, then sends `textarea.value.substring(start)` from a
 * setTimeout(0) after compositionend. The textarea is never cleared between
 * commits, so that slice is only correct while the browser inserts every
 * commit at the end of the residue. This terminal runs with
 * `screenReaderMode`, under which xterm does not preventDefault arrow-key
 * keydowns (so the AT textarea cursor keeps following the visible cursor),
 * and the browser's own caret — the insertion point for the next
 * composition — can then sit before the residue end. The slice emits the
 * residue tail instead of the committed text: with "好的" in the textarea
 * and the caret moved between the characters, committing "啊" sends "的"
 * and the composer shows "好的啊的".
 *
 * Clearing the textarea synchronously on compositionend starves that
 * deferred read (it sees an empty value and sends nothing), so the commit
 * is delivered exactly once by the pty-composition forwarder. This mirrors
 * xterm's own textarea clearing on blur and also resets the browser caret,
 * keeping the next composition's slice correct even if it starts mid-line.
 */
export function installImeCommitCapture(
  textarea: HTMLTextAreaElement,
  onCommit: (data: string) => void,
): () => void {
  const handleCompositionEnd = (ev: CompositionEvent) => {
    onCommit(ev.data);
    textarea.value = "";
  };
  textarea.addEventListener("compositionend", handleCompositionEnd, true);
  return () => {
    textarea.removeEventListener("compositionend", handleCompositionEnd, true);
  };
}
