# Every kind has folders of its own

Deck folders hold decks and Deck folders, Collection folders hold collections and Collection
folders. No folder mixes kinds: each kind has a table, endpoints and a tree of its own, and a
folder of one kind is refused wherever one of the other is asked for. The Explorer shows the
trees in separate sections. What they have in common, nesting without ending up in themselves,
is shared code.

## Considered options

- **One tree for everything**: a folder per project could hold a deck, the collection its cards
  come from and a Watch list for the rest. But the Classic layout lists one kind at a time, so a
  folder with only collections in it would look empty on its deck page. It would also change what
  a Deck folder is, for everybody who has some, and raise what the Archive means for a collection.
- **One table with a column for the kind**: one tree less in the code, but every query and
  foreign key has to keep the kinds apart by itself. Two tables let the database do that.

## Consequences

- A kind that gets folders later, such as Watch lists, gets a table and endpoints of its own.
- Joining the trees later means merging folders people have made, and deciding for them which
  ones with the same name belong together.
- Collection folders have no Archive, and exist in the Workspace only (ADR 0009). The Classic
  layout edits a collection without naming a folder, which leaves it where it is.
