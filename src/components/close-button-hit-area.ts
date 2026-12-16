/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 */

/** `_after` of a small close button: takes clicks 8px around it, too. */
export const closeButtonHitArea = {
  content: '""',
  position: "absolute",
  inset: -2,
} as const;
