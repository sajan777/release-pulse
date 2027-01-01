import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

interface IFocusTransitionContext {
  focusKey: string | null;
  isKeyboardMode: boolean;
  onRequestFocus: (key: string, force?: boolean) => void;
  clearFocus: () => void;
}
const FocusTransitionContext = createContext<IFocusTransitionContext | null>(
  null,
);

export const FocusTransitionContextProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [isKeyboardMode, setIsKeyboardMode] = useState<boolean>(false);

  const onRequestFocus = useCallback(
    (key: string, force = false) => {
      if (force || isKeyboardMode) {
        setFocusKey(key);
      }
    },
    [isKeyboardMode],
  );

  const clearFocus = useCallback(() => {
    setFocusKey(null);
  }, []);

  useEffect(() => {
    const keyDown = () => {
      setIsKeyboardMode(true);
    };
    const pointerDown = () => {
      setIsKeyboardMode(false);
    };
    document.addEventListener("keydown", keyDown);
    document.addEventListener("pointerdown", pointerDown);

    return () => {
      document.removeEventListener("keydown", keyDown);
      document.removeEventListener("pointerdown", pointerDown);
    };
  }, []);

  return (
    <FocusTransitionContext
      value={{
        focusKey,
        isKeyboardMode,
        onRequestFocus,
        clearFocus,
      }}
    >
      {children}
    </FocusTransitionContext>
  );
};

export const useFocusTransitionContext = () => {
  const context = useContext(FocusTransitionContext);
  if (!context) {
    throw new Error(
      "FocusTransitionContext can only be used inside the FocusTransitionContextProvider",
    );
  }
  return context;
};

/** Attaches a ref that auto-focuses whenever focusKey matches the given key. */
export function useFocusTarget<T extends HTMLElement>(key: string) {
  const ref = useRef<T | null>(null);
  const { focusKey, clearFocus } = useFocusTransitionContext();

  useEffect(() => {
    if (focusKey === key && ref.current) {
      ref.current.focus();
      clearFocus();
    }
  }, [focusKey, key, clearFocus]);

  return ref;
}
