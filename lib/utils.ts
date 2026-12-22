import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const UI_EMOJI_RE =
  /(?:[\p{Extended_Pictographic}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{2B50}\u{2B55}\u{231A}\u{231B}\u{23F0}\u{23F3}\u{2694}\u{2696}\u{2699}\u{26A0}\u{26A1}\u{26D4}\u{2705}\u{2728}\u{274C}\u{274E}\u{2753}-\u{2757}\u{2764}\u{2795}-\u{2797}\u{27B0}\u{27BF}\u2726\u2727\u272F\u2B06\u2B07\u2B05\u27A1\u25B6\u266A\u266B\u2713\u2714\u2715\u2716\u2605\u2606\u25C6\u25C7]|\uFE0F|\u200D)+/gu

export function stripUiEmojis(text: string): string {
  return text
    .replace(/🪙/g, " vàng")
    .replace(/💎/g, " đá quý")
    .replace(UI_EMOJI_RE, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/^\s+/, "")
    .trimEnd()
}
