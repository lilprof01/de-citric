"use client";

import { ReactLenis } from "lenis/react";
import { MotionConfig } from "motion/react";
import { ThemeProvider } from "next-themes";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange={false}
    >
      <MotionConfig reducedMotion="user">
        <ReactLenis root options={{ lerp: 0.09, anchors: { offset: -72 }, autoRaf: true }}>
          {children}
        </ReactLenis>
      </MotionConfig>
    </ThemeProvider>
  );
}
