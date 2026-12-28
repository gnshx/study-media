// Queue locally until the signed-in web app acknowledges each URL.
const origin = "http://127.0.0.1:3000";
async function flush() {
  const queue = await chrome.storage.local.get(null);
  for (const [id, item] of Object.entries(queue)) {
    try {
      const response = await fetch(origin + "/api/import", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-Study": "1" },
        body: JSON.stringify({ items: [item] }),
      });
      if (response.ok) await chrome.storage.local.remove(id);
    } catch {
      break;
    }
  }
  const left = Object.keys(await chrome.storage.local.get(null)).length;
  await chrome.action.setBadgeText({ text: left ? String(left) : "" });
}
chrome.action.onClicked.addListener(async (tab) => {
  if (!/^https?:\/\//.test(tab.url)) return;
  await chrome.storage.local.set({
    [tab.url]: { url: tab.url, title: (tab.title || tab.url).slice(0, 300) },
  });
  await flush();
});
chrome.alarms.create("retry", { periodInMinutes: 5 });
chrome.alarms.onAlarm.addListener(flush);
