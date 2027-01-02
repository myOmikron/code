# mtg

Accounts, their collections and decks, the Tournaments they run and play, and the admin dashboard that manages the Accounts. Login and Enrollment are the Identity context's (see `libs/galvyn-identity/GLOSSARY.md`).

## Language

**Account**:
A person's record in mtg: username, email, Role, and everything they own (collections, decks, scanner sessions). References exactly one Identity. Its email is taken once, at signup or first OIDC login, and never changes.
_Avoid_: user, profile

**Local Account**:
An Account whose Identity is local: it logs in with Passkeys and recovers through a Registration link mailed to its email.
_Avoid_: passkey user

**External Account**:
An Account whose Identity is external: it logs in through one OpenID provider (e.g. Google) and has no recovery in mtg, since whoever controls the account at the provider can log in. Created on its first OIDC login, after the person picks a username. Never turns into a local Account or back.
_Avoid_: Google account (that is the account at Google), social account

**Role**:
What an Account may do beyond managing its own things. Either **Member** (the default) or **Admin**. Set by the `set-role` cli subcommand or by an Admin in the admin dashboard. An Admin can never demote itself.
_Avoid_: permission, group

**Admin**:
An Account with the Admin Role. Sees the admin dashboard and manages other Accounts, Admins included, but never Locks, deletes, demotes or Renames itself through the admin dashboard; it Renames itself like any Account.
_Avoid_: superuser, staff, moderator

**Lock**:
An Admin's block on an Account: its Login and Registration link Enrollment are refused with `locked`, and its existing sessions fail on their next request, learning only that the Account is locked. Recovery answers the same silent `200` as for an unknown username or an External Account and mails no link, by design: recovery must not reveal which usernames exist or are locked. Its public decks and shares stay reachable. Carries a **Lock reason** (required); lifting it, the **unlock**, takes an optional **unlock reason**. Only Admins see either reason, and no mail is sent.
_Avoid_: ban, suspension, disable

**Admin log**:
The record of what Admins did to Accounts: Lock, unlock, Role change, Deletion, Rename, and an Impersonation's start and end, each with the acting Admin (none for a Role change through the `set-role` cli, named `cli`), the affected Account's username, when, and the reason given; a Deletion also records whether it was full, a Rename the new username, an Impersonation start its expiry. Names both Accounts by their username at the time, so it outlives the Accounts it names.
_Avoid_: audit log, history

**Impersonation**:
An Admin acting as a Member Account to debug what it sees: from its start until the Admin ends it, logs out, or one hour passes, every request of the Admin's session acts fully as the Account, with its data and rights, except for Passkeys, the Account's own Deletion and Rename, Bug reports and push subscriptions, which stay refused. OIDC Enrollment needs no refusal: mtg offers no route to it for a logged-in Account. A locked Member can be impersonated; an Admin, including the Admin itself, cannot. Kept in the Admin's session only, and dropped once another Account logs in to that session. What the Admin does is the Account's, as if it had acted; the Admin log's start and end entries tell who acted when. The Account is not told.
_Avoid_: view as, sudo, ghost login, user view

**Impersonation reason**:
Why an Admin starts an Impersonation. Required, seen only by Admins in the Admin log.
_Avoid_: justification, note

**Tombstone**:
The one Account nobody can name, log into or sign up as, that holds the public decks of deleted Accounts so links to them keep working. Excluded from every Account list and count.
_Avoid_: ghost account, deleted user

**Deletion**:
Removing an Account with everything it owns. By default its public decks go to the Tombstone; a **full Deletion** takes them too. An Account deletes itself, or an Admin deletes it after typing its username. A deleted Account **appears anonymously** in other people's Tournaments: its Guests there are named "Gelöschter Spieler N", N counting up per Tournament from 1, a stored name in German like any Guest name, never translated. An Account deleting itself may untick that and keep its last username; an Admin's Deletion always appears anonymously. In its own Tournaments its Guests keep its last username.
_Avoid_: removal, purge

