import {
  Squishmoji,
  type ChatSquishmoji,
  type SquishExpression,
  type SquishShape,
} from "stelisjs/react";
import { cn } from "./lib/utils.ts";

const SEEDS = [
  "amazed-pebble",
  "shy-ufo",
  "happy-octagon",
  "attentive-hexagon",
  "sad-pentagon 4",
  "surprised-star 2",
  "guilty-cloud 2",
  "angry-ghost",
  "excited-flower 3",
  "proud-square",
  "sleepy-alien 4",
  "neutral-capsule 2",
  "loving-monkey",
  "crazy-bot 3",
  "laughing-squircle 3",
  "doubtful-mecha 2",
  "confused-cat 2",
  "scared-circle",
  "suspicious-drop 3",
  "curious-lion 2",
  "determined-triangle 3",
  "bored-circle 2",
  "doubtful-bot 6",
  "happy-alien 7",
  "confused-cloud 17",
  "crazy-monkey 11",
  "amazed-drop 3",
  "bored-ghost 13",
  "suspicious-star 23",
  "curious-pebble 14",
  "guilty-lion 26",
  "loving-triangle 50",
  "attentive-pentagon 22",
  "sad-mecha 14",
  "excited-cat 24",
  "sleepy-squircle 78",
] as const;

const idOf = (seed: string) => seed.split(" ")[0]!;

function defaultSeed(bot: string) {
  let hash = 0;
  for (const char of bot) {
    hash = (Math.imul(hash, 31) + char.codePointAt(0)!) >>> 0;
  }
  return SEEDS[hash % SEEDS.length]!;
}

export function faceOf(
  bot: string,
  avatar: string | undefined,
): ChatSquishmoji {
  const seed = SEEDS.find((each) => idOf(each) === avatar) ?? defaultSeed(bot);
  const [expression, shape] = idOf(seed).split("-") as [
    SquishExpression,
    SquishShape,
  ];
  return { seed, shape, expression };
}

export function BotFace({
  bot,
  avatar,
  className,
}: {
  bot: string;
  avatar: string | undefined;
  className?: string;
}) {
  return (
    <Squishmoji
      {...faceOf(bot, avatar)}
      size="100%"
      className={cn("shrink-0", className)}
      animOnHover
    />
  );
}
