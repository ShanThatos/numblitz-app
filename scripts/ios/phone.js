// Drives an iPhone or iPad simulator through WebDriverAgent, the way a finger does.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const WDA = "http://127.0.0.1:8100";
const BUNDLE = "com.shanthatos.numblitz";
const DRIVER = "com.facebook.WebDriverAgentRunner.xctrunner";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const simctl = (...args) =>
  execFileSync("xcrun", ["simctl", ...args], {
    encoding: "utf8",
    timeout: 120_000,
    // `simctl launch` hands this to the driver.
    env: { ...process.env, SIMCTL_CHILD_USE_PORT: new URL(WDA).port },
  });

class Phone {
  constructor(udid, outDir) {
    this.udid = udid;
    this.outDir = outDir;
    this.shots = 0;
    // What was on the screen when it was last read.
    this.seen = [];
    this.spent = {};
  }

  // Adds up where the time goes, by kind of request.
  async timed(kind, run) {
    const started = Date.now();
    try {
      return await run();
    } finally {
      const sum = (this.spent[kind] ??= { times: 0, ms: 0 });
      sum.times++;
      sum.ms += Date.now() - started;
    }
  }

  timeSpent() {
    return Object.entries(this.spent)
      .sort(([, a], [, b]) => b.ms - a.ms)
      .map(
        ([kind, { times, ms }]) =>
          `${kind} ${times} times, ${(ms / 1000).toFixed(0)}s`,
      )
      .join("; ");
  }

  call(method, route, body) {
    const kind = route.replace(/^\/session\/[^/]+/, "").replace(/\?.*/, "");
    return this.timed(kind || route, () => this.request(method, route, body));
  }

  async request(method, route, body) {
    const send = () =>
      fetch(WDA + route, {
        method,
        // The driver drops idle connections after 30 seconds, and a call that
        // reuses one just then fails. So each call opens its own.
        headers: { "content-type": "application/json", connection: "close" },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(120_000),
      });
    const response = await send().catch((error) => {
      // Looking again is harmless. A tap could happen twice, so it is not sent again.
      if (method !== "GET" || error.cause?.code !== "ECONNRESET") throw error;
      console.log(`      the driver dropped a connection, asking again`);
      return send();
    });
    const { value } = await response.json();
    if (!response.ok)
      throw new Error(`${route}: ${value?.message ?? response.status}`);
    return value;
  }

  // Without Xcode beside it, which would slow the Mac down.
  startDriver(tries) {
    const log = path.resolve(`driver-${tries}.log`);
    simctl(
      ...["launch", "--terminate-running-process", `--stderr=${log}`],
      ...[this.udid, DRIVER],
    );
  }

  // The workflow installs WebDriverAgent on the simulator before this runs. When
  // a new simulator is very busy, it gives up after 30 seconds and never answers
  // ("Failed to background test runner"), so then it is started again.
  async connect() {
    const started = Date.now();
    for (let tries = 1; ; tries++) {
      this.startDriver(tries);
      const end = Date.now() + 90_000;
      let error;
      while (Date.now() < end) {
        error = await this.call("GET", "/status").then(
          () => null,
          (reason) => reason,
        );
        if (!error) break;
        await sleep(1000);
      }
      if (!error) break;
      console.log(`      the driver did not answer, try ${tries}`);
      if (tries === 4) {
        this.shot("FAIL no connection");
        throw error;
      }
    }
    console.log(
      `Connected after ${((Date.now() - started) / 1000).toFixed(0)}s`,
    );
    const { sessionId } = await this.call("POST", "/session", {
      capabilities: { alwaysMatch: {} },
    });
    this.session = `/session/${sessionId}`;
    // The quiz has a blinking cursor, so waiting for a still screen never ends.
    await this.call("POST", `${this.session}/appium/settings`, {
      settings: {
        waitForIdleTimeout: 0,
        animationCoolOffTimeout: 0,
        snapshotMaxDepth: 80,
      },
    });
  }

