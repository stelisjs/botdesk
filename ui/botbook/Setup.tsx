import { CheckIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { SessionTerminal } from "stelisjs/react";
import { SETUP_STOPPED } from "../../projections/setup.ts";
import { Button } from "./components/ui/button.tsx";
import { Input } from "./components/ui/input.tsx";
import { desktop, type Desktop } from "./desktop.ts";
import { cn } from "./lib/utils.ts";
import { useSetup, useSetupCommands } from "./setupStore.ts";

const STEPS = ["Your name", "Claude Code"] as const;

type StepState = "done" | "current" | "todo";

function Steps({ states }: { states: readonly StepState[] }) {
  return (
    <nav aria-label="Setup">
      <ol className="flex items-center justify-center gap-3">
        {STEPS.map((label, index) => {
          const state = states[index];
          return (
            <li
              key={label}
              aria-current={state === "current" ? "step" : undefined}
              className="flex items-center gap-3"
            >
              {index > 0 && (
                <span aria-hidden className="h-px w-8 bg-foreground/20" />
              )}
              <span className="flex items-center gap-2">
                <span
                  aria-hidden
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full border text-xs font-medium",
                    state === "todo"
                      ? "border-foreground/20 bg-card text-muted-foreground"
                      : "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {state === "done" ? (
                    <CheckIcon className="size-3.5" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span
                  className={cn(
                    "font-medium",
                    state !== "current" && "text-muted-foreground",
                  )}
                >
                  {label}
                </span>
                {state === "done" && <span className="sr-only">, done</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Heading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 id="setup-heading" className="text-lg leading-6 font-semibold">
        {title}
      </h1>
      <p className="text-muted-foreground">{children}</p>
    </div>
  );
}

function NameStep({
  name,
  error,
  sending,
  onName,
}: {
  name: string | undefined;
  error: string | undefined;
  sending: boolean;
  onName(name: string): void;
}) {
  const [value, setValue] = useState(name ?? "");
  const [missing, setMissing] = useState(false);
  const shown = missing ? "Write the name your bots should use." : error;
  return (
    <form
      noValidate
      aria-labelledby="setup-heading"
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const next = value.trim().replace(/\s+/g, " ");
        if (next === "") {
          setMissing(true);
          event.currentTarget.querySelector("input")?.focus();
          return;
        }
        onName(next);
      }}
    >
      <Heading title="What should your bots call you?">
        Your bots use this name when they write to you.
      </Heading>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="setup-name" className="font-medium">
          Your name
        </label>
        <Input
          id="setup-name"
          name="name"
          value={value}
          autoComplete="name"
          autoCapitalize="words"
          enterKeyHint="next"
          spellCheck={false}
          maxLength={60}
          autoFocus
          aria-required
          aria-invalid={shown !== undefined}
          aria-describedby={shown === undefined ? undefined : "setup-error"}
          onChange={(event) => {
            setValue(event.target.value);
            setMissing(false);
          }}
        />
        {shown !== undefined && (
          <p id="setup-error" role="alert" className="text-destructive">
            {shown}
          </p>
        )}
      </div>
      <div className="flex justify-end">
        <Button type="submit" size="lg" className="h-9 px-4" disabled={sending}>
          Continue
        </Button>
      </div>
    </form>
  );
}

function ClaudeStep({
  error,
  onAsk,
  onBack,
}: {
  error: string | undefined;
  onAsk(): void;
  onBack(): void;
}) {
  const setup = useSetup();
  const { SetUpClaude } = useSetupCommands();
  const [folder, setFolder] = useState("folder" in setup ? setup.folder : "");
  const running =
    setup.status === "starting" ||
    setup.status === "running" ||
    SetUpClaude.isInFlight;
  const start = (chosen: string) => {
    onAsk();
    SetUpClaude({ folder: chosen });
  };
  const shown = running
    ? undefined
    : (error ?? (setup.status === "failed" ? SETUP_STOPPED : undefined));
  const bridge = desktop();
  const choose = async (picker: Desktop) => {
    const chosen = await picker.pickFolder(folder || undefined);
    if (chosen !== undefined) {
      setFolder(chosen);
      start(chosen);
    }
  };
  const describedBy = shown === undefined ? undefined : "setup-error";
  const alert = shown !== undefined && (
    <p id="setup-error" role="alert" className="text-destructive">
      {shown}
    </p>
  );
  return (
    <section aria-labelledby="setup-heading" className="flex flex-col gap-6">
      <Heading title="Confirm a Claude Code session">
        Botbook starts Claude Code once in the folder your bots will work in
        and asks it to write a file there. Answer what Claude Code asks in its
        terminal, such as whether you trust the folder or how you log in.
      </Heading>
      {bridge === undefined ? (
        <form
          className="flex flex-col gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            start(folder);
          }}
        >
          <label htmlFor="setup-folder" className="font-medium">
            Folder
          </label>
          <div className="flex gap-2">
            <Input
              id="setup-folder"
              value={folder}
              placeholder="/Users/you/bots"
              spellCheck={false}
              autoFocus
              disabled={running}
              aria-invalid={shown !== undefined}
              aria-describedby={describedBy}
              onChange={(event) => setFolder(event.target.value)}
            />
            <Button
              type="submit"
              size="lg"
              className="h-9 px-4"
              disabled={running || folder.trim() === ""}
            >
              {setup.status === "failed" ? "Start again" : "Start"}
            </Button>
          </div>
          {alert}
        </form>
      ) : (
        <div
          role="group"
          aria-labelledby="setup-folder-label"
          className="flex flex-col gap-1.5"
        >
          <span id="setup-folder-label" className="font-medium">
            Folder
          </span>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Button
              type="button"
              size="lg"
              className="h-9 px-4"
              autoFocus
              disabled={running}
              aria-describedby={describedBy}
              onClick={() => void choose(bridge)}
            >
              Choose folder…
            </Button>
            {setup.status === "failed" && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-9 px-4"
                disabled={running}
                onClick={() => start(folder)}
              >
                Start again
              </Button>
            )}
            {folder !== "" && (
              <code id="setup-folder" className="min-w-0 truncate">
                {folder}
              </code>
            )}
          </div>
          {alert}
        </div>
      )}
      {(setup.status === "starting" || setup.status === "running") && (
        <section aria-label="Claude Code" className="grid gap-2">
          <p role="status" className="text-muted-foreground">
            {setup.status === "starting"
              ? "Starting Claude Code… If it asks you something first, click the terminal and answer."
              : "Claude Code runs in this terminal. Click it to type."}
          </p>
          <div className="h-[30rem] rounded-lg bg-[#282c34] p-2 [&_.terminal]:h-full">
            <SessionTerminal key={setup.runId} runId={setup.runId} />
          </div>
        </section>
      )}
      <div className="flex">
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="-ml-2.5 h-9 px-2.5 text-muted-foreground"
          disabled={running}
          onClick={onBack}
        >
          Back
        </Button>
      </div>
    </section>
  );
}

/** The two steps Botbook asks for before it shows its pages: the user's name, then a Claude Code session in the bots' folder. */
export function Setup() {
  const setup = useSetup();
  const { NameUser } = useSetupCommands();
  const [editing, setEditing] = useState(false);
  /** The name the user last continued with, which closes the name step once it is the setup's. */
  const [awaited, setAwaited] = useState<string>();
  /** Whose refusal `setup.refused` is. */
  const [asked, setAsked] = useState<"name" | "claude">();
  const onName = setup.name === undefined || (editing && setup.name !== awaited);
  const session = setup.status === "starting" || setup.status === "running";
  return (
    <main className="h-dvh overflow-y-auto">
      <div
        className={cn(
          "mx-auto flex flex-col gap-6 px-6 pt-[12vh] pb-12 transition-[max-width] duration-300 motion-reduce:transition-none",
          !onName && session ? "max-w-4xl" : "max-w-md",
        )}
      >
        <p className="text-center text-base font-semibold">Botbook</p>
        <Steps
          states={[
            onName ? "current" : "done",
            onName ? (setup.status === "done" ? "done" : "todo") : "current",
          ]}
        />
        <div className="card p-8">
          {onName ? (
            <NameStep
              name={setup.name}
              error={
                asked === "name" && !NameUser.isInFlight
                  ? setup.refused
                  : undefined
              }
              sending={NameUser.isInFlight}
              onName={(name) => {
                setAwaited(name);
                if (name !== setup.name) {
                  setAsked("name");
                  NameUser({ name });
                }
              }}
            />
          ) : (
            <ClaudeStep
              error={asked === "name" ? undefined : setup.refused}
              onAsk={() => setAsked("claude")}
              onBack={() => {
                setAwaited(undefined);
                setEditing(true);
              }}
            />
          )}
        </div>
      </div>
    </main>
  );
}
