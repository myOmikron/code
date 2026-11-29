import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SortingState } from "@tanstack/react-table";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { createColumnHelper, DataTable, dataTablePageNumbers, useDataTable } from "./data-table";

type Device = {
    name: string;
    tenant: string;
    kind: string;
};

const devices: Device[] = [
    { name: "laptop-ben", tenant: "Acme", kind: "Client" },
    { name: "edge-north", tenant: "Contoso", kind: "Server" },
    { name: "gateway-01", tenant: "Acme", kind: "Server" },
    { name: "bastion", tenant: "Initech", kind: "Server" },
    { name: "desktop-clara", tenant: "Contoso", kind: "Client" },
];

const columnHelper = createColumnHelper<Device>();
const columns = columnHelper.columns([
    columnHelper.accessor("name", { header: "Name" }),
    columnHelper.accessor("tenant", { header: "Tenant" }),
    columnHelper.accessor("kind", { header: "Kind" }),
]);

type HarnessProps = {
    data?: Device[];
    initialSorting?: SortingState;
    groupBy?: string[];
    pageSize?: number;
    initialPage?: number;
    onPageChange?: (pageIndex: number) => void;
};

function Harness(props: HarnessProps) {
    const [pageIndex, setPageIndex] = React.useState(props.initialPage ?? 0);
    const { table, isGrouped, setGrouping } = useDataTable({
        data: props.data ?? devices,
        columns,
        initialSorting: props.initialSorting,
        groupBy: props.groupBy,
        pageIndex,
        onPageChange: (index) => {
            props.onPageChange?.(index);
            setPageIndex(index);
        },
        pageSize: props.pageSize,
    });
    return (
        <>
            <input aria-label={"Search"} onChange={(e) => table.setGlobalFilter(e.target.value)} />
            <button type={"button"} onClick={() => setGrouping(!isGrouped)}>
                Toggle grouping
            </button>
            <DataTable table={table} groupBy={isGrouped ? props.groupBy : undefined} />
        </>
    );
}

function shownNames() {
    const [, ...rows] = within(screen.getByRole("table")).getAllByRole("row");
    return rows.map((row) => within(row).getAllByRole("cell")[0]!.textContent);
}

function header(name: string) {
    return screen.getByRole("columnheader", { name });
}

