/**
 * (c) 2024, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import { Flex } from "@chakra-ui/react";
import { MakeCodeFrameDriver } from "@microbit/makecode-embed/react";
import { forwardRef, memo, RefObject, useEffect, useRef } from "react";
import { useStore } from "../store";
import Editor from "./Editor";

interface EditCodeDialogProps {}

const EditCodeDialog = forwardRef<MakeCodeFrameDriver, EditCodeDialogProps>(
  function EditCodeDialog(_, ref) {
    const isOpen = useStore((s) => s.isEditorOpen);
    const tourStart = useStore((s) => s.tourStart);
    const containerRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
      if (isOpen) {
        tourStart({ name: "MakeCode" });
        // MakeCode focuses its workspace after a project import: let Tab start
        // at the top of the editor instead.
        containerRef.current?.focus();
      }
    }, [isOpen, tourStart]);
    useKeepFocusOutside(containerRef, !isOpen);
    return (
      <Flex
        ref={containerRef}
        role="region"
        aria-label="MakeCode"
        tabIndex={-1}
        outline="none"
        w="100%"
        h="100%"
        bgColor="white"
        left={isOpen ? undefined : "-150vw"}
        top={isOpen ? undefined : "-150vh"}
        visibility={isOpen ? "visible" : "hidden"}
        position={isOpen ? undefined : "absolute"}
      >
        <Editor ref={ref} style={{ flexGrow: 1 }} />
      </Flex>
    );
  }
);

/**
 * MakeCode takes the focus by itself (after a project import, say), also while
 * it is hidden. Gives the focus back to the element that had it.
 */
const useKeepFocusOutside = (
  containerRef: RefObject<HTMLElement>,
  enabled: boolean
) => {
  useEffect(() => {
    if (!enabled) {
      return;
    }
    const focusedFrame = () => {
      const active = document.activeElement as HTMLElement | null;
      return containerRef.current?.contains(active) ? active : undefined;
    };
    const releaseFocus = () => {
      focusedFrame()?.blur();
      window.focus();
    };
    // Left with the browser's back button, MakeCode still has the focus.
    if (focusedFrame()) {
      releaseFocus();
    }
    let focused =
      document.activeElement === document.body
        ? undefined
        : (document.activeElement as HTMLElement | null);
    const handleFocusIn = (e: FocusEvent) => {
      focused = e.target as HTMLElement;
    };
    const handleFocusOut = () => {
      setTimeout(() => {
        if (document.activeElement === document.body) {
          focused = undefined;
        }
      }, 0);
    };
    // An iframe gaining the focus blurs the window.
    const handleWindowBlur = () => {
      if (focusedFrame()) {
        // Once MakeCode is done with it.
        setTimeout(() => {
          focused?.focus({ preventScroll: true });
          if (focusedFrame()) {
            releaseFocus();
          }
        }, 0);
      }
    };
    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("focusout", handleFocusOut);
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("focusout", handleFocusOut);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [containerRef, enabled]);
};

export default memo(EditCodeDialog);
