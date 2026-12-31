import { Skeleton } from "components";

/** @returns what stands in while a Tab reads what it shows */
export function TabLoading() {
    return (
        <div className={"flex flex-col gap-3 p-4"} aria-busy={true}>
            <Skeleton variant={"text"} width={"40%"} />
            <Skeleton variant={"card"} />
        </div>
    );
}
