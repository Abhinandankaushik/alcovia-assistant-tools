import { createApp } from './app.js';

const port = Number(process.env.PORT) || 3000;
const { app, store } = createApp();

if (store.data.issues.length) {
  console.log(`Cleaned ${store.data.issues.length} data issues on load:`);
  for (const issue of store.data.issues) console.log(`  - ${issue}`);
}

app.listen(port, () => {
  console.log(`alcovia-assistant-tools listening on http://localhost:${port}`);
});
