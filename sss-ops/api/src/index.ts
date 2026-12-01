import { createApp } from "./app.js";
import { env } from "./lib/env.js";
createApp().listen(env.PORT, () => console.log(`SSS Ops API on :${env.PORT}`));
