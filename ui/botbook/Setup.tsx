import { useState } from "react";
import { SessionTerminal } from "stelisjs/react";
import { SETUP_STOPPED } from "../../projections/setup.ts";
import { Button } from "./components/ui/button.tsx";
import { Input } from "./components/ui/input.tsx";
import { desktop, type Desktop } from "./desktop.ts";
import { useSetup, useSetupCommands } from "./setupStore.ts";

export function Setup() {
  const setup = useSetup();
  const { SetUpClaude } = useSetupCommands();
  const [folder, setFolder] = useState("folder" in setup ? setup.folder : "");
  const running = setup.status === "running" || SetUpClaude.isInFlight;
  const error = running
    ? undefined
    : (setup.refused ??
      (setup.status === "failed" ? SETUP_STOPPED : undefined));
  const bridge = desktop();
  const choose = async (picker: Desktop) => {
    const chosen = await picker.pickFolder(folder || undefined);
    if (chosen !== undefined) {
      setFolder(chosen);
      SetUpClaude({ folder: chosen });
    }
  };
  const describedBy = error === undefined ? undefined : "setup-error";
  const alert = error !== undefined && (
    <p id="setup-error" role="alert" className="text-destructive">
      {error}
    </p>
  );
  return (
    <main className="h-dvh overflow-y-auto">
      <div className="mx-auto flex max-w-4xl flex-col gap-4 px-6 pt-12 pb-8">
        <h1 className="text-base font-medium">Setting up Claude</h1>
        <p className="max-w-2xl text-muted-foreground">
          Botbook starts Claude Code once in the folder your bots will work in
          and asks it to write a file there. Answer what Claude Code asks in the
          terminal below, such as whether you trust the folder or how you log
          in.
        </p>
        {bridge === undefined ? (
          <form
            className="flex max-w-2xl flex-col gap-1.5"
            onSubmit={(event) => {
              event.preventDefault();
              SetUpClaude({ folder });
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
                aria-invalid={error !== undefined}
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
            className="flex max-w-2xl flex-col gap-1.5"
          >
            <span id="setup-folder-label" className="font-medium">
              Folder
            </span>
            <div className="flex min-w-0 items-center gap-2">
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
                  onClick={() => SetUpClaude({ folder })}
                >
                  Start again
                </Button>
              )}
              {folder !== "" && (
                <code id="setup-folder" className="truncate">
                  {folder}
                </code>
              )}
            </div>
            {alert}
          </div>
        )}
        {(setup.status === "running" || setup.status === "failed") && (
          <section aria-label="Claude Code" className="grid gap-2">
            <p className="text-muted-foreground">
              {setup.status === "running"
                ? "Claude Code runs in this terminal. Click it to type."
                : "Claude Code ran in this terminal."}
            </p>
            <div className="h-[30rem] rounded-lg bg-[#282c34] p-2 [&_.terminal]:h-full">
              <SessionTerminal
                key={setup.runId}
                runId={setup.runId}
                running={setup.status === "running"}
              />
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
