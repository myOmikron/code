import { Api } from "src/api/api";
import type { CollectionResponse } from "src/api/generated";
import { defaultDraft } from "src/context/scanner-session-context";
import { activeSessionUuid, rememberActiveSession } from "src/utils/scan-session";

/**
 * Points the scanner's open session at a collection, opening a session where there is none. The
 * scanner is a Classic page and reads its sessions only once it opens over the Workspace.
 *
 * @param collection the collection to scan into
 */
export async function aimScanner(collection: CollectionResponse): Promise<void> {
    const { sessions } = await Api.scannerSessions.quiet.list();
    const session = sessions.find((one) => one.uuid === activeSessionUuid()) ?? sessions[0];
    if (session === undefined) {
        const draft = { ...defaultDraft(), name: collection.name, collection: collection.uuid };
        rememberActiveSession((await Api.scannerSessions.create(draft)).uuid);
        return;
    }
    await Api.scannerSessions.update(session.uuid, {
        name: session.name,
        color: session.color,
        icon: session.icon,
        collection: collection.uuid,
    });
}
