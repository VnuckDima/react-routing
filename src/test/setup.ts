import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

// Search updates are debounced (300 ms), so async queries need more room.
configure({ asyncUtilTimeout: 3000 });

afterEach(() => {
  cleanup();
});
