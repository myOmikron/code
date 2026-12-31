// Measures the prototype in the system's Chromium over the DevTools protocol, mouse and emulated
// touch. Run: node prototype/workspace/evidence.mjs <flexlayout|dockview> <mouse|touch> (starts its own server)
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "vite";

const lib = process.argv[2] ?? "flexlayout";
const flex = lib === "flexlayout";
const part = process.argv[3] ?? "mouse";
const out = mkdtempSync(join(tmpdir(), `evidence-${lib}-`));
// Own ports per library and part, so all can be measured at the same time
const offset = (flex ? 0 : 1) + (part === "touch" ? 2 : 0);
const [port, debugPort] = [5201 + offset, 9333 + offset];
const server = await createServer({
    configFile: new URL("vite.config.ts", import.meta.url).pathname,
    cacheDir: `${out}/vite`,
    server: { port },
});
await server.listen();
const base = `http://localhost:${port}/${lib}`;
const flags = [
    "--headless=new",
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${out}/profile`,
    "--no-sandbox",
];
flags.push(
    "--enable-touch-drag-drop",
    "--enable-features=TouchDragAndContextMenu",
    "--touch-events=enabled",
    "--window-size=1280,800",
    "about:blank",
);
const chrome = spawn("chromium", flags, { stdio: "ignore" });
process.on("exit", () => chrome.kill());
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

let target;
for (let i = 0; i < 75 && !target; i++) {
    await sleep(200);
    const pages = await fetch(`http://localhost:${debugPort}/json`).then(
        (r) => r.json(),
        () => [],
    );
    target = pages.find((page) => page.type === "page");
}
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((done) => (socket.onopen = done));
let next = 0;
const pending = new Map();
let dragData;
const errors = [];
socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) pending.get(message.id)(message);
    if (process.env.TRACE && /navigat|crash|destroyed|dragIntercepted/i.test(message.method ?? ""))
        console.log("trace", Date.now() % 100000, message.method, JSON.stringify(message.params).slice(0, 220));
    if (message.method === "Input.dragIntercepted") dragData = message.params.data;
    if (message.method === "Runtime.exceptionThrown")
        errors.push(message.params.exceptionDetails.exception?.description?.slice(0, 300));
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error")
        errors.push(
            message.params.args
                .map((arg) => arg.value ?? arg.description)
                .join(" ")
                .slice(0, 300),
        );
};
const send = (method, params = {}) =>
    new Promise((done) => {
        pending.set(++next, (m) => done(m.error ? { failed: m.error.message } : m.result));
        socket.send(JSON.stringify({ id: next, method, params }));
    });
const run = async (expression) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
        expression,
        returnByValue: true,
        awaitPromise: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception.description);
    return result.value;
};
const shot = async (name) =>
    writeFileSync(join(out, `${name}.png`), (await send("Page.captureScreenshot")).data, "base64");
const say = (name, value) => console.log(`${name}: ${typeof value === "string" ? value : JSON.stringify(value)}`);

await send("Page.enable");
await send("Runtime.enable");
const go = async (path) => {
    await send("Page.navigate", { url: base + path });
    await sleep(2500);
};
await go("/");

const tabs = flex ? ".flexlayout__tab_button, .flexlayout__border_button" : ".dv-tab";
await run(`window.rect = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } };
window.tab = (name) => [...document.querySelectorAll(${JSON.stringify(tabs)})].find((el) => el.textContent.startsWith(name));
window.probe = (name) => document.querySelector('[data-probe="' + name + '"]');
window.state = (name) => { const p = probe(name); return p && { head: p.querySelector("p").textContent, note: p.querySelector("[data-note]").value,
  filter: p.querySelector("input").value, scroll: Math.round(p.querySelector("[data-list]").scrollTop), x: Math.round(p.getBoundingClientRect().x), shown: p.checkVisibility({visibilityProperty: true}) && p.getBoundingClientRect().width > 0 } }; 0`);