  // A new simulator is busy setting itself up for minutes. The app then stalls
  // in ways it never would on a phone, so wait until the screen answers quickly.
  async settle() {
    const started = Date.now();
    let quick = 0;
    while (quick < 5 && Date.now() - started < 300_000) {
      const asked = Date.now();
      await this.elements();
      quick = Date.now() - asked < 1500 ? quick + 1 : 0;
      await sleep(2000);
    }
    console.log(
      `Settled after ${((Date.now() - started) / 1000).toFixed(0)}s, load ${os.loadavg()[0].toFixed(1)}`,
    );
  }

  async launch() {
    simctl("launch", "--terminate-running-process", this.udid, BUNDLE);
    await sleep(1500);
    // On a busy Mac the driver can still see the closed app for a while.
    const end = Date.now() + 60_000;
    for (;;) {
      try {
        await this.elements();
        return;
      } catch (error) {
        const starting =
          /is not running|kAXErrorServerNotFound|is not present in the current view/.test(
            error.message,
          );
        if (!starting || Date.now() > end) throw error;
        await sleep(1000);
      }
    }
  }

  isRunning() {
    return simctl("spawn", this.udid, "launchctl", "list").includes(BUNDLE);
  }

  // What the app logged lately, such as "3m" for 3 minutes.
  log(last) {
    return simctl(
      ...["spawn", this.udid, "log", "show", "--last", last],
      ...["--style", "compact", "--predicate"],
      'process == "NumBlitz" AND subsystem == "com.facebook.react.log"',
    );
  }

  // Everything on the screen as a flat list, in drawing order.
  async elements() {
    const read = () =>
      this.call(
        "GET",
        `${this.session}/source?format=json&excluded_attributes=visible,accessible`,
      );
    const lookAt = (app) =>
      this.call("POST", `${this.session}/appium/settings`, {
        settings: { defaultActiveApplication: app },
      });
    const tree = await read().catch(async (error) => {
      // On an iPad the driver can keep looking at a part of the dock that has
      // closed, while the app is in front. Then name the app to look at.
      if (
        !/com\.apple\..* is not present in the current view/.test(error.message)
      )
        throw error;
      await lookAt(BUNDLE);
      return read().finally(() => lookAt("auto"));
    });
    const list = [];
    const walk = (node) => {
      const { x, y, width, height } = node.rect ?? {};
      list.push({
        type: node.type,
        label: String(node.label ?? node.value ?? "").trim(),
        value: node.value,
        x,
        y,
        width,
        height,
      });
      (node.children ?? []).forEach(walk);
    };
    walk(tree);
    this.seen = list;
    [this.screen] = list;
    return list;
  }

  static matches(element, wanted) {
    return wanted instanceof RegExp
      ? wanted.test(element.label)
      : element.label === wanted;
  }

  isOnScreen({ x, y, width, height }) {
    const middleX = x + width / 2;
    const middleY = y + height / 2;
    return (
      width > 0 &&
      height > 0 &&
      middleX >= 0 &&
      middleY >= 0 &&
      middleX <= this.screen.width &&
      middleY <= this.screen.height
    );
  }

  // The smallest match is the text itself, not a box around it.
  pick(elements, wanted) {
    return elements
      .filter(
        (element) => Phone.matches(element, wanted) && this.isOnScreen(element),
      )
      .sort((a, b) => a.width * a.height - b.width * b.height)[0];
  }

  async find(wanted, timeout = 60_000) {
    const end = Date.now() + timeout;
    for (;;) {
      const found = this.pick(await this.elements(), wanted);
      if (found) return found;
      if (Date.now() > end) throw new Error(`${wanted} did not appear`);
      await sleep(300);
    }
  }

  // Lists move while they load, so wait until the match stays where it is.
  async tapWhenStill(wanted) {
    let last = await this.find(wanted);
    for (let tries = 0; tries < 20; tries++) {
      await sleep(400);
      const now = await this.find(wanted);
      if (now.x === last.x && now.y === last.y) return this.tapElement(now);
      last = now;
    }
    throw new Error(`${wanted} keeps moving`);
  }

