/**
 * (c) 2026, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */

type GuardedMethod = "removeChild" | "insertBefore";

let uninstall: (() => void) | undefined;

/**
 * Stops page translators crashing React.
 *
 * Google Translate and similar replace text nodes with their own elements.
 * React still holds the originals, so when it later removes one, or inserts a
 * sibling before one, the browser throws `NotFoundError` and the app crashes
 * (https://github.com/facebook/react/issues/11538).
 *
 * This patches `Node.prototype` for the whole page: when the node isn't where
 * the caller thinks it is, the removal is skipped and the insertion appends
 * instead, so the content is still shown, if perhaps out of order. `TextWrap`
 * avoids the problem where we know of it; this catches the rest.
 *
 * `onConflict` is called the first time each method is caught, with an error
 * whose stack leads to the update that tripped it.
 *
 * Returns a function that removes the patches. Installing it again while it
 * is installed changes nothing and returns the same function.
 */
export const installTranslationGuard = (
  onConflict: (error: Error) => void
): (() => void) => {
  if (uninstall) {
    return uninstall;
  }
  const reported = new Set<GuardedMethod>();
  const report = (method: GuardedMethod) => {
    if (!reported.has(method)) {
      reported.add(method);
      onConflict(
        new Error(
          `Page translator DOM conflict in ${method} (lang: ${document.documentElement.lang})`
        )
      );
    }
  };

  const proto = Node.prototype;
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { removeChild, insertBefore } = proto;

  proto.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child instanceof Node && child.parentNode !== this) {
      report("removeChild");
      return child;
    }
    return removeChild.call(this, child) as T;
  };

  proto.insertBefore = function <T extends Node>(
    this: Node,
    node: T,
    child: Node | null
  ): T {
    if (child instanceof Node && child.parentNode !== this) {
      report("insertBefore");
      return this.appendChild(node);
    }
    return insertBefore.call(this, node, child) as T;
  };

  uninstall = () => {
    proto.removeChild = removeChild;
    proto.insertBefore = insertBefore;
    uninstall = undefined;
  };
  return uninstall;
};
