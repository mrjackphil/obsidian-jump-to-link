// @vitest-environment jsdom
import {beforeEach, describe, expect, it, vi} from "vitest";
import type {LinkHintBase} from "../types";
import JumpToLink from "../src/main";

type FileOpenCallback = () => void;

function setup() {
    const contentElement = document.createElement("div");
    document.body.replaceChildren(contentElement);

    const fileOpen: FileOpenCallback[] = [];
    const workspace = {
        on: vi.fn((name: string, callback: FileOpenCallback) => {
            fileOpen.push(callback);
            return {name, callback};
        }),
        offref: vi.fn((ref: {callback: FileOpenCallback}) => {
            fileOpen.splice(fileOpen.indexOf(ref.callback), 1);
        }),
        updateOptions: vi.fn(),
    };

    const plugin = Object.create(JumpToLink.prototype) as InstanceType<typeof JumpToLink>;
    const handleHotkey = vi.fn();
    Object.assign(plugin, {
        app: {workspace},
        contentElement,
        settings: {jumpToLinkIfOneLinkOnly: false},
        mode: 1,
        isLinkHintActive: false,
        prefixInfo: undefined,
        handleHotkey,
    });

    const press = (key: string) => {
        const event = new KeyboardEvent("keydown", {key, bubbles: true, cancelable: true});
        contentElement.dispatchEvent(event);
        return event;
    };

    return {plugin, contentElement, handleHotkey, workspace, fileOpen, press};
}

const links = (linkText: string): LinkHintBase[] => [
    {letter: "A", type: "internal", linkText: `${linkText}-a`},
    {letter: "B", type: "internal", linkText: `${linkText}-b`},
];

describe("handleActions", () => {
    let t: ReturnType<typeof setup>;

    beforeEach(() => {
        t = setup();
    });

    it("jumps on a hint key and then stops listening", () => {
        t.plugin.handleActions(links("first"));

        t.press("a");
        t.press("b");

        expect(t.handleHotkey).toHaveBeenCalledTimes(1);
        expect(t.handleHotkey.mock.calls[0][1]).toMatchObject({linkText: "first-a"});
        expect(t.plugin.isLinkHintActive).toBe(false);
        expect(t.fileOpen).toHaveLength(0);
    });

    it("stops listening for keys after a click", () => {
        t.plugin.handleActions(links("first"));

        t.contentElement.click();
        const event = t.press("a");

        expect(t.handleHotkey).not.toHaveBeenCalled();
        expect(event.defaultPrevented).toBe(false);
        expect(t.plugin.isLinkHintActive).toBe(false);
    });

    it("stops listening for keys when another note opens", () => {
        t.plugin.handleActions(links("first"));

        t.fileOpen[0]();
        const event = t.press("a");

        expect(t.handleHotkey).not.toHaveBeenCalled();
        expect(event.defaultPrevented).toBe(false);
        expect(t.plugin.isLinkHintActive).toBe(false);
        expect(t.fileOpen).toHaveLength(0);
    });

    it("uses only the hints of the latest activation", () => {
        t.plugin.handleActions(links("first"));
        t.contentElement.click();
        t.plugin.handleActions(links("second"));

        t.press("a");
        const after = t.press("b");

        expect(t.handleHotkey).toHaveBeenCalledTimes(1);
        expect(t.handleHotkey.mock.calls[0][1]).toMatchObject({linkText: "second-a"});
        expect(after.defaultPrevented).toBe(false);
    });
});
