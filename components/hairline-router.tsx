"use client";

import type { ComponentProps, CSSProperties } from "react";
import { Router } from "@lucasmarkes/hairline/react";

const tokens = {
  "--hairline-plate": "var(--surface-solid)",
  "--hairline-hi": "var(--text-primary)",
  "--hairline-edge": "var(--text-muted)",
  "--hairline-mid": "color-mix(in oklab, var(--text-muted) 55%, var(--surface-solid))",
  "--hairline-lo": "var(--border)",
} as CSSProperties;

export default function HairlineRouter({ style, ...props }: ComponentProps<typeof Router>) {
  return <Router style={{ ...tokens, ...style }} {...props} />;
}
