import {
  render as testingLibraryRender,
  type RenderOptions,
} from "@testing-library/react";
import { LessonProgressProvider } from "~/features/lesson-progress";

type Props = { children: React.ReactNode };

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }),
});

export function render(
  ui: React.ReactNode,
  options?: Omit<RenderOptions, "wrapper">,
) {
  const TestProvider: React.FC<Props> = (props) => (
    <LessonProgressProvider>{props.children}</LessonProgressProvider>
  );

  return testingLibraryRender(ui, {
    wrapper: TestProvider,
    ...options,
  });
}
