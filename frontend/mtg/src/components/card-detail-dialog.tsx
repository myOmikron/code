import { Dialog, DialogActions, DialogBody, DialogTitle } from "components";
import type { ReactNode } from "react";
import type { CardFinish } from "src/api/generated";
import { CardDetail } from "src/components/card-detail";
import type { MarketPrinting } from "src/components/card-detail";
import { ManaCost } from "src/components/mana-cost";
import { useSimilarSearch } from "src/context/similar-search-context";
import type { Printing } from "src/utils/scryfall";

/**
 * The properties for {@link CardDetailDialog}
 */
export type CardDetailDialogProps = {
    /** The printing to show, or `null` to keep the dialog closed */
    printing: Printing | null;
    /**
     * The same printing as the catalog holds it, for the Cardmarket link and
     * for the price of a card that is not English.
     *
     * Scryfall's card object does not carry the product path, so the link needs
     * the row the collection listing came with. Left out where there is none:
     * a card looked up rather than owned still shows everything else.
     */
    market?: MarketPrinting | null;
    /**
     * The finish to render the artwork in.
     *
     * Scryfall photographs every card flat, so the sheen has to be put back on
     * here — a foil looked at up close should look like one.
     */
    finish?: CardFinish;
    /** Rows shown below the card, e.g. how many copies are filed and in what shape */
    details?: Array<{ label: string; value: ReactNode }>;
    /**
     * Whether what the card is worth is shown, `true` unless said otherwise.
     *
     * Off when the card is being read inside somebody else's collection: the
     * whole listing is unpriced there, and one card priced in the middle of it
     * would put the shelf's worth back on screen a click at a time. The shop
     * link stays — it leads out of the app rather than pricing the collection.
     */
    prices?: boolean;
    /** Runs a search for similar cards elsewhere; left out, a Workspace Tab closes this dialog for it */
    onSearch?: (query: string) => void;
    /**
     * Anything to put below the card's own data — the form that edits the stack
     * it belongs to, for instance.
     */
    children?: ReactNode;
    /**
     * The dialog's bottom buttons, left out for a pure lookup — closing lives
     * in the title row, so an empty bottom row would only cost height.
     */
    actions?: ReactNode;
    /** Called when the dialog should close */
    onClose: () => void;
};

/**
 * A closer look at one printing: full artwork, rules text and print run.
 *
 * Everything shown here already arrived with the search or the collection
 * lookup — Scryfall's card objects carry the rules text and the large scan
 * whether or not a list uses them, so opening this costs no extra request.
 *
 * @returns the dialog
 */
export function CardDetailDialog({
    printing,
    market = null,
    finish = "Nonfoil",
    details = [],
    prices = true,
    onSearch,
    children,
    actions,
    onClose,
}: CardDetailDialogProps) {
    const elsewhere = useSimilarSearch();
    const leave =
        elsewhere === null
            ? undefined
            : (query: string) => {
                  onClose();
                  elsewhere(query);
              };
    return (
        <Dialog open={printing !== null} onClose={onClose} size={"3xl"}>
            {printing !== null && (
                <>
                    <DialogTitle className={"flex items-center gap-3"}>
                        <span className={"min-w-0 flex-1 truncate"}>{printing.name}</span>
                        {printing.manaCost !== "" && <ManaCost value={printing.manaCost} />}
                    </DialogTitle>
                    <DialogBody>
                        <CardDetail
                            printing={printing}
                            market={market}
                            finish={finish}
                            details={details}
                            prices={prices}
                            onSearch={onSearch ?? leave}
                        />
                        {children !== undefined && (
                            <div className={"mt-6 border-t border-zinc-950/10 pt-5 dark:border-white/10"}>
                                {children}
                            </div>
                        )}
                    </DialogBody>
                    {actions !== undefined && <DialogActions>{actions}</DialogActions>}
                </>
            )}
        </Dialog>
    );
}
