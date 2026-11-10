export const TRANSITIONS = {
  default: { duration: 0.2, ease: [0.16, 1, 0.3, 1] },
  spring: { type: "spring", stiffness: 400, damping: 30 },
  smooth: { duration: 0.35, ease: [0.16, 1, 0.3, 1] },
} as const;

export const modalVariants = {
  hidden: { opacity: 0, scale: 0.96, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: TRANSITIONS.smooth,
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 8,
    transition: { duration: 0.15 },
  },
} as const;

export const drawerVariants = {
  hidden: { x: "-100%" },
  visible: { x: 0, transition: TRANSITIONS.smooth },
  exit: { x: "-100%", transition: { duration: 0.2 } },
} as const;

export const accordionVariants = {
  collapsed: { height: 0, opacity: 0, overflow: "hidden" },
  expanded: {
    height: "auto",
    opacity: 1,
    overflow: "visible",
    transition: { duration: 0.25, ease: "easeOut" },
  },
} as const;
