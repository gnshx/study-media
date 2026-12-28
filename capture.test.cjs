const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");

test("offline capture retries once and clears acknowledged links", async () => {
  let click,
    retry,
    online = false;
  const queue = {},
    posted = [];
  const chrome = {
    action: {
      onClicked: {
        addListener(fn) {
          click = fn;
        },
      },
      setBadgeText() {},
    },
    storage: {
      local: {
        get() {
          return { ...queue };
        },
        set(data) {
          Object.assign(queue, data);
        },
        remove(id) {
          delete queue[id];
        },
      },
    },
    alarms: {
      create() {},
      onAlarm: {
        addListener(fn) {
          retry = fn;
        },
      },
    },
  };
  const fetch = async (_, request) => {
    if (!online) throw Error("Offline");
    posted.push(JSON.parse(request.body).items[0].url);
    return { ok: true };
  };
  vm.runInNewContext(fs.readFileSync("extension/capture.js", "utf8"), {
    chrome,
    fetch,
  });
  const url = "https://example.com/resource";
  await click({ url });
  await click({ url });
  assert.equal(Object.keys(queue).length, 1);
  online = true;
  await retry();
  await retry();
  assert.deepEqual(posted, [url]);
  assert.deepEqual(queue, {});
});