  async waitUntil(what, test, timeout = 60_000) {
    const end = Date.now() + timeout;
    while (!test(await this.elements())) {
      if (Date.now() > end) throw new Error(`${what} did not appear`);
      await sleep(300);
    }
  }

  isTablet() {
    return this.screen.width > 600;
  }

  async waitGone(wanted, timeout = 15_000) {
    const end = Date.now() + timeout;
    while (this.pick(await this.elements(), wanted)) {
      if (Date.now() > end) throw new Error(`${wanted} did not go away`);
      await sleep(300);
    }
  }

  tapAt(x, y) {
    return this.call("POST", `${this.session}/wda/tap`, { x, y });
  }

  tapElement({ x, y, width, height }) {
    return this.tapAt(x + width / 2, y + height / 2);
  }

  async tap(wanted, timeout) {
    await this.tapElement(await this.find(wanted, timeout));
  }

  // Of several with the same name, the one at the top.
  async tapFirst(wanted) {
    await this.find(wanted);
    const [first] = (await this.elements())
      .filter((x) => Phone.matches(x, wanted) && this.isOnScreen(x))
      .sort((a, b) => a.y - b.y);
    await this.tapElement(first);
  }

  // A text box shares its name with the words above it, which are smaller, so
  // `tap` would find those and the keyboard would stay closed.
  async tapBox(name) {
    let box;
    await this.waitUntil(`the text box ${name}`, (elements) => {
      box = this.pick(
        elements.filter(({ type }) => type === "TextField"),
        name,
      );
      return box;
    });
    await this.tapElement(box);
  }

  // One key at a time, because a slow simulator loses keys typed all at once.
  async type(text) {
    for (const key of text) {
      await this.call("POST", `${this.session}/wda/keys`, { value: [key] });
      await sleep(200);
    }
  }

  /**
   * Types into the text box `name`, and corrects it as a person would.
   *
   * React Native 0.88 puts the first letter back into the box a moment after it
   * was typed. A letter that arrives just then ends up behind the cursor: "Tst
   * Learnere". Rare, and only seen on very busy simulators so far. It is printed
   * each time, so that it isn't forgotten.
   */
  async fillBox(name, text) {
    for (let tries = 1; ; tries++) {
      await this.tapBox(name);
      await this.type(text);
      await sleep(500);
      const box = this.pick(
        (await this.elements()).filter(({ type }) => type === "TextField"),
        name,
      );
      if (box?.value === text) return;
      console.log(`NOTE  ${name} shows "${box?.value}" after typing "${text}"`);
      if (tries === 3) throw new Error(`${name} never showed "${text}"`);
      const found = await this.call("POST", `${this.session}/element`, {
        using: "predicate string",
        value: `type == "XCUIElementTypeTextField" AND label == "${name}"`,
      });
      const id = Object.values(found)[0];
      await this.call("POST", `${this.session}/element/${id}/clear`, {});
    }
  }

  async scroll(share = 0.5) {
    const { width, height } = this.screen;
    await this.call("POST", `${this.session}/wda/dragfromtoforduration`, {
      fromX: width / 2,
      fromY: height * 0.75,
      toX: width / 2,
      toY: height * (0.75 - share),
      duration: 0.05,
    });
    await sleep(1200);
  }

  shot(name) {
    const number = String(++this.shots).padStart(2, "0");
    const file = path.join(
      this.outDir,
      `${number}-${name.replace(/\W+/g, "-")}.jpg`,
    );
    simctl("io", this.udid, "screenshot", "--type=jpeg", file);
    return file;
  }

  async saveTree(name) {
    const rows = (await this.elements()).map(
      ({ type, label, x, y, width, height }) =>
        `${type} [${x},${y} ${width}x${height}] ${label.slice(0, 120)}`,
    );
    fs.writeFileSync(
      path.join(this.outDir, `${name.replace(/\W+/g, "-")}.txt`),
      rows.join("\n"),
    );
  }
}

module.exports = { Phone, simctl, sleep, BUNDLE };
