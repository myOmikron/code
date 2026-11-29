import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Attachment, AttachmentTrigger } from "./attachment";

const pdf = new File(["%PDF"], "report.pdf", { type: "application/pdf" });
const png = new File(["png"], "photo.PNG", { type: "image/png" });
const text = new File(["text"], "notes.txt", { type: "text/plain" });
const unknown = new File(["?"], "blob.bin", { type: "" });

function drop(target: HTMLElement, files: File[]) {
    fireEvent.drop(target, { dataTransfer: { files, types: ["Files"] } });
}

describe("AttachmentTrigger with onSelectFiles", () => {
    it("passes on the dropped files matching accept, and those of unknown type", () => {
        const onSelectFiles = vi.fn();
        render(
            <Attachment state={"idle"}>
                <AttachmentTrigger
                    onSelectFiles={onSelectFiles}
                    accept={".pdf, image/*"}
                    multiple
                    aria-label={"Select"}
                />
            </Attachment>,
        );

        drop(screen.getByRole("button", { name: "Select" }), [pdf, png, text, unknown]);

        expect(onSelectFiles).toHaveBeenCalledExactlyOnceWith([pdf, png, unknown]);
    });

    it("passes on only the first accepted file unless multiple is set", () => {
        const onSelectFiles = vi.fn();
        render(
            <Attachment state={"idle"}>
                <AttachmentTrigger onSelectFiles={onSelectFiles} accept={"image/png"} aria-label={"Select"} />
            </Attachment>,
        );

        drop(screen.getByRole("button", { name: "Select" }), [text, png, unknown]);

        expect(onSelectFiles).toHaveBeenCalledExactlyOnceWith([png]);
    });

    it("is not called when no dropped file is accepted", () => {
        const onSelectFiles = vi.fn();
        render(
            <Attachment state={"idle"}>
                <AttachmentTrigger onSelectFiles={onSelectFiles} accept={".pdf"} aria-label={"Select"} />
            </Attachment>,
        );

        drop(screen.getByRole("button", { name: "Select" }), [text, png]);

        expect(onSelectFiles).not.toHaveBeenCalled();
    });

    it("ignores drops while the attachment is disabled", () => {
        const onSelectFiles = vi.fn();
        render(
            <Attachment state={"idle"} disabled>
                <AttachmentTrigger onSelectFiles={onSelectFiles} aria-label={"Select"} />
            </Attachment>,
        );

        const trigger = screen.getByRole("button", { name: "Select" }) as HTMLButtonElement;
        drop(trigger, [pdf]);

        expect(trigger.disabled).toBe(true);
        expect(onSelectFiles).not.toHaveBeenCalled();
    });
});

describe("AttachmentTrigger with onDownload", () => {
    it("is busy and ignores further clicks until the download settles", async () => {
        const user = userEvent.setup();
        let finish = () => {};
        const onDownload = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
        render(
            <Attachment>
                <AttachmentTrigger onDownload={onDownload} aria-label={"Download"} />
            </Attachment>,
        );
        const trigger = screen.getByRole("button", { name: "Download" });

        await user.click(trigger);
        expect(trigger.getAttribute("aria-busy")).toBe("true");
        await user.click(trigger);
        expect(onDownload).toHaveBeenCalledOnce();

        await act(async () => finish());
        expect(trigger.getAttribute("aria-busy")).toBe("false");
        await user.click(trigger);
        expect(onDownload).toHaveBeenCalledTimes(2);
    });
});
