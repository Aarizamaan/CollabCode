import * as Y from 'yjs';

/**
 * Computes a minimal prefix/suffix diff and applies it to a Y.Text inside
 * a single transaction so collaborators' edits outside the changed region are preserved.
 */
export function applyMinimalTextDiff(yDoc: Y.Doc, yText: Y.Text, nextText: string): void {
  const current = yText.toString();
  if (current === nextText) return;

  let prefix = 0;
  const minLen = Math.min(current.length, nextText.length);
  while (prefix < minLen && current.charCodeAt(prefix) === nextText.charCodeAt(prefix)) {
    prefix++;
  }

  let currentEnd = current.length;
  let nextEnd = nextText.length;
  while (
    currentEnd > prefix &&
    nextEnd > prefix &&
    current.charCodeAt(currentEnd - 1) === nextText.charCodeAt(nextEnd - 1)
  ) {
    currentEnd--;
    nextEnd--;
  }

  const deleteCount = currentEnd - prefix;
  const insertText = nextText.slice(prefix, nextEnd);

  yDoc.transact(() => {
    if (deleteCount > 0) {
      yText.delete(prefix, deleteCount);
    }
    if (insertText.length > 0) {
      yText.insert(prefix, insertText);
    }
  });
}