describe("useDataTable and DataTable", () => {
    it("orders the rows by the initial sorting", () => {
        render(<Harness initialSorting={[{ id: "name", desc: false }]} />);

        expect(shownNames()).toEqual(["bastion", "desktop-clara", "edge-north", "gateway-01", "laptop-ben"]);
        expect(header("Name").getAttribute("aria-sort")).toBe("ascending");
    });

    it("cycles a header through ascending and descending, then back to the initial sorting", async () => {
        const user = userEvent.setup();
        render(<Harness initialSorting={[{ id: "name", desc: false }]} />);

        await user.click(screen.getByRole("button", { name: "Tenant" }));
        expect(header("Tenant").getAttribute("aria-sort")).toBe("ascending");
        expect(header("Name").getAttribute("aria-sort")).toBeNull();
        expect(shownNames().slice(0, 2).sort()).toEqual(["gateway-01", "laptop-ben"]);

        await user.click(screen.getByRole("button", { name: "Tenant" }));
        expect(header("Tenant").getAttribute("aria-sort")).toBe("descending");
        expect(shownNames()[0]).toBe("bastion");

        await user.click(screen.getByRole("button", { name: "Tenant" }));
        expect(header("Tenant").getAttribute("aria-sort")).toBeNull();
        expect(header("Name").getAttribute("aria-sort")).toBe("ascending");
        expect(shownNames()).toEqual(["bastion", "desktop-clara", "edge-north", "gateway-01", "laptop-ben"]);
    });

    it("reverses the fallback sorting on the first click of its column", async () => {
        const user = userEvent.setup();
        render(<Harness initialSorting={[{ id: "name", desc: false }]} />);

        await user.click(screen.getByRole("button", { name: "Tenant" }));
        await user.click(screen.getByRole("button", { name: "Tenant" }));
        await user.click(screen.getByRole("button", { name: "Tenant" }));
        await user.click(screen.getByRole("button", { name: "Name" }));

        expect(header("Name").getAttribute("aria-sort")).toBe("descending");
        expect(shownNames()[0]).toBe("laptop-ben");
    });

    it("sorts a descending initial column ascending on its first click", async () => {
        const user = userEvent.setup();
        render(<Harness initialSorting={[{ id: "name", desc: true }]} />);

        await user.click(screen.getByRole("button", { name: "Name" }));

        expect(header("Name").getAttribute("aria-sort")).toBe("ascending");
        expect(shownNames()[0]).toBe("bastion");
    });

    it("keeps the rows of a group together and separates the groups", async () => {
        const user = userEvent.setup();
        const { container } = render(<Harness initialSorting={[{ id: "name", desc: false }]} groupBy={["tenant"]} />);

        expect(shownNames()).toEqual(["gateway-01", "laptop-ben", "desktop-clara", "edge-north", "bastion"]);
        expect(container.querySelectorAll("[data-slot=data-table-group-separator]")).toHaveLength(2);

        await user.click(screen.getByRole("button", { name: "Name" }));
        expect(shownNames()).toEqual(["laptop-ben", "gateway-01", "edge-north", "desktop-clara", "bastion"]);

        await user.click(screen.getByRole("button", { name: "Toggle grouping" }));
        expect(header("Tenant").getAttribute("aria-sort")).toBeNull();
        expect(header("Name").getAttribute("aria-sort")).toBe("descending");
        expect(container.querySelectorAll("[data-slot=data-table-group-separator]")).toHaveLength(0);
    });

    it("lets the group column itself be sorted while grouped", async () => {
        const user = userEvent.setup();
        render(<Harness initialSorting={[{ id: "name", desc: false }]} groupBy={["tenant"]} />);

        await user.click(screen.getByRole("button", { name: "Tenant" }));
        expect(header("Tenant").getAttribute("aria-sort")).toBe("descending");
        expect(shownNames()[0]).toBe("bastion");
    });

    it("filters the rows by the global filter, case-insensitively and across columns", async () => {
        const user = userEvent.setup();
        render(<Harness initialSorting={[{ id: "name", desc: false }]} />);

        await user.type(screen.getByRole("textbox", { name: "Search" }), "contoso");
        expect(shownNames()).toEqual(["desktop-clara", "edge-north"]);

        await user.clear(screen.getByRole("textbox", { name: "Search" }));
        await user.type(screen.getByRole("textbox", { name: "Search" }), "GATE");
        expect(shownNames()).toEqual(["gateway-01"]);
    });

    it("pages through the rows and reports each page change", async () => {
        const user = userEvent.setup();
        const onPageChange = vi.fn();
        render(<Harness initialSorting={[{ id: "name", desc: false }]} pageSize={2} onPageChange={onPageChange} />);

        expect(shownNames()).toEqual(["bastion", "desktop-clara"]);
        expect((screen.getByRole("button", { name: "Previous page" }) as HTMLButtonElement).disabled).toBe(true);

        await user.click(screen.getByRole("button", { name: "Next page" }));
        expect(onPageChange).toHaveBeenLastCalledWith(1);
        expect(shownNames()).toEqual(["edge-north", "gateway-01"]);

        await user.click(screen.getByRole("button", { name: "Page 3" }));
        expect(onPageChange).toHaveBeenLastCalledWith(2);
        expect(shownNames()).toEqual(["laptop-ben"]);
        expect(screen.getByRole("button", { name: "Page 3" }).getAttribute("aria-current")).toBe("page");
        expect((screen.getByRole("button", { name: "Next page" }) as HTMLButtonElement).disabled).toBe(true);
    });

    it("moves to the last page once the current one is past the end", async () => {
        const user = userEvent.setup();
        const onPageChange = vi.fn();
        render(
            <Harness
                initialSorting={[{ id: "name", desc: false }]}
                pageSize={2}
                initialPage={2}
                onPageChange={onPageChange}
            />,
        );
        expect(shownNames()).toEqual(["laptop-ben"]);

        await user.type(screen.getByRole("textbox", { name: "Search" }), "server");
        expect(onPageChange).toHaveBeenLastCalledWith(1);
        expect(shownNames()).toEqual(["gateway-01"]);
    });

    it("leaves out the pagination while everything fits on one page", () => {
        render(<Harness pageSize={5} />);

        expect(screen.queryByRole("navigation")).toBeNull();
    });
});

describe("dataTablePageNumbers", () => {
    it("lists every page up to seven pages", () => {
        expect(dataTablePageNumbers(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
        expect(dataTablePageNumbers(1, 0)).toEqual([]);
    });

    it("keeps the first, the last and the neighbours of the current page beyond seven pages", () => {
        expect(dataTablePageNumbers(1, 10)).toEqual([1, 2, "gap", 10]);
        expect(dataTablePageNumbers(3, 10)).toEqual([1, 2, 3, 4, "gap", 10]);
        expect(dataTablePageNumbers(5, 10)).toEqual([1, "gap", 4, 5, 6, "gap", 10]);
        expect(dataTablePageNumbers(10, 10)).toEqual([1, "gap", 9, 10]);
    });
});
