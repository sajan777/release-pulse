import env from "./env.ts";
import app from "./server.ts";

app.listen(env.PORT, () => {
  console.log(`ReleasePulse backend listening on http://localhost:${env.PORT}`);
});
