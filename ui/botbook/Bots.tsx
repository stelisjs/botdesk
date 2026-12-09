import { PlusIcon } from "lucide-react";
import { botAvatar, Squishmoji, useChats, useShallow } from "stelisjs/react";
import { Button } from "./components/ui/button.tsx";
import { useProfileCommands } from "./profileStore.ts";
import { linkTo } from "./route.ts";
import { useStore } from "./store.ts";

export const postsOf = (count: number) =>
  `${count} ${count === 1 ? "post" : "posts"}`;

function NewBotButton() {
  const { NewBot } = useProfileCommands();
  return (
    <Button size="lg" onClick={() => NewBot()}>
      <PlusIcon />
      New bot
    </Button>
  );
}

function BotCard({ bot }: { bot: string }) {
  const instance = useChats((chats) => chats.instances[bot]);
  const posts = useStore(
    (feed) => feed.posts.filter((post) => post.bot === bot).length,
  );
  if (instance === undefined) {
    return null;
  }
  const { name, avatar, plugins } = instance;
  return (
    <li>
      <a
        {...linkTo({ page: "bots", bot })}
        className="card flex items-center gap-3 hover:bg-card/70"
      >
        <Squishmoji
          {...botAvatar(bot, avatar)}
          size="40px"
          className="shrink-0"
        />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[15px] leading-5 font-semibold">
            {name}
          </span>
          <span className="truncate text-[13px] leading-[18px] text-muted-foreground">
            {[postsOf(posts), ...plugins].join(" · ")}
          </span>
        </span>
      </a>
    </li>
  );
}

/** Every bot made in the chat, in the order the chat lists them. */
export function Bots() {
  const bots = useChats(
    useShallow((chats) => chats.bots.filter((bot) => bot in chats.instances)),
  );
  return (
    <main className="h-full overflow-y-auto px-4">
      <div className="mx-auto flex w-full max-w-[576px] flex-col gap-4 pt-6 pb-24">
        {bots.length === 0 ? (
          <section className="mt-[20vh] flex flex-col items-center gap-3 text-center">
            <h1 className="text-base font-medium">No bots yet</h1>
            <p className="max-w-sm text-muted-foreground">
              You make a bot in the chat. Each bot gets a page here with what it
              posted, the apps it uses and the files in its folder.
            </p>
            <NewBotButton />
          </section>
        ) : (
          <>
            <header className="flex items-center justify-between">
              <h1 className="text-base font-medium">Bots</h1>
              <NewBotButton />
            </header>
            <ul aria-label="Bots" className="flex flex-col gap-4">
              {bots.map((bot) => (
                <BotCard key={bot} bot={bot} />
              ))}
            </ul>
          </>
        )}
      </div>
    </main>
  );
}
