import { defineHandler } from "stelisjs";
import { writeUserNote } from "../bots/user.ts";
import { NameUser } from "../commands/commands.ts";
import { UserNamed } from "../events/events.ts";
import { setup } from "../projections/setup.ts";

/** Before the setup has a folder, `SetUpClaude` writes the name there instead. */
export default defineHandler({
  trigger: NameUser,
  handler: async ({ payload }, { getState, emit }) => {
    const name = payload.name.replace(/\s+/g, " ");
    const done = await getState(setup);
    if (done.status === "done") {
      await writeUserNote(done.folder, name);
    }
    await emit(UserNamed.create({ name }));
  },
});