**Rename**:
Changing an Account's username, by the Account itself or by an Admin. The old username is free for anyone at once, and links to the old profile stop working; deck links and sessions are unaffected. No limit on how often. A locked Account cannot Rename itself, but an Admin can Rename it. An Admin's Rename carries a **Rename reason** (required, seen only by Admins) and mails the Account its new username, since Login and recovery both need it; a Rename by the Account itself is not recorded anywhere.
_Avoid_: display name, nickname

**Oracle tag**:
What a card does in the words of the Scryfall Tagger community, e.g. `spot-removal`: English, the same for all printings, and arranged in a hierarchy, so a search for one finds the cards of those below it. Taken over by the catalog sync, without design cycles and tags only one card has. Not to be confused with the tags players put on cards themselves.
_Avoid_: tag (that is a player's own), otag, category

**Sync run**:
One attempt of the catalog sync or the price guide sync: when it started, how long it took, its outcome (new file read, unchanged, failed) and the error if it failed. Kept for 90 days.
_Avoid_: job, import

**Statistics snapshot**:
Service-wide counts taken at one point in time by the `snapshot-statistics` subcommand: Accounts, collections, decks, public decks, cards, open scanner sessions, Tournaments and Finished Tournaments. Kept forever; the admin dashboard only ever shows snapshots, never live counts.
_Avoid_: metrics, report

**Open scanner session**:
A scanner session holding at least one scanned card not yet filed into a collection. Sessions are never closed: filing empties them.
_Avoid_: active session

**Snow pip**:
An `{S}` in a mana cost: one mana of any colour or colourless, as long as a Snow source made it. Counts towards mana value like a generic symbol.
_Avoid_: snow mana symbol, snow colour

**Snow source**:
A card with the Snow supertype that produces mana. Everything it produces is snow mana, in whatever colour it makes, so a Snow-Covered Forest is a green source and a Snow source at once. Effects that count the snow mana spent on a cost are not part of it.
_Avoid_: snow land, snow colour

**Bracket claim**:
The Commander bracket a deck says it is built to. The owner or an Editor sets and changes it; the only time it is set without them is when a deck that claims none first reaches its full size, and then it is claimed at what its cards read as. It is never changed because of the cards once it is set.
_Avoid_: detected bracket, power level

**Played bracket**:
The lowest Commander bracket whose rules a deck's cards keep. Read from the cards, never written down. A Played bracket above the Bracket claim is a warning, not a correction.
_Avoid_: actual bracket, real bracket

**Deck entry**:
One line of a deck: a printing in a zone, foil or not, with a quantity of at least one. A deck holds at most one Deck entry per printing, zone and foil; an edit that makes two alike merges them, and an entry whose quantity drops to zero is gone. Whether a copy is a Proxy is not the list's business but the Physical deck's.
_Avoid_: slot, deck card, line

**Physical deck**:
The cardboard that is really in a deck: real cards and Proxies. Part of the deck, never a collection on the shelf. The deck list is what the deck should be, the Physical deck what it is; where they disagree is the deck's **Deviation**. A deck has a Physical deck from the first card or Proxy put into it, and none while it is not built; one whose last card or Proxy leaves it is gone again; taking it apart sorts its real cards back and throws its Proxies away. Its real cards stay the Account's cards and remember the collection they came from, if any. Only the main deck, Commander, Companion and sideboard are in it, never the maybe board.
_Avoid_: deck collection, deck's collection, sleeved cards

**Proxy**:
A stand-in in the Physical deck for a card of the list. It fulfils its Deck entry like a real card, but it is not owned: no collection it came from, no value, not counted as a card. It shows which printing it stands for, stays a card still worth buying, and can be replaced by a real copy from a collection. A deck with Proxies is not legal where Proxies are not allowed.
_Avoid_: proxy entry, proxy flag, fake

**List value**:
What a deck list costs: every copy it asks for at its printing's price, Proxies or not.
_Avoid_: deck value (alone), price

**Physical value**:
What the real cards in a Physical deck are worth; a Proxy adds nothing. The price of the copies the Proxies stand for is what replacing them would cost.
_Avoid_: owned value, box value

**Deviation**:
Where a deck list and its Physical deck disagree: copies the list asks for that are not in the deck, copies in another printing or finish, copies of cards the list does not name, and copies beyond the count. The list always leads; a deck without a Physical deck has none.
_Avoid_: drift, mismatch, diff

**Default printing**:
The printing a card gets when it is added to a deck or imported into a collection by its name alone: of the already released printings that exist without foil and are legal somewhere, the one the adding Account's Default printing order puts first; then the lowest collector number. A card that exists only in foil is chosen the same way among its legal printings, by its foil price, and filed as foil; a token of the same name never wins over it. It is only a starting point; the printing can be changed afterwards. A row of an import marked foil is chosen the same way among the printings that exist in foil, by their foil price, and filed as foil. A printing id or a named set and collector number in an import wins over it, and a card already in the same zone keeps the printing it has there.
_Avoid_: preferred printing, standard print

**Default printing order**:
An Account's choice of which printing is its Default printing: **Cheapest first** (the cheapest, printings with a price before those without, of equally cheap ones the newest) or **Newest first** (the newest, of equally new ones the cheapest). Cheapest first unless the Account chose otherwise. It applies to whatever that Account adds, also to decks it edits as an Editor, and to the Commander printings it is shown when dating. Deck entries already there keep their printing when it changes.
_Avoid_: printing preference, preferred printing

**Deck folder**:
A shelf an Account files its own decks on, named by the Account. A deck lies in at most one, and a Deck folder in at most one other, never in itself. Deleting one moves the folders and decks in it one level up.
_Avoid_: directory, category

**Archive**:
The one Deck folder every Account has without making it, for decks that were put away. Cannot be renamed, moved or deleted, and holds decks but no Deck folders.
_Avoid_: trash, archived decks

**Collection folder**:
A shelf an Account files its own collections on, named by the Account. It nests and is deleted like a Deck folder, but holds only collections and Collection folders, as a Deck folder holds only decks and Deck folders.
_Avoid_: folder (alone), directory, category, binder

**Global tag**:
A tag an Account puts on a card, not on one copy of it: the card carries it in every deck and collection of that Account. The only kind of tag a collection shows.
_Avoid_: card-wide tag, account tag, collection tag

**Deck-only tag**:
A tag that belongs to one deck and marks Deck entries there alone. It means nothing in other decks and in collections, and goes when the deck does.
_Avoid_: local tag, deck tag

**Deck change**:
One step in a deck's Deck history: what the owner or an Editor did to its Deck entries or to its name, description, format, colors, bracket, rule-zero exceptions or size. Tags, folder, visibility, sharing and the Physical deck are not part of it. An import, a fill, a swap or a move between zones is one Deck change. Changes to the same Deck entry, or to the same field, made in quick succession become one Deck change, unless a Deck checkpoint names it. Creating the deck is its first Deck change; a deck that existed before Deck histories begins with its state at that time. Undo, redo and resetting to an earlier point are Deck changes of their own, so the Deck history only ever grows.
_Avoid_: revision, edit, version

**Deck history**:
The ordered Deck changes of one deck, seen only by its owner. Any earlier point in it can be viewed and the deck reset to it. Kept as long as the deck exists; dropped when the deck is deleted or handed to the Tombstone.
_Avoid_: history (alone), changelog, log

**Deck checkpoint**:
A name the owner gives one Deck change, e.g. "FNM 18.10.", to find that point in the Deck history again. At most one per Deck change; it can be renamed and removed.
_Avoid_: snapshot, tag, version, milestone

**Collaborator**:
Another Account the owner of a deck named on it by username, as a Viewer or an Editor. Sees the deck whatever its Visibility, the way its Share link shows it, without the Physical deck; an Editor sees the Physical deck too. Takes effect at once, without an invitation or a mail. Only the owner names, changes and removes Collaborators; neither the owner nor the Tombstone can be one. A deck that is not shared with an Account answers it the same as a deck that does not exist.
_Avoid_: member, share, guest

**Viewer**:
A Collaborator who only looks at the deck: its list, zones, tags and statistics.
_Avoid_: reader, read-only member

**Editor**:
A Collaborator who also builds the deck as a decklist: its cards, zones, name, description, format, bracket, colours, rule zero, advisor settings and deck-only tags. Everything about the owner's shelf stays the owner's. An Editor sees all tags on the deck but creates, changes, deletes and assigns only the deck-only ones; those are the owner's, whoever created them. Global tags and their card-wide assignments stay the owner's, so an Editor never changes how the owner's other decks are tagged.
_Avoid_: co-owner, admin, writer

**Release**:
One shipped version of mtg, named by its `mtg/v<version>` tag, with the date it was cut. Website, scanner and deck advisor share one Release.
_Avoid_: version (alone), deploy, update

**Release note**:
One change players notice, told in their words in German and English as New, Improved or Fixed. Written in the same commit as the change; changes only Admins notice get none.
_Avoid_: changelog entry, entry, change

**Release notes**:
All Release notes of the Releases, shown newest first on the "What's new" page (Neuigkeiten). Releases without a Release note are left out.
_Avoid_: changelog, history, news feed

**Bug report**:
A signed-in Account's message that something in mtg does not work, in their own words, with what the app knew at that moment attached. Only for faults, never for wishes. Admins read it; the reporter hears nothing back beyond a thank-you and its reference.
_Avoid_: feedback, ticket, issue

## Tournaments

An event that Accounts run and play with their decks: Swiss Rounds, optionally followed by a Top cut. How Rounds are paired and ranked is in `docs/research/tournament-pairing.md`.

**Tournament**:
One event of Rounds played under one Ruleset at one Table size, with its name, date, place, Participants and settings. Either run live in mtg or entered afterwards, with every pairing and Result set by its Organizers. Leagues are not Tournaments.
_Avoid_: event, league, competition

**Limited**:
A Tournament format without a deck format behind it: **Draft** or **Sealed**, where every deck is built from what was opened at the event. Offered to Tournaments only, never to decks; a Limited Tournament suggests one-on-one under MTR, and its Registered decks get no format, legality or bracket warnings, since there is nothing to hold them against.
_Avoid_: constructed (that is every deck format), cube

**Owner**:
The one Account a Tournament belongs to. Only the Owner deletes it, removes Co-organizers and hands it on to another Account, which becomes Owner once it accepts; the former Owner stays as a Co-organizer.
_Avoid_: host, admin, TO (an Owner is unrelated to the Admin Role)

**Co-organizer**:
An Account the Owner named to run a Tournament with them. Does everything the Owner can except deleting it, removing Co-organizers and handing it on; can remove itself.
_Avoid_: co-owner, judge, staff

**Organizer**:
The Owner or a Co-organizer of a Tournament, whoever runs it at the moment. An Organizer can also be a Participant of the same Tournament.
_Avoid_: TO, admin, judge

**Participant**:
One player in a Tournament: an Account or a Guest. Stays in the standings with its Results after a Drop. In a Tournament with an entry fee it starts unpaid, and only Organizers see who has paid; an unpaid Participant counts towards the participant limit but is not paired.
_Avoid_: player (alone), entrant, attendee, member

**Check-in**:
An Organizer confirming at the desk that a Participant is there, in a Tournament that asks for it. A Participant not checked in counts towards the participant limit but is not paired, like an unpaid one. A Tournament may ask an Account to have a Registered deck to check in; a Guest, which cannot have one, is checked in without. Checking in leaves the Registered deck following its deck until the first Round starts. Once the first Round started a Participant is still checked in but no longer out: leaving then is a Drop. Only Organizers and the Participant itself see whether it is checked in.
_Avoid_: attendance, confirmation, registration (that is the Tournament state)

**Guest**:
A Participant without an Account, known only by the name an Organizer gave it. A deleted Account's Participants become Guests, named by its last username or anonymously (see Deletion).
_Avoid_: anonymous player, unregistered user

**Self sign-up**:
An Account making itself a Participant of a public or unlisted Tournament in Registration, where the Owner allowed it; it takes effect at once. Organizers add Accounts and Guests whether it is allowed or not.
_Avoid_: registration (that is the Tournament state), join, enrol

**Participant limit**:
The most Participants a Tournament takes by Self sign-up; once reached, Self sign-up is refused. Organizers can still add Participants past it.
_Avoid_: cap, max players

**Table size**:
How many Participants a Match of a Tournament seats when it is full: 2 for one-on-one, 3 to 5 for multiplayer. Fixed per Tournament; a Match with fewer Participants is a **smaller Match**.
_Avoid_: pod size, players per table

**Ruleset**:
The published tournament rules a Tournament follows for Match points, Byes, smaller Matches and Tiebreakers: **MTR** for one-on-one, **TopDeck** or **Multiplayer Addendum** for multiplayer. Chosen per Tournament from this closed set, never edited.
_Avoid_: rules, scoring system, format (that is the deck format)

**Round**:
One turn of the Tournament in which every paired Participant plays one Match at the same time, in the Swiss part or in the Top cut. Its pairings are a preview only Organizers see and may change until it starts; it ends when every Match has a Result and none is disputed. **Taking back** the latest ended Round, while no later Round started, makes it run again with its Results.
_Avoid_: turn (that is a turn within a game), pairing

**Round timer**:
The countdown of a running Round, set by the Tournament's optional round timer length; it starts when the Round starts, and a Round started without a length has none. At **time up** the Ruleset's **extra turns** apply, shown as information only: MTR plays five turns after the active player's turn, TopDeck and the Multiplayer Addendum none. Time up ends nothing by itself: the Round still ends when an Organizer ends it. While the Round runs, an Organizer can **pause** it, which holds the time left until it is resumed, add or take away time, never below none, and **reset** it to its full length.
_Avoid_: clock, round length, overtime

**Match**:
The Participants playing each other in one Round at one numbered table, each in a Seat, until it has a Result. One-on-one Matches are best of one or best of three Games; a multiplayer Match is one Game.
_Avoid_: pod, table, game (a Match can hold several Games)

**Seat**:
A Participant's place in a Match's turn order; Seat 1 takes the first turn.
_Avoid_: position, turn order, play/draw

**Result**:
How a Match ended: the game score of a one-on-one Match (e.g. 2-1 or 1-1-1), or the winner or a draw of a multiplayer one. Counts as soon as one of its Participants or an Organizer reports it; another Participant of the Match can dispute it until the Round ends, and only an Organizer settles a disputed Result.
_Avoid_: score, outcome, report

**Life counter**:
The table's record of every Participant's life total during a Game, kept together on one device. In a Tournament Match it also shows the Round timer and offers reporting the Result.
_Avoid_: scoreboard, Match score

**Life history**:
The record of Games counted with a Life counter: their starting totals, life and commander-damage changes, corrections, and Game starts and ends, with when they happened and the Participants affected. In a Tournament it belongs to the Match, remains available to that Match's Participants and the Organizers after the Tournament finishes, and never determines the separately reported Result.
_Avoid_: history (alone), Result, Match score

**Match points**:
The points a Participant earns per Match as its Ruleset sets them for a win, a draw, a loss and a Bye. The first ordering of the standings.
_Avoid_: score, points (alone)

**Bye**:
A Round in which a Participant is paired with nobody and is scored as its Ruleset says, as a win. Never given under the Multiplayer Addendum, which plays smaller Matches instead.
_Avoid_: free win, skip

**Drop**:
A Participant leaving a Tournament, by itself or through an Organizer: it is not paired again, and its Results so far stay in the standings and in its opponents' Tiebreakers.
_Avoid_: withdrawal, removal (removing takes a Participant out before the first Round)

**Late Participant**:
A Participant an Organizer added after the first Round started, while the Swiss Rounds are not over. It starts with no Match points, is paired from the next Round on and gets no losses for the Rounds it missed. Sign-up closes when the first Round starts, so only Organizers add late Participants.
_Avoid_: latecomer (in identifiers), late entry

**Tiebreaker**:
A number the Ruleset defines to order Participants with equal Match points, such as opponents' Match-win percentage.
_Avoid_: secondary score, resistance

**Top cut**:
The playoff after the Swiss Rounds among the best Participants of the standings, seeded by them: Top 4 or Top 8 single elimination one-on-one, one final Match multiplayer. Its Rounds go on counting after the Swiss Rounds and do not count for the standings; with fewer Participants left than its size it shrinks to the next size that fits. In a Tournament entered afterwards its size is the settings' and its Organizers seat it as it was played.
_Avoid_: playoff, finals, bracket (that is how it is shown)

**Proxy rule**:
What a Tournament allows of Proxies in its Registered decks, e.g. none, or Reserved List cards and a few more. A Registered deck breaking it is a warning to its Participant and the Organizers that never blocks; a deck without a Physical deck breaks none.
_Avoid_: proxy policy, no-proxy flag

**Registered deck**:
The deck a Participant with an Account plays in a Tournament. Follows the deck until the first Round starts, or until a late Participant joins; from then on it is a copy of the deck's Deck entries, with how many copies of each are Proxies, that never changes with the deck and outlives it. Its list is hidden from other Participants until the Tournament is Finished, and shown afterwards only if its Participant shared it (the default for a public deck), a choice fixed once the Tournament is Finished or Cancelled. Organizers see every list at any time, to be warned of format, legality and bracket mismatches and of a broken Proxy rule, which never block; its Participant sees a broken Proxy rule before the list is shown to anyone else. Organizers may also register or swap one for a Participant at any time, during Registration too, but only from its Account's decks that are not private.
_Avoid_: decklist, submitted deck, tournament deck

**Tournament push**:
A Web Push notification to the devices an Account subscribed, about a Tournament it takes part in, such as "Round paired" with its table and Seat, a disputed Result (to the Match's other Participants and to the Organizers), its settling (to the Match's Participants, not to the Organizer who settled it) or reaching the Top cut. Each device is subscribed on its own; one setting turns tournament pushes off for all of an Account's devices. A Tournament entered afterwards sends none, and the tournament planner never sends mail.
_Avoid_: notification mail, alert, message

**Tournament states**:
Where a Tournament stands: **Registration** before the first Round starts, **Swiss** while Swiss Rounds are played, **Top cut** during the playoff, then **Finished**; **Cancelled** can follow any state and keeps the Rounds played so far.
_Avoid_: status, phase, closed, completed

## Workspace

**Workspace**:
The surface in which an Account arranges its Tabs itself: next to each other, behind each other in a Tab group, or at the edges of the window, but never floating over it. Chosen per device instead of the Classic layout, by logged-in Accounts only. The live scanner, the life tracker and Login lie over it, never in it.
_Avoid_: workbench, VS Code layout, new layout, Werkstatt

**Classic layout**:
The surface with a menu on top and one page at a time. What everybody sees who has not chosen the Workspace, and always what a person without a Login sees. The Workspace is meant to replace it.
_Avoid_: old layout, legacy UI

**Tab**:
One movable building block of the Workspace showing one thing, e.g. a deck's cards, a deck's statistics or adding cards to a deck. One deck is therefore several Tabs, which can be open at the same time and always show the same state of the deck.
_Avoid_: page, panel, window, editor

**Explorer**:
The Tab that lists what an Account has and what others share with it, in one section per kind: decks, collections and Watch lists, each with its own folders where the kind has them. What is public but neither its own nor shared with it is not in there, and neither are Tournaments.
_Avoid_: explore tab, deck tree, library

**Active deck**:
The deck the Workspace is about right now: the one of the last focused Tab that belongs to a deck. A Tab without a deck, such as home or a collection, leaves it as it was. Collections have an **active collection** by the same rule.
_Avoid_: current deck, selected deck, open deck

**Following Tab**:
A Tab that always shows the Active deck, and changes with it. How every Tab of a deck starts, except the one with its cards. A Tab that is there for decks and collections alike, such as statistics or tags, shows whichever of the two was active last.
_Avoid_: linked tab, synced tab

**Bound Tab**:
A Tab that stays with one deck whatever the Active deck is, and makes its deck the Active deck when focused. The Tab with a deck's cards is always bound; any other becomes one when the Account binds it. Where a Tab lies never decides which of the two it is.
_Avoid_: pinned tab, locked tab

**Tab group**:
Tabs sharing one place in the Workspace, of which one is visible at a time.
_Avoid_: split, pane, editor group

**Card preview**:
The Tab that shows the card the pointer touched last, whichever Tab that card is in. It is there to look at a card, never to change it. There is one at most, and it is neither a Following Tab nor a Bound Tab; the Active deck only decides whose commander it shows until a card is touched.
_Avoid_: hover card, hover tab, card corner

**Card details**:
The Tab that shows the card picked last by a click, in full and with what can be changed about it.
_Avoid_: card preview, inspector

## Relationships

- An **Account** has exactly one **Role**, and at most one **Lock** at a time
- An **Account** is either a **Local Account** or an **External Account**, never both, never switching
- Every **Lock**, unlock, **Role** change, **Deletion** and **Rename** by an **Admin** or the cli writes one **Admin log** entry
- An **Impersonation** is one **Admin** acting as one Member **Account**; its start writes an **Admin log** entry with its **Impersonation reason** and expiry, and ending it or logging out writes an end entry, an expiry none
- A **Deletion** hands the Account's public decks to the **Tombstone**, unless it is a full Deletion
- A **Statistics snapshot** never counts the **Tombstone**
- A deck has exactly one **Deck history**; handing the deck to the **Tombstone** empties it
- A deck has at most one **Physical deck**; a **Proxy** belongs to exactly one Physical deck and stands for one card of its deck list
- The owner changes the **Physical deck**; an **Editor** only sees it, a **Viewer** not at all
- Deleting a deck never deletes real cards: its **Physical deck** is taken apart first, and only its **Proxies** go with the deck
- A deck has any number of **Collaborators**, each Account at most once, as a **Viewer** or an **Editor**; deleting the deck or the Account removes the Collaborator
- A **Collaborator** sees the deck whatever its Visibility; Visibility and the Share link work the same with or without Collaborators
- A **Release** has any number of **Release notes**; pending ones belong to the next Release cut with `just release`
- A **Bug report** belongs to the Account that sent it and goes with it on any **Deletion**; it is open until an **Admin** marks it done
- Undoing or resetting a **Deck change** restores **Deck entries** without their card tags, and never changes the **Physical deck**
- A **Tournament** has exactly one **Owner** and any number of **Co-organizers**, each an **Account**; an **Account** is at most one of the two
- A **Tournament**'s Visibility decides who sees it by its id: everybody a public one, nobody else an unlisted or private one; its **Organizers** and **Participants** see it whatever its Visibility, and so does an **Account** it is offered to for a handover, but only while the offer stands
- A **Participant** is exactly one **Account** or one **Guest**; an **Account** is at most one Participant per **Tournament**, and can be an **Organizer** of it at the same time
- A **Tournament** has one **Table size** and one **Ruleset** fitting it: MTR for 2, TopDeck or Multiplayer Addendum for 3 to 5
- A **Round** has **Matches**; a **Match** has one **Seat** per Participant and at most one **Result**; a Participant plays at most one Match per Round, or has a **Bye**
- A **Participant** has at most one **Registered deck**, made from one of its Account's decks; when it becomes a copy, a **Deck checkpoint** named after the Tournament marks that **Deck change** in the deck's **Deck history**. Renaming or removing that Deck checkpoint, or deleting the deck, leaves the Registered deck as it is
- **Deletion** of an Account turns its Participants into **Guests** (anonymous ones in other people's Tournaments unless it chose otherwise), passes the Tournaments it owns to a Co-organizer, else hands a public or unlisted one to the **Tombstone** and deletes a private one (a full Deletion deletes those too); its Registered decks stay. The Guests keep the Participants' places, so Matches and standings stay intact; the Co-organizer taking over is the one named first
- A locked Account (**Lock**) reports and disputes no **Result**; Organizers do it for it, as for a **Guest**
- A **Statistics snapshot** counts Tournaments, all and **Finished** ones

## Flagged ambiguities

- "Collection" in Account counts means a collection on the shelf; a **Physical deck** belongs to the deck and is counted with it, not as a collection. Its real cards are counted as cards, its **Proxies** are not.
- "Never counts the Tombstone" in a Statistics snapshot means the Tombstone is not an Account there. The public decks it holds are still decks on the site and counted as decks.
- "Owner" of a deck is the Account that holds the deck; **Owner** with a capital O, in the Tournaments section, is the Account a Tournament belongs to. The two are unrelated: an Organizer never gains rights on a Participant's deck.
- "Pod" is what multiplayer players and the Rulesets' documents call a **Match**; mtg says Match at every Table size.
- "Editor" is a **Collaborator** who builds a deck, never a part of the **Workspace**: what VS Code calls an editor is a **Tab** here, and its editor group a **Tab group**.
