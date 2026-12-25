import assert from "node:assert/strict";
import test from "node:test";
import {
  enqueueBootTask,
  getBootLog,
  resetBootScheduler,
  startBootScheduler,
} from "../lib/boot/scheduler.ts";

function busyWaitMs(ms) {
  const end = performance.now() + ms;
  while (performance.now() < end) {
    // intentional synchronous work to exceed the 8ms slice budget
  }
}

test.beforeEach(() => {
  resetBootScheduler();
});

test("executes tasks in ascending priority order with FIFO tie-breaking", async () => {
  const order = [];

  enqueueBootTask({ id: "low", priority: 80, run: () => order.push("low") });
  enqueueBootTask({ id: "high", priority: 10, run: () => order.push("high") });
  enqueueBootTask({ id: "mid-a", priority: 40, run: () => order.push("mid-a") });
  enqueueBootTask({ id: "mid-b", priority: 40, run: () => order.push("mid-b") });

  await startBootScheduler({ waitForPreloader: false });

  assert.deepEqual(order, ["high", "mid-a", "mid-b", "low"]);
  const log = getBootLog();
  assert.deepEqual(
    log.map((entry) => entry.id),
    ["high", "mid-a", "mid-b", "low"],
  );
  assert.ok(log.every((entry) => entry.status === "ok"));
});

test("deduplicates duplicate task ids before and after execution", async () => {
  let runs = 0;

  assert.equal(
    enqueueBootTask({ id: "dup", priority: 10, run: () => { runs += 1; } }),
    true,
  );
  assert.equal(
    enqueueBootTask({ id: "dup", priority: 1, run: () => { runs += 100; } }),
    false,
  );

  await startBootScheduler({ waitForPreloader: false });
  assert.equal(runs, 1);

  assert.equal(
    enqueueBootTask({ id: "dup", priority: 1, run: () => { runs += 1000; } }),
    false,
  );
  await startBootScheduler({ waitForPreloader: false });
  assert.equal(runs, 1);
});

test("yields via scheduler.yield() when slice budget exceeds 8ms", async () => {
  const originalScheduler = globalThis.scheduler;
  let yieldCount = 0;

  globalThis.scheduler = {
    yield: async () => {
      yieldCount += 1;
      await new Promise((resolve) => setTimeout(resolve, 0));
    },
  };

  try {
    const order = [];
    enqueueBootTask({
      id: "heavy-1",
      priority: 10,
      run: () => {
        order.push("heavy-1");
        busyWaitMs(12);
      },
    });
    enqueueBootTask({
      id: "heavy-2",
      priority: 20,
      run: () => {
        order.push("heavy-2");
        busyWaitMs(12);
      },
    });
    enqueueBootTask({
      id: "final",
      priority: 30,
      run: () => {
        order.push("final");
      },
    });

    await startBootScheduler({ waitForPreloader: false });

    assert.deepEqual(order, ["heavy-1", "heavy-2", "final"]);
    assert.ok(
      yieldCount >= 2,
      `expected at least 2 yields after >8ms slices, got ${yieldCount}`,
    );
  } finally {
    globalThis.scheduler = originalScheduler;
  }
});

test("isolates failing tasks and continues draining the queue", async () => {
  const ran = [];

  enqueueBootTask({
    id: "boom",
    priority: 10,
    run: () => {
      ran.push("boom");
      throw new Error("boom failure");
    },
  });
  enqueueBootTask({
    id: "after-boom",
    priority: 20,
    run: () => {
      ran.push("after-boom");
    },
  });

  await startBootScheduler({ waitForPreloader: false });

  assert.deepEqual(ran, ["boom", "after-boom"]);
  const log = getBootLog();
  assert.equal(log[0].status, "error");
  assert.equal(log[0].error, "boom failure");
  assert.equal(log[1].status, "ok");
});

test("waits for preloader:done when documentElement.dataset.preloader is on", async () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const listeners = new Map();

  globalThis.document = {
    documentElement: {
      dataset: { preloader: "on" },
    },
  };
  globalThis.window = {
    addEventListener(name, fn) {
      listeners.set(name, fn);
    },
    removeEventListener(name, fn) {
      if (listeners.get(name) === fn) listeners.delete(name);
    },
  };

  try {
    let executed = false;
    enqueueBootTask({
      id: "after-preloader",
      priority: 10,
      run: () => {
        executed = true;
      },
    });

    const p = startBootScheduler({ waitForPreloader: true });
    await new Promise((resolve) => setTimeout(resolve, 25));
    assert.equal(executed, false);

    const onDone = listeners.get("preloader:done");
    assert.equal(typeof onDone, "function");
    onDone();

    await p;
    assert.equal(executed, true);
  } finally {
    globalThis.window = originalWindow;
    globalThis.document = originalDocument;
  }
});