const at = async (expression) => {
    const r = await run(`rect(${expression})`);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2, ...{ left: r.x, top: r.y, w: r.w, h: r.h } };
};
const mouse = (type, p, extra = {}) =>
    send("Input.dispatchMouseEvent", { type, x: p.x, y: p.y, button: "left", clickCount: 1, ...extra });
const click = async (p, extra) => {
    await mouse("mousePressed", p, extra);
    await mouse("mouseReleased", p, extra);
    await sleep(400);
};
/** Drags with the mouse. Headless Chromium hands native drags to the protocol, which drops them. */
const drag = async (from, to) => {
    dragData = undefined;
    await send("Input.setInterceptDrags", { enabled: true });
    await mouse("mousePressed", from);
    for (const step of [5, 12, 20])
        await mouse("mouseMoved", { x: from.x + step, y: from.y + step / 4 }, { buttons: 1 });
    await sleep(200);
    const native = dragData !== undefined;
    for (const share of [0.3, 0.7, 0.95, 1]) {
        const p = { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
        if (native)
            await send("Input.dispatchDragEvent", {
                type: share === 0.3 ? "dragEnter" : "dragOver",
                ...p,
                data: dragData,
            });
        else await mouse("mouseMoved", p, { buttons: 1 });
        await sleep(120);
    }
    if (native) await send("Input.dispatchDragEvent", { type: "drop", ...to, data: dragData });
    await mouse("mouseReleased", to);
    await send("Input.setInterceptDrags", { enabled: false });
    await sleep(700);
    return native ? "HTML5 drag" : "pointer drag";
};
const url = () => run("location.pathname + location.search + ' [' + history.state?.tab + ']'");
const back = async () => {
    await run("history.back()");
    await sleep(500);
};

const helpers = `window.probe = (name) => document.querySelector('[data-probe="' + name + '"]')`;

if (part === "mouse") {
    await shot("1-start");
    say("start url", await url());

    // State while moved and hidden
    await run(
        `(() => { const p = probe("atraxa / cards"); p.querySelector("[data-note]").value = "my note"; [...p.querySelectorAll("button")].forEach((b) => b.click()); p.querySelector("[data-list]").scrollTop = 900; })()`,
    );
    await sleep(300);
    say("state before", await run(`state("atraxa / cards")`));
    const other = await at(`tab("Binder")`);
    say(
        "drag cards into the other group",
        await drag(await at(`tab("Atraxa: cards")`), { x: other.left + other.w - 3, y: other.y }),
    );
    say("state after move", await run(`state("atraxa / cards")`));
    await click(await at(`tab("Binder")`));
    say("hidden", await run(`state("atraxa / cards")`));
    await click(await at(`tab("Atraxa: cards")`));
    say("shown again", await run(`state("atraxa / cards")`));
    const area = await at(`probe("atraxa / cards")`);
    say("drag cards to split", await drag(await at(`tab("Atraxa: cards")`), { x: area.x, y: area.top + area.h - 25 }));
    say("state after split", await run(`state("atraxa / cards")`));
    await shot("2-split");
    const edge = await at(`tab("Atraxa: statistics")`);
    say(
        "drag cards to the right edge",
        await drag(await at(`tab("Atraxa: cards")`), { x: edge.x, y: edge.top + edge.h - 4 }),
    );
    await run(`dock.activate("a-cards")`);
    await sleep(500);
    say("state at the edge", await run(`state("atraxa / cards")`));
    await shot("3-edge");
    await sleep(7000);
    say("request after all moves", await run(`state("atraxa / cards")?.head`));

    // Undo
    for (let i = 0; i < 3; i++) {
        await run(`[...document.querySelectorAll("header button")].find((b) => b.textContent === "Undo").click()`);
        await sleep(400);
    }
    say("after three undos", await run(`state("atraxa / cards")`));
    await shot("4-undone");

    // URL
    await run(`dock.activate("k-cards")`);
    await sleep(400);
    say("url after focusing krenko", await url());
    await run(`probe("krenko / cards").querySelectorAll("li a")[1].click()`);
    await sleep(400);
    say("url after a link in krenko", await url());
    await run(`dock.activate("binder")`);
    await sleep(400);
    say("url after focusing binder", await url());
    await run(`probe("collection binder").querySelectorAll("li a")[3].click()`);
    await sleep(400);
    say("url after a link in binder", await url());
    await back();
    say("url after back", await url());
    await back();
    say("url after back again", await url());
    say("krenko", await run(`state("krenko / cards")`));
    say(
        "mounted so far",
        await run(
            `Math.max(...[...document.querySelectorAll("[data-probe]")].map((p) => +p.textContent.match(/#(\\d+)/)[1]))`,
        ),
    );

    // Preview
    await run(`[...document.querySelectorAll("li button")].find((b) => b.textContent === "yuriko").click()`);
    await sleep(500);
    await run(`[...document.querySelectorAll("li button")].find((b) => b.textContent === "talrand").click()`);
    await sleep(500);
    say("preview replaced", await run(`[!!tab("yuriko"), !!tab("talrand")]`));
    await run(
        `[...document.querySelectorAll("li button")].find((b) => b.textContent === "talrand").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))`,
    );
    await sleep(500);
    await run(`[...document.querySelectorAll("li button")].find((b) => b.textContent === "meren").click()`);
    await sleep(500);
    say("kept after a double click", await run(`[!!tab("talrand"), !!tab("meren")]`));

    // Menu
    await click(await at(`tab("talrand")`), { button: "right" });
    say(
        "menu",
        await run(
            `(document.querySelector(${JSON.stringify(flex ? ".flexlayout__popup_menu" : ".dv-context-menu")})?.innerText ?? "none").replaceAll("\\n", " | ")`,
        ),
    );
    await shot("5-menu");
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await sleep(300);

    // Edges: collapse, expand, resize
    const width = `Math.round(document.querySelector("li button").closest("ul").getBoundingClientRect().width)`;
    say("left edge width", await run(width));
    const split = await run(`rect(document.querySelector("li button").closest("ul"))`);
    const grip = flex ? 2 : 0;
    await mouse("mousePressed", { x: split.x + split.w + grip, y: 400 });
    for (const dx of [20, 60, 100])
        await mouse("mouseMoved", { x: split.x + split.w + 2 + dx, y: 400 }, { buttons: 1 });
    await mouse("mouseReleased", { x: split.x + split.w + 102, y: 400 });
    await sleep(500);
    say("left edge width after dragging its splitter 100 px", await run(width));
    await click(await at(`tab("Explorer")`));
    const explorer = `document.querySelector("li button").checkVisibility({ visibilityProperty: true }) && ${width} > 40`;
    say("explorer shown after a click on its tab", await run(explorer));
    await click(await at(`tab("Explorer")`));
    say("explorer shown after another click", await run(explorer));

    // Save, reload, load
    await run(`probe("krenko / cards").querySelectorAll("li a")[5].click()`);
    await sleep(300);
    await run(`[...document.querySelectorAll("header button")].find((b) => b.textContent === "Save").click()`);
    const names = `[...document.querySelectorAll(${JSON.stringify(tabs)})].map((el) => el.textContent.replace("⋮", "")).join(" | ")`;
    const saved = await run(names);
    await go("/decks/atraxa/history");
    say("deep link", await url());
    await run(helpers);
    await run(`[...document.querySelectorAll("header button")].find((b) => b.textContent === "Load").click()`);
    await sleep(1000);
    const strip = `(json) => JSON.stringify(JSON.parse(json), (key, value) => (["active", "activeGroup", "href"].includes(key) ? undefined : value))`;
    say("same tabs after loading", (await run(names)) === saved);
    say(
        "same splits, sizes and edges after loading",
        await run(`(${strip})(localStorage["PROTOTYPE-770-wipe-me-${lib}"]) === (${strip})(dock.save())`),
    );
    say(
        "krenko after loading",
        await run(
            `(dock.activate("k-cards"), new Promise((r) => setTimeout(() => r(probe("krenko / cards")?.querySelector("p").textContent), 500)))`,
        ),
    );
}

if (part === "touch") {
    // Touch, emulated: a hint only, the devices decide
    await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    await send("Emulation.setEmulatedMedia", {
        features: [
            { name: "pointer", value: "coarse" },
            { name: "hover", value: "none" },
        ],
    });
    await go("/");
    const touchHelpers = `window.tab = (name) => [...document.querySelectorAll(${JSON.stringify(tabs)})].find((el) => el.textContent.startsWith(name)); window.rect = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } }; window.seen = []; for (const n of ["dragstart","drop","dragend","contextmenu","pointercancel","touchcancel"]) addEventListener(n, () => seen.push(n), true); ${helpers}`;
    await run(touchHelpers);
    const touch = (type, p) => send("Input.dispatchTouchEvent", { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });
    const swipe = async (from, to, hold) => {
        dragData = undefined;
        await send("Input.setInterceptDrags", { enabled: true });
        await touch("touchStart", from);
        await sleep(hold);
        for (let i = 1; i <= 12; i++) {
            await touch("touchMove", {
                x: from.x + ((to.x - from.x) * i) / 12,
                y: from.y + ((to.y - from.y) * i) / 12,
            });
            await sleep(40);
        }
        await sleep(200);
        await touch("touchEnd");
        await sleep(700);
    };
    const group = `[...document.querySelectorAll(${JSON.stringify(tabs)})].map((el) => el.textContent.replace("⋮", "")).join(" | ")`;
    const before = await run(group);
    const binder = await at(`tab("Binder")`);
    await swipe(await at(`tab("Krenko: cards")`), { x: binder.left + binder.w - 3, y: binder.y }, flex ? 900 : 350);
    say("touch: long press and drag", {
        nativeDragStarted: dragData !== undefined,
        moved: dragData ? "a native drag started, its drop is not simulated" : (await run(group)) !== before,
        events: await run("seen.splice(0)"),
    });
    await shot("6-touch");
    await touch("touchStart", await at(`tab("Krenko: cards")`));
    await sleep(1200);
    await touch("touchEnd");
    await sleep(400);
    say("touch: long press and release", {
        menu: await run(
            `!!document.querySelector(${JSON.stringify(flex ? ".flexlayout__popup_menu" : ".dv-context-menu")})`,
        ),
        events: await run("seen.splice(0)"),
    });
    await send("Page.reload");
    await sleep(2000);
    await run(touchHelpers);
    await run(`dock.activate("a-cards")`);
    await sleep(500);
    const list = await at(`probe("atraxa / cards")?.querySelector("[data-list]")`);
    const order = await run(group);
    await swipe({ x: list.x, y: list.y + 100 }, { x: list.x, y: list.y - 200 }, 0);
    say("touch: swipe on the list", {
        scrolled: await run(`Math.round(probe("atraxa / cards").querySelector("[data-list]").scrollTop)`),
        tabsUnchanged: (await run(group)) === order,
        events: await run("seen.splice(0)"),
    });
    const strip = await at(`tab("Atraxa: goldfish")`);
    const place = `Math.round(rect(tab("Atraxa: cards")).x)`;
    const placeBefore = await run(place);
    await swipe(strip, { x: strip.x - 150, y: strip.y }, 0);
    say("touch: swipe on the tab strip", {
        scrolledBy: placeBefore - (await run(place)),
        tabsUnchanged: (await run(group)) === order,
        events: await run("seen.splice(0)"),
    });
}

say("errors", [...new Set(errors)]);
say("screenshots", out);
chrome.kill();
await server.close();
process.exit(0);
