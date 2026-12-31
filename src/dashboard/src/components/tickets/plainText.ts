const EMOJI =
  /<a?:\w+:\d+>|[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\uFE0F\u200D\u20E3]/gu;

export const plainText = (text: string) =>
  text.replace(EMOJI, "").replace(/\s+/g, " ").trim();
