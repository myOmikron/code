import { Ring, Text } from "../lib/main.ts";

/**
 * The child route of the showcase, shown by the `Outlet` once it has loaded
 */
export default function Gate() {
    return (
        <div className={"flex items-center gap-4"}>
            <Ring chevrons={9} className={"size-12"} />
            <Text>Child route loaded: the gate is open.</Text>
        </div>
    );
}
