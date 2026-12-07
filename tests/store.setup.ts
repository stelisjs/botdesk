import { setupApp } from "stelisjs/testing";
import { afterEach, beforeEach } from "vitest";
import config from "../stelis.config.ts";
import { store } from "../ui/botbook/store.ts";

setupApp(config, { beforeEach, afterEach }, { store });
