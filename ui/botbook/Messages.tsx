import { SearchIcon, SendIcon } from "lucide-react";
import { useState } from "react";
import {
  botAvatar,
  ChatConversation,
  Squishmoji,
  useChats,
  type ChatEntry,
  type Chats,
} from "stelisjs/react";
import { lastLine } from "./attention.ts";
import { Button } from "./components/ui/button.tsx";
import { cn } from "./lib/utils.ts";
import { useProfileCommands } from "./profileStore.ts";
import { linkTo } from "./route.ts";

/** A direct message with a bot, or a channel, as the Messages page lists it. */
export interface Conversation {
  channel: string;
  /** The bot the conversation's composer writes to: the direct message's bot, or the channel's first. */
  bot: string;
  /** Set for a bot's direct message; a channel has none. */
  direct?: string;
  name: string;
  /** The last thing said in it, with "You: " before a message of your own. */
  preview: string;
}

const said = (entry: ChatEntry) =>
  (entry.from === "user" || entry.from === "bot") &&
  entry.notice === undefined &&
  entry.text.trim() !== "";

function previewOf(entries: readonly ChatEntry[] | undefined): string {
  const last = entries?.filter(said).at(-1);
  if (last === undefined) {
    return "";
  }
  const line = lastLine(last.text);
  return last.from === "user" ? `You: ${line}` : line;
}

/** Each bot's direct message, in the order the chat lists the bots, then each channel. */
export function conversationsOf(chats: Chats): Conversation[] {
  const direct = chats.bots.flatMap((bot): Conversation[] => {
    const channel = chats.direct[bot];
    return channel === undefined
      ? []
      : [
          {
            channel,
            bot,
            direct: bot,
            name: chats.instances[bot]?.name ?? bot,
            preview: previewOf(chats.chats[channel]),
          },
        ];
  });
  const channels = chats.channels.flatMap(
    ({ channelId, name, bots }): Conversation[] => {
      const bot = bots[0]?.bot;
      return bot === undefined
        ? []
        : [
            {
              channel: channelId,
              bot,
              name,
              preview: previewOf(chats.chats[channelId]),
            },
          ];
    },
  );
  return [...direct, ...channels];
}

function Avatar({
  conversation,
  size,
}: {
  conversation: Conversation;
  size: string;
}) {
  const avatar = useChats((chats) =>
    conversation.direct === undefined
      ? undefined
      : chats.instances[conversation.direct]?.avatar,
  );
  return (
    <Squishmoji
      {...botAvatar(conversation.direct ?? conversation.channel, avatar)}
      size={size}
      className="shrink-0"
    />
  );
}

function Row({
  conversation,
  open,
}: {
  conversation: Conversation;
  open: boolean;
}) {
  return (
    <li>
      <a
        {...linkTo({ page: "messages", channel: conversation.channel })}
        aria-current={open ? "page" : undefined}
        className={cn(
          "mx-2 flex items-center gap-3 rounded-[12px] px-4 py-2 hover:bg-accent",
          open && "bg-selected hover:bg-selected",
        )}
      >
        <Avatar conversation={conversation} size="56px" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[15px] leading-5">
            {conversation.name}
          </span>
          {conversation.preview !== "" && (
            <span className="truncate text-[13px] leading-[18px] text-muted-foreground">
              {conversation.preview}
            </span>
          )}
        </span>
      </a>
    </li>
  );
}

function List({
  conversations,
  open,
}: {
  conversations: Conversation[];
  open?: string;
}) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const shown = conversations.filter((each) =>
    each.name.toLowerCase().includes(query),
  );
  return (
    <section
      aria-label="Conversations"
      className="flex h-full w-[360px] shrink-0 flex-col border-r"
    >
      <h1 className="px-6 pt-9 pb-4 text-xl font-bold">Messages</h1>
      <label className="mx-4 mb-4 flex items-center gap-3 rounded-full border bg-card px-4 py-2 text-muted-foreground">
        <SearchIcon aria-hidden className="size-4 shrink-0" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search"
          aria-label="Search conversations"
          className="w-full bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>
      {shown.length === 0 ? (
        <p className="px-6 py-2 text-muted-foreground">
          {conversations.length === 0 ? "No messages yet." : "No matches."}
        </p>
      ) : (
        <ul className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pb-6">
          {shown.map((each) => (
            <Row
              key={each.channel}
              conversation={each}
              open={each.channel === open}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function Open({ conversation }: { conversation: Conversation }) {
  const name = (
    <span className="truncate text-base font-semibold">
      {conversation.name}
    </span>
  );
  return (
    <section
      aria-label={conversation.name}
      className="flex h-full min-w-0 flex-1 flex-col bg-card"
    >
      <header className="flex h-[75px] shrink-0 items-center gap-3 border-b px-4">
        <Avatar conversation={conversation} size="44px" />
        {conversation.direct === undefined ? (
          name
        ) : (
          <a
            {...linkTo({ page: "bots", bot: conversation.direct })}
            className="flex min-w-0 hover:underline"
          >
            {name}
          </a>
        )}
      </header>
      <div className="min-h-0 flex-1">
        <ChatConversation
          key={conversation.channel}
          bot={conversation.bot}
          channelId={
            conversation.direct === undefined ? conversation.channel : undefined
          }
        />
      </div>
    </section>
  );
}

function Nothing() {
  const { NewBot } = useProfileCommands();
  return (
    <section className="flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 bg-card text-center">
      <span className="mb-3 flex size-24 items-center justify-center rounded-full border-2 border-foreground">
        <SendIcon aria-hidden className="size-11" strokeWidth={1.5} />
      </span>
      <h2 className="text-xl font-semibold">Your messages</h2>
      <p className="mb-4 text-muted-foreground">
        Pick a conversation, or make a bot to start one.
      </p>
      <Button onClick={() => NewBot()}>New bot</Button>
    </section>
  );
}

/** Every conversation down the left, and the open one beside it. */
export function Messages({ open }: { open?: string }) {
  const chats = useChats((state) => state);
  const conversations = conversationsOf(chats);
  const conversation = conversations.find((each) => each.channel === open);
  return (
    <main className="flex h-full">
      <List conversations={conversations} open={open} />
      {conversation === undefined ? (
        <Nothing />
      ) : (
        <Open conversation={conversation} />
      )}
    </main>
  );
}
