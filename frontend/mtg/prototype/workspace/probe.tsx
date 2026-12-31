import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { log } from "./log";
import type { ProbeSearch } from "./tab-routes";

const NAMES = ["Goblin Guide", "Sol Ring", "Llanowar Elves", "Counterspell", "Goblin Matron", "Swords to Plowshares"];
const CARDS = Array.from({ length: 240 }, (_, i) => ({ id: i + 1, name: `${NAMES[i % NAMES.length]} ${i + 1}` }));
let mounts = 0;

/** A view that shows everything a Tab could lose: search, local state, scroll position, a request */
export function Probe() {
    const params = useParams({ strict: false });
    const search: ProbeSearch = useSearch({ strict: false });
    const navigate = useNavigate();
    const title = params.deck ? `${params.deck} / ${params.view}` : `collection ${params.collection}`;

    const [mount] = useState(() => ++mounts);
    const [taps, setTaps] = useState(0);
    const [request, setRequest] = useState("idle");
    const abort = useRef<AbortController>(undefined);

    useEffect(() => {
        log(`mounted ${title} (#${mount})`);
        return () => {
            log(`UNMOUNTED ${title} (#${mount})`);
            abort.current?.abort();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function start() {
        abort.current = new AbortController();
        setRequest("running");
        try {
            await fetch("/api/slow?ms=8000", { signal: abort.current.signal });
            setRequest("finished");
            log(`request finished in ${title}`);
        } catch {
            setRequest("ABORTED");
        }
    }

    const cards = CARDS.filter((card) => card.name.toLowerCase().includes((search.q ?? "").toLowerCase()));
    const field = "min-w-0 flex-1 rounded border border-zinc-400 dark:border-zinc-600 px-2 py-1";
    const button = "rounded bg-zinc-200 px-2 py-1 dark:bg-zinc-700";
    return (
        <div className={"flex h-full flex-col gap-2 p-2 text-sm"} data-probe={title}>
            <p>
                <b>{title}</b> · mount #{mount} · taps <span data-taps>{taps}</span> · request{" "}
                <span data-request>{request}</span> · card {search.card ?? "none"}
            </p>
            <div className={"flex flex-wrap gap-2"}>
                <input
                    className={field}
                    placeholder={"Filter (in the URL)"}
                    value={search.q ?? ""}
                    onChange={(event) =>
                        void navigate({
                            to: ".",
                            search: { ...search, q: event.target.value || undefined },
                            replace: true,
                        })
                    }
                />
                <input className={field} placeholder={"Note (local state)"} data-note />
                <button className={button} onClick={() => void start()}>
                    8 s request
                </button>
                <button className={button} onClick={() => setTaps(taps + 1)}>
                    Tap
                </button>
            </div>
            <ul className={"min-h-0 flex-1 overflow-auto"} data-list>
                {cards.map((card) => (
                    <li key={card.id}>
                        <Link
                            to={"."}
                            search={{ ...search, card: card.id }}
                            className={
                                "block py-1.5 " + (card.id === search.card ? "bg-lime-200 dark:bg-lime-900" : "")
                            }
                        >
                            {card.name}
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}
