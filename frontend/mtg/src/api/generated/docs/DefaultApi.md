# DefaultApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
|------------- | ------------- | -------------|
| [**acceptTournamentHandover**](DefaultApi.md#accepttournamenthandover) | **POST** /api/frontend/v1/tournaments/{tournament}/handover/accept | Take over a Tournament offered to the logged-in Account |
| [**acknowledgeWatchListAlarm**](DefaultApi.md#acknowledgewatchlistalarm) | **POST** /api/frontend/v1/watch-lists/{list}/entries/{entry}/acknowledge | Mark an alarm as seen |
| [**addCollectionEntries**](DefaultApi.md#addcollectionentriesoperation) | **POST** /api/frontend/v1/collections/{collection}/entries | File stacks of cards into a collection |
| [**addDeckCard**](DefaultApi.md#adddeckcardoperation) | **POST** /api/frontend/v1/decks/{deck}/cards | Put a card into a deck |
| [**addScannerSessionEntry**](DefaultApi.md#addscannersessionentryoperation) | **POST** /api/frontend/v1/scanner-sessions/{session}/entries | Add scanned copies to a session |
| [**addTournamentAccount**](DefaultApi.md#addtournamentaccount) | **POST** /api/frontend/v1/tournaments/{tournament}/participants/accounts | Add an Account as a Participant by its username, as an Organizer |
| [**addTournamentCoOrganizer**](DefaultApi.md#addtournamentcoorganizer) | **POST** /api/frontend/v1/tournaments/{tournament}/organizers | Name an Account a Co-organizer by its username, as one of the Organizers |
| [**addTournamentGuest**](DefaultApi.md#addtournamentguest) | **POST** /api/frontend/v1/tournaments/{tournament}/participants/guests | Add a Guest by name, as an Organizer |
| [**addWatchListEntry**](DefaultApi.md#addwatchlistentryoperation) | **POST** /api/frontend/v1/watch-lists/{list}/entries | Put a card on a watch list |
| [**adminDeleteAccount**](DefaultApi.md#admindeleteaccountoperation) | **DELETE** /api/frontend/v1/admin/accounts/{uuid} | Delete an Account |
| [**adminGetAccount**](DefaultApi.md#admingetaccount) | **GET** /api/frontend/v1/admin/accounts/{uuid} | One Account with its card and passkey counts |
| [**adminGetBugReport**](DefaultApi.md#admingetbugreport) | **GET** /api/frontend/v1/admin/bug-reports/{number} | One Bug report with its text, diagnostics and image references |
| [**adminGetBugReportImage**](DefaultApi.md#admingetbugreportimage) | **GET** /api/frontend/v1/admin/bug-reports/{number}/images/{image} | One image of a Bug report |
| [**adminGetStatistics**](DefaultApi.md#admingetstatistics) | **GET** /api/frontend/v1/admin/statistics | The newest Statistics snapshot and the last 30 days of them |
| [**adminGetSyncs**](DefaultApi.md#admingetsyncs) | **GET** /api/frontend/v1/admin/syncs | The state of the catalog and price guide syncs, with their recent Sync runs |
| [**adminListAccounts**](DefaultApi.md#adminlistaccounts) | **GET** /api/frontend/v1/admin/accounts | List Accounts, newest first |
| [**adminListBugReports**](DefaultApi.md#adminlistbugreports) | **GET** /api/frontend/v1/admin/bug-reports | List Bug reports, newest first, the open ones unless asked otherwise |
| [**adminListLog**](DefaultApi.md#adminlistlog) | **GET** /api/frontend/v1/admin/log | List the Admin log, newest first |
| [**adminLockAccount**](DefaultApi.md#adminlockaccountoperation) | **POST** /api/frontend/v1/admin/accounts/{uuid}/lock | Lock an Account |
| [**adminMarkBugReportDone**](DefaultApi.md#adminmarkbugreportdone) | **POST** /api/frontend/v1/admin/bug-reports/{number}/done | Mark a Bug report done, recording the Admin and the time |
| [**adminRenameAccount**](DefaultApi.md#adminrenameaccountoperation) | **PUT** /api/frontend/v1/admin/accounts/{uuid}/username | Rename an Account |
| [**adminReopenBugReport**](DefaultApi.md#adminreopenbugreport) | **POST** /api/frontend/v1/admin/bug-reports/{number}/reopen | Open a done Bug report again |
| [**adminSetBugReportNote**](DefaultApi.md#adminsetbugreportnoteoperation) | **PUT** /api/frontend/v1/admin/bug-reports/{number}/note | Set the Admins\&#39; internal note on a Bug report, an empty note removes it |
| [**adminSetRole**](DefaultApi.md#adminsetroleoperation) | **PUT** /api/frontend/v1/admin/accounts/{uuid}/role | Change an Account\&#39;s Role |
| [**adminStartImpersonation**](DefaultApi.md#adminstartimpersonationoperation) | **POST** /api/frontend/v1/admin/accounts/{uuid}/impersonation | Start an Impersonation of a Member Account |
| [**adminUnlockAccount**](DefaultApi.md#adminunlockaccountoperation) | **POST** /api/frontend/v1/admin/accounts/{uuid}/unlock | Lift an Account\&#39;s Lock |
| [**answerDate**](DefaultApi.md#answerdateoperation) | **POST** /api/frontend/v1/dating/date/{deck}/answer | Answer the Commander\&#39;s proposal with a level |
| [**arrangeTournamentRound**](DefaultApi.md#arrangetournamentround) | **PUT** /api/frontend/v1/tournaments/{tournament}/rounds/{number}/layout | Lay out a previewed Round by hand, as an Organizer |
| [**assignCollectionEntryTag**](DefaultApi.md#assigncollectionentrytag) | **POST** /api/frontend/v1/collections/{collection}/entries/{entry}/tags/{tag} | Put a card-wide tag on a stack |
| [**assignDeckCardTag**](DefaultApi.md#assigndeckcardtag) | **POST** /api/frontend/v1/decks/{deck}/cards/{card}/tags/{tag} | Put a tag on a card |
| [**bringTheme**](DefaultApi.md#bringthemeoperation) | **POST** /api/frontend/v1/dating/date/{deck}/bring | Bring a theme from the palette |
| [**cancelTournament**](DefaultApi.md#canceltournament) | **POST** /api/frontend/v1/tournaments/{tournament}/cancel | Cancel a Tournament, as an Organizer |
| [**captureMatchLifeConflict**](DefaultApi.md#capturematchlifeconflictoperation) | **POST** /api/frontend/v1/tournaments/{tournament}/matches/{match}/life-history/conflicts | Preserves all recovered old-device changes as an independent authorized artifact. |
| [**checkInTournamentParticipants**](DefaultApi.md#checkintournamentparticipants) | **POST** /api/frontend/v1/tournaments/{tournament}/participants/check-in | Check in every Participant that plays on, as an Organizer |
| [**checkPushDevice**](DefaultApi.md#checkpushdevice) | **POST** /api/frontend/v1/accounts/me/push/devices/check | Whether a device gets the logged-in account\&#39;s pushes |
| [**chooseUsername**](DefaultApi.md#chooseusernameoperation) | **POST** /api/frontend/v1/auth/oidc/username | Finish the username step: create the External Account and log it in |
| [**claimMatchLifeHistory**](DefaultApi.md#claimmatchlifehistory) | **POST** /api/frontend/v1/tournaments/{tournament}/matches/{match}/life-history/claim | Deliberately claim a recording slot with a private, device-local capability. |
| [**comeBackDate**](DefaultApi.md#comebackdate) | **POST** /api/frontend/v1/dating/dates/{commander}/come-back | \&quot;No, come back\&quot;: a rejection or unmatch becomes a match |
| [**comeBackToDate**](DefaultApi.md#comebacktodate) | **POST** /api/frontend/v1/dating/date/{deck}/come-back | \&quot;No, come back\&quot;: the Commander returns to a date it left |
| [**createCollection**](DefaultApi.md#createcollectionoperation) | **POST** /api/frontend/v1/collections |  |
| [**createCollectionFolder**](DefaultApi.md#createcollectionfolderoperation) | **POST** /api/frontend/v1/collection-folders | Make a folder, at the top or inside another one |
| [**createDeck**](DefaultApi.md#createdeckoperation) | **POST** /api/frontend/v1/decks | Create a deck |
| [**createDeckFolder**](DefaultApi.md#createdeckfolderoperation) | **POST** /api/frontend/v1/folders | Make a folder, at the top or inside another one |
| [**createDeckTag**](DefaultApi.md#createdecktagoperation) | **POST** /api/frontend/v1/decks/{deck}/tags | Create a tag on a deck |
| [**createGlobalTag**](DefaultApi.md#createglobaltagoperation) | **POST** /api/frontend/v1/tags | Create a tag that follows a card through every deck and every collection |
| [**createScannerSession**](DefaultApi.md#createscannersessionoperation) | **POST** /api/frontend/v1/scanner-sessions | Start a new persisted scanner session |
| [**createTournament**](DefaultApi.md#createtournament) | **POST** /api/frontend/v1/tournaments | Create a Tournament, owned by the logged-in Account |
| [**createWatchList**](DefaultApi.md#createwatchlistoperation) | **POST** /api/frontend/v1/watch-lists | Start a new watch list |
| [**dateNight**](DefaultApi.md#datenight) | **POST** /api/frontend/v1/dating/date/{deck}/date-night | \&quot;That\&#39;s all, date night\&quot;: finish with the themes so far |
| [**declineTournamentHandover**](DefaultApi.md#declinetournamenthandover) | **POST** /api/frontend/v1/tournaments/{tournament}/handover/decline | Turn down a Tournament offered to the logged-in Account |
| [**deleteAccount**](DefaultApi.md#deleteaccountoperation) | **DELETE** /api/frontend/v1/accounts/me | Delete the logged-in account |
| [**deleteCollection**](DefaultApi.md#deletecollection) | **DELETE** /api/frontend/v1/collections/{collection} |  |
| [**deleteCollectionEntry**](DefaultApi.md#deletecollectionentry) | **DELETE** /api/frontend/v1/collections/{collection}/entries/{entry} | Remove a stack from a collection |
| [**deleteCollectionFolder**](DefaultApi.md#deletecollectionfolder) | **DELETE** /api/frontend/v1/collection-folders/{folder} | Throw a folder away |
| [**deleteDeck**](DefaultApi.md#deletedeck) | **DELETE** /api/frontend/v1/decks/{deck} | Delete a deck, its list and its Physical deck |
| [**deleteDeckCard**](DefaultApi.md#deletedeckcard) | **DELETE** /api/frontend/v1/decks/{deck}/cards/{card} | Take a card out of a deck |
| [**deleteDeckFolder**](DefaultApi.md#deletedeckfolder) | **DELETE** /api/frontend/v1/folders/{folder} | Throw a folder away |
| [**deleteDeckTag**](DefaultApi.md#deletedecktag) | **DELETE** /api/frontend/v1/decks/{deck}/tags/{tag} | Delete a tag, taking it off every card it sat on |
| [**deleteGlobalTag**](DefaultApi.md#deleteglobaltag) | **DELETE** /api/frontend/v1/tags/{tag} | Throw a card-wide tag away, taking it off every card it sat on |
| [**deletePasskey**](DefaultApi.md#deletepasskey) | **DELETE** /api/frontend/v1/accounts/passkeys/{uuid} | Delete one of the logged-in account\&#39;s passkeys |
| [**deleteScannerSession**](DefaultApi.md#deletescannersession) | **DELETE** /api/frontend/v1/scanner-sessions/{session} | Delete a session and its staging area |
| [**deleteScannerSessionEntry**](DefaultApi.md#deletescannersessionentry) | **DELETE** /api/frontend/v1/scanner-sessions/{session}/entries/{entry} | Remove a staged stack |
| [**deleteTournament**](DefaultApi.md#deletetournament) | **DELETE** /api/frontend/v1/tournaments/{tournament} | Delete a Tournament and everything in it, as its Owner |
| [**deleteWatchList**](DefaultApi.md#deletewatchlist) | **DELETE** /api/frontend/v1/watch-lists/{list} | Throw a watch list away, taking every entry on it with it |
| [**deleteWatchListEntry**](DefaultApi.md#deletewatchlistentry) | **DELETE** /api/frontend/v1/watch-lists/{list}/entries/{entry} | Take a card off a watch list |
| [**discardDeckCards**](DefaultApi.md#discarddeckcardsoperation) | **POST** /api/frontend/v1/decks/{deck}/sourcing/discard | Throw a stack out of the Physical deck, and so out of the account |
| [**discardTournamentRound**](DefaultApi.md#discardtournamentround) | **DELETE** /api/frontend/v1/tournaments/{tournament}/rounds/{number} | Throw a previewed Round away, as an Organizer, to pair it again |
| [**disputeTournamentMatchResult**](DefaultApi.md#disputetournamentmatchresult) | **POST** /api/frontend/v1/tournaments/{tournament}/matches/{match}/dispute | Dispute the Result another Participant reported for one\&#39;s own Match |
| [**dropOutOfTournament**](DefaultApi.md#dropoutoftournament) | **POST** /api/frontend/v1/tournaments/{tournament}/drop | Drop the logged-in Account out of a Tournament it plays in |
| [**dropTournamentParticipant**](DefaultApi.md#droptournamentparticipant) | **POST** /api/frontend/v1/tournaments/{tournament}/participants/{participant}/drop | Drop a Participant, as an Organizer |
| [**endImpersonation**](DefaultApi.md#endimpersonation) | **DELETE** /api/frontend/v1/accounts/me/impersonation | End the session\&#39;s Impersonation, returning it to the impersonating Admin |
| [**endTournamentRound**](DefaultApi.md#endtournamentround) | **POST** /api/frontend/v1/tournaments/{tournament}/rounds/{number}/end | End a running Round once every Match has its Result, as an Organizer |
| [**fileScannerSession**](DefaultApi.md#filescannersessionoperation) | **POST** /api/frontend/v1/scanner-sessions/{session}/file | Atomically file every staged stack and empty the session |
| [**fillDeckCollection**](DefaultApi.md#filldeckcollectionoperation) | **POST** /api/frontend/v1/decks/{deck}/sourcing/fill | Declare that the deck holds what its list asks for |
| [**finishAddPasskey**](DefaultApi.md#finishaddpasskeyoperation) | **POST** /api/frontend/v1/accounts/passkeys/finish | Finish registering another passkey for the logged-in account |
| [**finishLogin**](DefaultApi.md#finishloginoperation) | **POST** /api/frontend/v1/auth/login/finish | Finish a passkey login |
| [**finishOidcLogin**](DefaultApi.md#finishoidclogin) | **GET** /api/frontend/v1/auth/oidc/callback | Finish an OIDC login: the provider sends the browser back here |
| [**finishRegistration**](DefaultApi.md#finishregistrationoperation) | **POST** /api/frontend/v1/auth/register/finish | Finish a passkey registration |
| [**followSharedTournament**](DefaultApi.md#followsharedtournament) | **GET** /api/frontend/v1/shared/tournaments/{token}/events | Follow what changes in the Tournament a share link points at, as Server-Sent Events |
| [**followTournament**](DefaultApi.md#followtournament) | **GET** /api/frontend/v1/tournaments/{tournament}/events | Follow what changes in a Tournament the reader may see, as Server-Sent Events |
| [**getAllCollectionFolders**](DefaultApi.md#getallcollectionfolders) | **GET** /api/frontend/v1/collection-folders | List every folder the account keeps for its collections |
| [**getAllCollections**](DefaultApi.md#getallcollections) | **GET** /api/frontend/v1/collections |  |
| [**getAllDeckFolders**](DefaultApi.md#getalldeckfolders) | **GET** /api/frontend/v1/folders | List every folder the account keeps |
| [**getAllDecks**](DefaultApi.md#getalldecks) | **GET** /api/frontend/v1/decks | The decks an account owns |
| [**getAllGlobalTags**](DefaultApi.md#getallglobaltags) | **GET** /api/frontend/v1/tags | Every tag the account keeps for all of its decks and collections |
| [**getAllScannerSessions**](DefaultApi.md#getallscannersessions) | **GET** /api/frontend/v1/scanner-sessions | List every scanner session and its current staging count |
| [**getAllWatchLists**](DefaultApi.md#getallwatchlists) | **GET** /api/frontend/v1/watch-lists | Every watch list the account keeps |
| [**getBracketFlags**](DefaultApi.md#getbracketflags) | **POST** /api/frontend/v1/printings/bracket-flags | Which Commander bracket rules the given printings count towards |
| [**getCollection**](DefaultApi.md#getcollection) | **GET** /api/frontend/v1/collections/{collection} | Fetch a single collection |
| [**getCollectionStatistics**](DefaultApi.md#getcollectionstatistics) | **GET** /api/frontend/v1/collections/{collection}/statistics |  |
| [**getCollectionTotals**](DefaultApi.md#getcollectiontotals) | **GET** /api/frontend/v1/collections/totals | How many cards the account owns and what they are worth |
| [**getDate**](DefaultApi.md#getdate) | **GET** /api/frontend/v1/dating/date/{deck} | The date planning a deck |
| [**getDates**](DefaultApi.md#getdates) | **GET** /api/frontend/v1/dating/dates | Matches and the Commanders that said no |
| [**getDatingProfile**](DefaultApi.md#getdatingprofile) | **GET** /api/frontend/v1/dating/profile | What Commanders see of the account |
| [**getDatingSets**](DefaultApi.md#getdatingsets) | **GET** /api/frontend/v1/dating/sets | The sets the stack can be filtered by |
| [**getDatingStack**](DefaultApi.md#getdatingstack) | **POST** /api/frontend/v1/dating/stack | The next Commanders to swipe |
| [**getDeck**](DefaultApi.md#getdeck) | **GET** /api/frontend/v1/decks/{deck} | Fetch a single deck, with the caller\&#39;s role on it |
| [**getDeckAdvisorSettings**](DefaultApi.md#getdeckadvisorsettings) | **GET** /api/frontend/v1/decks/{deck}/advisor-settings | Read this deck\&#39;s advisor settings |
| [**getDeckDeviation**](DefaultApi.md#getdeckdeviation) | **GET** /api/frontend/v1/decks/{deck}/deviation | The Deviation between the deck list and the Physical deck |
| [**getDeckFormats**](DefaultApi.md#getdeckformats) | **GET** /api/frontend/v1/decks/formats | What the offered formats ask of a deck |
| [**getDeckHistory**](DefaultApi.md#getdeckhistory) | **GET** /api/frontend/v1/decks/{deck}/history | A deck\&#39;s Deck history, newest first |
| [**getDeckPoint**](DefaultApi.md#getdeckpoint) | **GET** /api/frontend/v1/decks/{deck}/history/{change} | The deck as it was right after one of its Deck changes, read-only |
| [**getDeckSourcing**](DefaultApi.md#getdecksourcing) | **GET** /api/frontend/v1/decks/{deck}/sourcing | What the deck asks for, what is in it, and where the rest could come from |
| [**getDeckValues**](DefaultApi.md#getdeckvalues) | **GET** /api/frontend/v1/decks/{deck}/values | What the deck\&#39;s list costs, what its Physical deck is worth and what |
| [**getDecksSharedWithMe**](DefaultApi.md#getdeckssharedwithme) | **GET** /api/frontend/v1/decks/shared-with-me | The decks other Accounts named the caller on, alphabetically by name |
| [**getDefaultPrintingOrder**](DefaultApi.md#getdefaultprintingorder) | **GET** /api/frontend/v1/accounts/me/default-printing-order | The logged-in account\&#39;s Default printing order |
| [**getMatchLifeConflict**](DefaultApi.md#getmatchlifeconflict) | **GET** /api/frontend/v1/tournaments/{tournament}/matches/{match}/life-history/conflicts/{conflict} | Reads one recovered branch without applying it to the Match. |
| [**getMatchLifeHistory**](DefaultApi.md#getmatchlifehistory) | **GET** /api/frontend/v1/tournaments/{tournament}/matches/{match}/life-history | Observe uploaded history without claiming the recording device. |
| [**getMpcfillCardbacks**](DefaultApi.md#getmpcfillcardbacks) | **GET** /api/frontend/v1/mpcfill/cardbacks | The card backs MPCFill offers |
| [**getMpcfillFavorites**](DefaultApi.md#getmpcfillfavorites) | **GET** /api/frontend/v1/mpcfill/favorites | Everything the account starred |
| [**getMyTournamentDeck**](DefaultApi.md#getmytournamentdeck) | **GET** /api/frontend/v1/tournaments/{tournament}/deck | The logged-in Account\&#39;s own Registered deck in a Tournament it plays in |
| [**getMyTournamentMatch**](DefaultApi.md#getmytournamentmatch) | **GET** /api/frontend/v1/tournaments/{tournament}/my-match | The reader\&#39;s Match in the running Round of a Tournament, with the round timer |
| [**getMyTournaments**](DefaultApi.md#getmytournaments) | **GET** /api/frontend/v1/tournaments/mine | The Tournaments the logged-in Account organizes and the ones it plays in |
| [**getOracleTags**](DefaultApi.md#getoracletags) | **GET** /api/frontend/v1/printings/{printing}/oracle-tags | What the card on a printing does, as the Scryfall Tagger project tags it |
| [**getPendingOidcLogin**](DefaultApi.md#getpendingoidclogin) | **GET** /api/frontend/v1/auth/oidc/pending | The session\&#39;s OIDC login waiting for its username step |
| [**getPhysicalDeck**](DefaultApi.md#getphysicaldeck) | **GET** /api/frontend/v1/decks/{deck}/physical-deck | What lies in the Physical deck: real cards and Proxies |
| [**getPriceHistory**](DefaultApi.md#getpricehistory) | **GET** /api/frontend/v1/printings/{printing}/price-history | What a card has cost over time |
| [**getPrintingLanguages**](DefaultApi.md#getprintinglanguages) | **GET** /api/frontend/v1/printings/{printing}/languages | Every language the same card exists in |
| [**getPublicCollection**](DefaultApi.md#getpubliccollection) | **GET** /api/frontend/v1/explore/collections/{collection} | Fetch one collection its owner put on show |
| [**getPublicCollectionStatistics**](DefaultApi.md#getpubliccollectionstatistics) | **GET** /api/frontend/v1/explore/collections/{collection}/statistics | Count a public collection\&#39;s statistics |
| [**getPublicDeck**](DefaultApi.md#getpublicdeck) | **GET** /api/frontend/v1/explore/decks/{deck} | Fetch one deck its owner put on show |
| [**getPublicProfile**](DefaultApi.md#getpublicprofile) | **GET** /api/frontend/v1/explore/profiles/{username} | Fetch an account\&#39;s public profile: what it put on show |
| [**getPushSettings**](DefaultApi.md#getpushsettings) | **GET** /api/frontend/v1/accounts/me/push | The logged-in account\&#39;s push settings and the key its devices subscribe with |
| [**getScannerSession**](DefaultApi.md#getscannersession) | **GET** /api/frontend/v1/scanner-sessions/{session} | Read one session from any signed-in device |
| [**getSharedCollection**](DefaultApi.md#getsharedcollection) | **GET** /api/frontend/v1/shared/collections/{token} | Fetch the collection a share link points at |
| [**getSharedCollectionStatistics**](DefaultApi.md#getsharedcollectionstatistics) | **GET** /api/frontend/v1/shared/collections/{token}/statistics | Count a shared collection\&#39;s statistics |
| [**getSharedDeck**](DefaultApi.md#getshareddeck) | **GET** /api/frontend/v1/shared/decks/{token} | Fetch the deck a share link points at |
| [**getSharedTournament**](DefaultApi.md#getsharedtournament) | **GET** /api/frontend/v1/shared/tournaments/{token} | Fetch the Tournament a share link points at |
| [**getSharedTournamentStandings**](DefaultApi.md#getsharedtournamentstandings) | **GET** /api/frontend/v1/shared/tournaments/{token}/standings | The standings of the Tournament a share link points at |
| [**getTournament**](DefaultApi.md#gettournament) | **GET** /api/frontend/v1/tournaments/{tournament} | Fetch a Tournament by its id |
| [**getTournamentHandovers**](DefaultApi.md#gettournamenthandovers) | **GET** /api/frontend/v1/tournaments/handovers | The Tournaments offered to the logged-in Account to take over, latest start first |
| [**getTournamentMatchPlay**](DefaultApi.md#gettournamentmatchplay) | **GET** /api/frontend/v1/tournaments/{tournament}/matches/{match}/play | Opens a Match for its Participants or Organizers without recording or submitting any Result. |
| [**getTournamentStandings**](DefaultApi.md#gettournamentstandings) | **GET** /api/frontend/v1/tournaments/{tournament}/standings | The standings of a Tournament: Match points from every Result so far |
| [**getWatchList**](DefaultApi.md#getwatchlist) | **GET** /api/frontend/v1/watch-lists/{list} | One watch list, without what is on it |
| [**getWatchListAlarms**](DefaultApi.md#getwatchlistalarms) | **GET** /api/frontend/v1/watch-lists/alarms | Every alarm standing across the account\&#39;s watch lists |
| [**importDeckCards**](DefaultApi.md#importdeckcardsoperation) | **POST** /api/frontend/v1/decks/{deck}/cards/import | Write a whole decklist into a deck |
| [**leaveDeck**](DefaultApi.md#leavedeck) | **POST** /api/frontend/v1/decks/{deck}/leave | Take oneself off a deck another Account named one on |
| [**listCollectionCards**](DefaultApi.md#listcollectioncards) | **GET** /api/frontend/v1/collections/{collection}/cards | List a page of a collection\&#39;s cards, sorted and filtered |
| [**listCollectionEntries**](DefaultApi.md#listcollectionentries) | **GET** /api/frontend/v1/collections/{collection}/entries | List every stack filed in a collection |
| [**listCollectionOnLoan**](DefaultApi.md#listcollectiononloan) | **GET** /api/frontend/v1/collections/{collection}/on-loan | Count a collection\&#39;s statistics |
| [**listDeckCards**](DefaultApi.md#listdeckcards) | **GET** /api/frontend/v1/decks/{deck}/cards | Every card of a deck, with the catalog data and the tags on it |
| [**listDeckCollaborators**](DefaultApi.md#listdeckcollaborators) | **GET** /api/frontend/v1/decks/{deck}/collaborators | The owner and the Collaborators of a deck, the latter alphabetically by username |
| [**listMatchLifeConflicts**](DefaultApi.md#listmatchlifeconflicts) | **GET** /api/frontend/v1/tournaments/{tournament}/matches/{match}/life-history/conflicts | Lists recovered branches only for this Match\&#39;s authorized audience. |
| [**listOpenidProviders**](DefaultApi.md#listopenidproviders) | **GET** /api/frontend/v1/auth/oidc/providers | List the OpenID providers people may log in through |
| [**listPasskeys**](DefaultApi.md#listpasskeys) | **GET** /api/frontend/v1/accounts/passkeys | List the passkeys of the logged-in account |
| [**listPublicCollectionCards**](DefaultApi.md#listpubliccollectioncards) | **GET** /api/frontend/v1/explore/collections/{collection}/cards | List a page of a public collection\&#39;s cards, sorted and filtered |
| [**listPublicDeckCards**](DefaultApi.md#listpublicdeckcards) | **GET** /api/frontend/v1/explore/decks/{deck}/cards | Every card of a public deck, with the catalog data and the tags on it |
| [**listPublicTournaments**](DefaultApi.md#listpublictournaments) | **GET** /api/frontend/v1/tournaments | The public Tournaments, narrowed down by the filters given |
| [**listSharedCollectionCards**](DefaultApi.md#listsharedcollectioncards) | **GET** /api/frontend/v1/shared/collections/{token}/cards | List a page of a shared collection\&#39;s cards, sorted and filtered |
| [**listSharedDeckCards**](DefaultApi.md#listshareddeckcards) | **GET** /api/frontend/v1/shared/decks/{token}/cards | Every card of a shared deck, with the catalog data and the tags on it |
| [**listSharedTournamentParticipants**](DefaultApi.md#listsharedtournamentparticipants) | **GET** /api/frontend/v1/shared/tournaments/{token}/participants | The Participants of the Tournament a share link points at |
| [**listSharedTournamentRegisteredLists**](DefaultApi.md#listsharedtournamentregisteredlists) | **GET** /api/frontend/v1/shared/tournaments/{token}/registered-lists | The shared lists of the Tournament a share link points at, once it is Finished |
| [**listSharedTournamentRounds**](DefaultApi.md#listsharedtournamentrounds) | **GET** /api/frontend/v1/shared/tournaments/{token}/rounds | The Rounds of the Tournament a share link points at |
| [**listTournamentOrganizers**](DefaultApi.md#listtournamentorganizers) | **GET** /api/frontend/v1/tournaments/{tournament}/organizers | Who runs a Tournament, and whom its Owner offered it to |
| [**listTournamentParticipantDecks**](DefaultApi.md#listtournamentparticipantdecks) | **GET** /api/frontend/v1/tournaments/{tournament}/participants/{participant}/decks | The decks a Participant\&#39;s Account owns, as an Organizer about to register one |
| [**listTournamentParticipants**](DefaultApi.md#listtournamentparticipants) | **GET** /api/frontend/v1/tournaments/{tournament}/participants | The Participants of a Tournament the reader may see |
| [**listTournamentRegisteredDecks**](DefaultApi.md#listtournamentregistereddecks) | **GET** /api/frontend/v1/tournaments/{tournament}/registered-decks | Every Registered deck of a Tournament, as an Organizer |
| [**listTournamentRegisteredLists**](DefaultApi.md#listtournamentregisteredlists) | **GET** /api/frontend/v1/tournaments/{tournament}/registered-lists | The Registered decks\&#39; lists the reader may see |
| [**listTournamentRounds**](DefaultApi.md#listtournamentrounds) | **GET** /api/frontend/v1/tournaments/{tournament}/rounds | The Rounds of a Tournament the reader may see |
| [**listWatchListCopies**](DefaultApi.md#listwatchlistcopies) | **GET** /api/frontend/v1/watch-lists/{list}/entries/{entry}/copies | Where the copies of one watched card are |
| [**listWatchListEntries**](DefaultApi.md#listwatchlistentries) | **GET** /api/frontend/v1/watch-lists/{list}/entries | Everything one watch list page is drawn from |
| [**logout**](DefaultApi.md#logout) | **GET** /api/frontend/v1/auth/logout | Log out, dropping the session |
| [**me**](DefaultApi.md#me) | **GET** /api/frontend/v1/accounts/me | The account the current session acts as |
| [**mergeCollectionEntries**](DefaultApi.md#mergecollectionentriesoperation) | **POST** /api/frontend/v1/collections/{collection}/entries/merge | Combine stacks of the same cards into one |
| [**moveDeckCard**](DefaultApi.md#movedeckcardoperation) | **POST** /api/frontend/v1/decks/{deck}/cards/{card}/move | Move copies of a Deck entry to another zone |
| [**offerTournamentHandover**](DefaultApi.md#offertournamenthandover) | **PUT** /api/frontend/v1/tournaments/{tournament}/handover | Offer a Tournament to an Account by its username, as its Owner |
| [**pairTournamentRound**](DefaultApi.md#pairtournamentround) | **POST** /api/frontend/v1/tournaments/{tournament}/rounds | Pair the next Round as a preview, as an Organizer |
| [**putDeckCollaborator**](DefaultApi.md#putdeckcollaboratoroperation) | **PUT** /api/frontend/v1/decks/{deck}/collaborators | Name an Account on a deck by its username, or change the level it is named at |
| [**putDeckProxies**](DefaultApi.md#putdeckproxiesoperation) | **POST** /api/frontend/v1/decks/{deck}/sourcing/proxy | Put Proxies into the Physical deck for a Deck entry |
| [**readDeckUrl**](DefaultApi.md#readdeckurloperation) | **POST** /api/frontend/v1/decks/import/url | Read a decklist off a link to another builder, or off one of our own links |
| [**recoverAccount**](DefaultApi.md#recoveraccountoperation) | **POST** /api/frontend/v1/auth/recover | Send a fresh registration link to an account\&#39;s stored address |
| [**redoDeckChange**](DefaultApi.md#redodeckchange) | **POST** /api/frontend/v1/decks/{deck}/history/redo | Apply the latest undone Deck change again |
| [**registerMyTournamentDeck**](DefaultApi.md#registermytournamentdeck) | **PUT** /api/frontend/v1/tournaments/{tournament}/deck | Register one of the logged-in Account\&#39;s decks for a Tournament it plays in, |
| [**registerTournamentParticipantDeck**](DefaultApi.md#registertournamentparticipantdeck) | **PUT** /api/frontend/v1/tournaments/{tournament}/participants/{participant}/deck | Register or swap a Participant\&#39;s Registered deck, as an Organizer |
| [**releaseMatchLifeHistory**](DefaultApi.md#releasematchlifehistory) | **POST** /api/frontend/v1/tournaments/{tournament}/matches/{match}/life-history/release | Release a synchronized recording slot without deleting its history. |
| [**removeDeckCheckpoint**](DefaultApi.md#removedeckcheckpoint) | **DELETE** /api/frontend/v1/decks/{deck}/history/{change}/checkpoint | Remove the Deck checkpoint of one of the deck\&#39;s Deck changes |
| [**removeDeckCollaborator**](DefaultApi.md#removedeckcollaborator) | **DELETE** /api/frontend/v1/decks/{deck}/collaborators/{account} | Take an Account off a deck |
| [**removeMyTournamentDeck**](DefaultApi.md#removemytournamentdeck) | **DELETE** /api/frontend/v1/tournaments/{tournament}/deck | Remove the logged-in Account\&#39;s own Registered deck, to play without one |
| [**removeTournamentCoOrganizer**](DefaultApi.md#removetournamentcoorganizer) | **DELETE** /api/frontend/v1/tournaments/{tournament}/organizers/{account} | Take a Co-organizer off a Tournament |
| [**removeTournamentParticipant**](DefaultApi.md#removetournamentparticipant) | **DELETE** /api/frontend/v1/tournaments/{tournament}/participants/{participant} | Take a Participant out of a Tournament, as an Organizer |
| [**removeTournamentParticipantDeck**](DefaultApi.md#removetournamentparticipantdeck) | **DELETE** /api/frontend/v1/tournaments/{tournament}/participants/{participant}/deck | Remove a Participant\&#39;s Registered deck, as an Organizer, at any time |
| [**renameAccount**](DefaultApi.md#renameaccountoperation) | **PUT** /api/frontend/v1/accounts/me/username | Rename the logged-in account |
| [**renamePasskey**](DefaultApi.md#renamepasskeyoperation) | **PUT** /api/frontend/v1/accounts/passkeys/{uuid} | Rename one of the logged-in account\&#39;s passkeys |
| [**replaceDeckProxy**](DefaultApi.md#replacedeckproxyoperation) | **POST** /api/frontend/v1/decks/{deck}/sourcing/replace-proxy | Replace Proxies with real copies out of a collection |
| [**replaceMpcfillFavorite**](DefaultApi.md#replacempcfillfavorite) | **PUT** /api/frontend/v1/mpcfill/favorites/images/{favorite}/replacement | Move a star to the file that replaced its image |
| [**reportTournamentMatchResult**](DefaultApi.md#reporttournamentmatchresult) | **POST** /api/frontend/v1/tournaments/{tournament}/matches/{match}/report | Report the Result of one\&#39;s own Match, as its Participant |
| [**resetDatingPasses**](DefaultApi.md#resetdatingpasses) | **DELETE** /api/frontend/v1/dating/passes | Forget every pass |
| [**resetDeck**](DefaultApi.md#resetdeck) | **POST** /api/frontend/v1/decks/{deck}/history/{change}/reset | Bring the deck back to how it was right after one of its Deck changes |
| [**resolvePrintings**](DefaultApi.md#resolveprintingsoperation) | **POST** /api/frontend/v1/printings/resolve | Place cards in the catalog |
| [**returnDeckCards**](DefaultApi.md#returndeckcardsoperation) | **POST** /api/frontend/v1/decks/{deck}/sourcing/return | Sort copies out of the Physical deck back into a collection |
| [**rewindSwipe**](DefaultApi.md#rewindswipe) | **DELETE** /api/frontend/v1/dating/swipes/last | Undo the newest swipe |
| [**rotateDeckShareToken**](DefaultApi.md#rotatedecksharetoken) | **POST** /api/frontend/v1/decks/{deck}/share-token | Mint a fresh secret for a deck\&#39;s share link |
| [**rotateShareToken**](DefaultApi.md#rotatesharetoken) | **POST** /api/frontend/v1/collections/{collection}/share-token | Mint a fresh secret for a collection\&#39;s share link |
| [**saveMatchLifeHistory**](DefaultApi.md#savematchlifehistory) | **PUT** /api/frontend/v1/tournaments/{tournament}/matches/{match}/life-history | Upload history using only the active recording Account, device and private capability. |
| [**searchCollaboratorCandidates**](DefaultApi.md#searchcollaboratorcandidates) | **GET** /api/frontend/v1/decks/{deck}/collaborators/candidates | Accounts whose username starts with what the owner typed, to name on a deck |
| [**searchMpcfillArt**](DefaultApi.md#searchmpcfillart) | **POST** /api/frontend/v1/mpcfill/search | The art MPCFill has for these cards |
| [**searchPublicDecks**](DefaultApi.md#searchpublicdecks) | **GET** /api/frontend/v1/explore/decks | Search the decks their owners put on show |
| [**sendBugReport**](DefaultApi.md#sendbugreportoperation) | **POST** /api/frontend/v1/bug-reports | Send a Bug report |
| [**setCollectionFolder**](DefaultApi.md#setcollectionfolderoperation) | **POST** /api/frontend/v1/collections/{collection}/folder | File a collection into one of the account\&#39;s folders |
| [**setCollectionFolderParent**](DefaultApi.md#setcollectionfolderparentoperation) | **POST** /api/frontend/v1/collection-folders/{folder}/parent | Put a folder, with everything in it, into another one or at the top |
| [**setDeckAdvisorSettings**](DefaultApi.md#setdeckadvisorsettings) | **PUT** /api/frontend/v1/decks/{deck}/advisor-settings | Replace this deck\&#39;s advisor settings |
| [**setDeckBracket**](DefaultApi.md#setdeckbracketoperation) | **PUT** /api/frontend/v1/decks/{deck}/bracket | Say which Commander bracket the deck is built to |
| [**setDeckCheckpoint**](DefaultApi.md#setdeckcheckpointoperation) | **PUT** /api/frontend/v1/decks/{deck}/history/{change}/checkpoint | Name one of the deck\&#39;s Deck changes with a Deck checkpoint, or rename its |
| [**setDeckColors**](DefaultApi.md#setdeckcolorsoperation) | **PUT** /api/frontend/v1/decks/{deck}/colors | Overrule which colours the deck may play |
| [**setDeckFolder**](DefaultApi.md#setdeckfolderoperation) | **POST** /api/frontend/v1/decks/{deck}/folder | File a deck into one of the account\&#39;s folders |
| [**setDeckFolderParent**](DefaultApi.md#setdeckfolderparentoperation) | **POST** /api/frontend/v1/folders/{folder}/parent | Put a folder, with everything in it, into another one or at the top |
| [**setDeckRuleZero**](DefaultApi.md#setdeckrulezerooperation) | **PUT** /api/frontend/v1/decks/{deck}/rule-zero | Record the house rules the deck is played under, colours included |
| [**setDefaultPrintingOrder**](DefaultApi.md#setdefaultprintingorderoperation) | **PUT** /api/frontend/v1/accounts/me/default-printing-order | Change the logged-in account\&#39;s Default printing order |
| [**setMpcfillFavoriteDrives**](DefaultApi.md#setmpcfillfavoritedrives) | **PUT** /api/frontend/v1/mpcfill/favorites/drives | Set the starred drives, first one first |
| [**setMyTournamentListSharing**](DefaultApi.md#setmytournamentlistsharing) | **PUT** /api/frontend/v1/tournaments/{tournament}/deck/sharing | Choose whether others may see the logged-in Account\&#39;s list once the |
| [**setPushSettings**](DefaultApi.md#setpushsettingsoperation) | **PUT** /api/frontend/v1/accounts/me/push | Turn tournament pushes on or off for every device of the logged-in account |
| [**setTournamentMatchResult**](DefaultApi.md#settournamentmatchresult) | **PUT** /api/frontend/v1/tournaments/{tournament}/matches/{match}/result | Set or correct the Result of a Match, as an Organizer |
| [**setTournamentParticipantCheckedIn**](DefaultApi.md#settournamentparticipantcheckedin) | **PUT** /api/frontend/v1/tournaments/{tournament}/participants/{participant}/checked-in | Check a Participant in or out, as an Organizer |
| [**setTournamentParticipantPaid**](DefaultApi.md#settournamentparticipantpaid) | **PUT** /api/frontend/v1/tournaments/{tournament}/participants/{participant}/paid | Mark a Participant paid or unpaid, as an Organizer |
| [**setTournamentRoundTimer**](DefaultApi.md#settournamentroundtimer) | **PUT** /api/frontend/v1/tournaments/{tournament}/rounds/{number}/timer | Pause, resume, adjust or reset the round timer of a running Round, as an Organizer |
| [**setTournamentSwissRounds**](DefaultApi.md#settournamentswissrounds) | **PUT** /api/frontend/v1/tournaments/{tournament}/swiss-rounds | Set how many Swiss Rounds are played, as an Organizer |
| [**setVisibilityCollection**](DefaultApi.md#setvisibilitycollection) | **POST** /api/frontend/v1/collections/{collection} | Change who may see a collection |
| [**setVisibilityDeck**](DefaultApi.md#setvisibilitydeck) | **POST** /api/frontend/v1/decks/{deck} | Change who may see a deck |
| [**signUpForSharedTournament**](DefaultApi.md#signupforsharedtournament) | **POST** /api/frontend/v1/shared/tournaments/{token}/sign-up | Sign the logged-in Account up for the Tournament a share link points at |
| [**signUpForTournament**](DefaultApi.md#signupfortournament) | **POST** /api/frontend/v1/tournaments/{tournament}/sign-up | Sign the logged-in Account up for a Tournament it sees by its id |
| [**signup**](DefaultApi.md#signupoperation) | **POST** /api/frontend/v1/auth/signup | Sign up for a new account |
| [**splitCollectionEntry**](DefaultApi.md#splitcollectionentryoperation) | **POST** /api/frontend/v1/collections/{collection}/entries/{entry}/split | Move copies out of a stack into a new one |
| [**starMpcfillImage**](DefaultApi.md#starmpcfillimage) | **PUT** /api/frontend/v1/mpcfill/favorites/images | Star an image for a face, or star it again as the newest |
| [**startAddPasskey**](DefaultApi.md#startaddpasskey) | **POST** /api/frontend/v1/accounts/passkeys/start | Start registering another passkey for the logged-in account |
| [**startDate**](DefaultApi.md#startdateoperation) | **POST** /api/frontend/v1/dating/dates/{commander}/plan | Plan a deck\&#39;s themes on a date with its Commander |
| [**startLogin**](DefaultApi.md#startloginoperation) | **POST** /api/frontend/v1/auth/login/start | Start a passkey login for a given username |
| [**startOidcLogin**](DefaultApi.md#startoidcloginoperation) | **POST** /api/frontend/v1/auth/oidc/start | Start an OIDC login, for signing up and logging in alike |
| [**startRegistration**](DefaultApi.md#startregistrationoperation) | **POST** /api/frontend/v1/auth/register/start | Start a passkey registration |
| [**startTournamentRound**](DefaultApi.md#starttournamentround) | **POST** /api/frontend/v1/tournaments/{tournament}/rounds/{number}/start | Start a previewed Round, as an Organizer: from now on everybody sees it |
| [**subscribePushDevice**](DefaultApi.md#subscribepushdeviceoperation) | **POST** /api/frontend/v1/accounts/me/push/devices | Subscribe this device to the logged-in account\&#39;s pushes |
| [**swapDeckCard**](DefaultApi.md#swapdeckcardoperation) | **POST** /api/frontend/v1/decks/{deck}/cards/{card}/swap | Give up copies of a Deck entry for another card in the same zone |
| [**swipeCommander**](DefaultApi.md#swipecommander) | **POST** /api/frontend/v1/dating/swipes | Swipe on a Commander; a like is answered by the Commander |
| [**takeApartPhysicalDeck**](DefaultApi.md#takeapartphysicaldeckoperation) | **POST** /api/frontend/v1/decks/{deck}/sourcing/take-apart | Take the Physical deck apart |
| [**takeBackTournamentRound**](DefaultApi.md#takebacktournamentround) | **POST** /api/frontend/v1/tournaments/{tournament}/rounds/{number}/take-back | Take back the latest ended Round, as an Organizer: it runs again |
| [**takeDeckCards**](DefaultApi.md#takedeckcardsoperation) | **POST** /api/frontend/v1/decks/{deck}/sourcing/take | Move copies out of a collection and into the Physical deck |
| [**takeoverMatchLifeHistory**](DefaultApi.md#takeovermatchlifehistory) | **POST** /api/frontend/v1/tournaments/{tournament}/matches/{match}/life-history/takeover | Explicitly take over the confirmed latest saved state while online. |
| [**unassignCollectionEntryTag**](DefaultApi.md#unassigncollectionentrytag) | **DELETE** /api/frontend/v1/collections/{collection}/entries/{entry}/tags/{tag} | Take a card-wide tag off a stack, see [&#x60;assign_collection_entry_tag&#x60;] |
| [**unassignDeckCardTag**](DefaultApi.md#unassigndeckcardtag) | **DELETE** /api/frontend/v1/decks/{deck}/cards/{card}/tags/{tag} | Take a tag off a card |
| [**undoDeckChange**](DefaultApi.md#undodeckchange) | **POST** /api/frontend/v1/decks/{deck}/history/undo | Take back the latest Deck change that is not undone yet |
| [**unmatchDate**](DefaultApi.md#unmatchdate) | **POST** /api/frontend/v1/dating/dates/{commander}/unmatch | End a match |
| [**unstarMpcfillImage**](DefaultApi.md#unstarmpcfillimage) | **DELETE** /api/frontend/v1/mpcfill/favorites/images/{favorite} | Take the star off an image |
| [**unsubscribePushDevice**](DefaultApi.md#unsubscribepushdevice) | **POST** /api/frontend/v1/accounts/me/push/devices/unsubscribe | Unsubscribe one of the logged-in account\&#39;s devices; a device that is none of its is left alone |
| [**updateCollection**](DefaultApi.md#updatecollectionoperation) | **PUT** /api/frontend/v1/collections/{collection} |  |
| [**updateCollectionEntry**](DefaultApi.md#updatecollectionentryoperation) | **PATCH** /api/frontend/v1/collections/{collection}/entries/{entry} | Change a stack: its count, condition, finish, signature, price, date or printing |
| [**updateCollectionFolder**](DefaultApi.md#updatecollectionfolderoperation) | **PUT** /api/frontend/v1/collection-folders/{folder} | Rename a folder |
| [**updateDatingProfile**](DefaultApi.md#updatedatingprofile) | **PUT** /api/frontend/v1/dating/profile | Answer the dating-profile questions |
| [**updateDeck**](DefaultApi.md#updatedeckoperation) | **PUT** /api/frontend/v1/decks/{deck} | Rename a deck, change its description or the format it is built for |
| [**updateDeckCard**](DefaultApi.md#updatedeckcardoperation) | **PATCH** /api/frontend/v1/decks/{deck}/cards/{card} | Change a Deck entry: its count, its zone or the print it sleeves |
| [**updateDeckFolder**](DefaultApi.md#updatedeckfolderoperation) | **PUT** /api/frontend/v1/folders/{folder} | Rename a folder |
| [**updateDeckTag**](DefaultApi.md#updatedecktagoperation) | **PUT** /api/frontend/v1/decks/{deck}/tags/{tag} | Rename a tag, change its marker or move its scope |
| [**updateGlobalTag**](DefaultApi.md#updateglobaltagoperation) | **PUT** /api/frontend/v1/tags/{tag} | Rename a card-wide tag or change its marker |
| [**updateScannerSession**](DefaultApi.md#updatescannersessionoperation) | **PUT** /api/frontend/v1/scanner-sessions/{session} | Rename a session or change its marker and preferred collection |
| [**updateScannerSessionEntry**](DefaultApi.md#updatescannersessionentryoperation) | **PATCH** /api/frontend/v1/scanner-sessions/{session}/entries/{entry} | Adjust count, finish, signed state, paid price or printing |
| [**updateTournament**](DefaultApi.md#updatetournament) | **PUT** /api/frontend/v1/tournaments/{tournament} | Replace a Tournament\&#39;s settings, as one of its Organizers |
| [**updateWatchList**](DefaultApi.md#updatewatchlistoperation) | **PUT** /api/frontend/v1/watch-lists/{list} | Rename a watch list or change its marker |
| [**updateWatchListEntry**](DefaultApi.md#updatewatchlistentryoperation) | **PUT** /api/frontend/v1/watch-lists/{list}/entries/{entry} | Change some of an entry\&#39;s fields, leaving the rest alone |
| [**withdrawTournamentHandover**](DefaultApi.md#withdrawtournamenthandover) | **DELETE** /api/frontend/v1/tournaments/{tournament}/handover | Withdraw the pending offer of a Tournament, as its Owner |
| [**withdrawTournamentSignUp**](DefaultApi.md#withdrawtournamentsignup) | **DELETE** /api/frontend/v1/tournaments/{tournament}/sign-up | Withdraw the logged-in Account\&#39;s own sign-up |



## acceptTournamentHandover

> TournamentResponse acceptTournamentHandover(tournament)

Take over a Tournament offered to the logged-in Account

Take over a Tournament offered to the logged-in Account  It becomes the Owner; the former Owner stays as a Co-organizer.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AcceptTournamentHandoverRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies AcceptTournamentHandoverRequest;

  try {
    const data = await api.acceptTournamentHandover(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**TournamentResponse**](TournamentResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## acknowledgeWatchListAlarm

> any acknowledgeWatchListAlarm(list, entry)

Mark an alarm as seen

Mark an alarm as seen  Only the reading is recorded. The alarm itself stays on the entry until the price rises back through the threshold, because it is still true.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AcknowledgeWatchListAlarmRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    list: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    entry: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies AcknowledgeWatchListAlarmRequest;

  try {
    const data = await api.acknowledgeWatchListAlarm(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **list** | `string` |  | [Defaults to `undefined`] |
| **entry** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## addCollectionEntries

> any addCollectionEntries(collection, AddCollectionEntriesRequest)

File stacks of cards into a collection

File stacks of cards into a collection

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AddCollectionEntriesOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // AddCollectionEntriesRequest
    AddCollectionEntriesRequest: ...,
  } satisfies AddCollectionEntriesOperationRequest;

  try {
    const data = await api.addCollectionEntries(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |
| **AddCollectionEntriesRequest** | [AddCollectionEntriesRequest](AddCollectionEntriesRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## addDeckCard

> DeckCardResponse addDeckCard(deck, AddDeckCardRequest)

Put a card into a deck

Put a card into a deck  Copies joining an alike Deck entry (same printing, zone and finish) raise its count instead of opening a second line beside it. The answer is the entry\&#39;s bookkeeping fields either way; catalog data and tags come from the list endpoint.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AddDeckCardOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // AddDeckCardRequest
    AddDeckCardRequest: ...,
  } satisfies AddDeckCardOperationRequest;

  try {
    const data = await api.addDeckCard(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **AddDeckCardRequest** | [AddDeckCardRequest](AddDeckCardRequest.md) |  | |

### Return type

[**DeckCardResponse**](DeckCardResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## addScannerSessionEntry

> ScannerSessionEntryResponse addScannerSessionEntry(session, AddScannerSessionEntryRequest)

Add scanned copies to a session

Add scanned copies to a session

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AddScannerSessionEntryOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    session: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // AddScannerSessionEntryRequest
    AddScannerSessionEntryRequest: ...,
  } satisfies AddScannerSessionEntryOperationRequest;

  try {
    const data = await api.addScannerSessionEntry(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **session** | `string` |  | [Defaults to `undefined`] |
| **AddScannerSessionEntryRequest** | [AddScannerSessionEntryRequest](AddScannerSessionEntryRequest.md) |  | |

### Return type

[**ScannerSessionEntryResponse**](ScannerSessionEntryResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## addTournamentAccount

> AddTournamentAccount200Response addTournamentAccount(tournament, AddAccountParticipantRequest)

Add an Account as a Participant by its username, as an Organizer

Add an Account as a Participant by its username, as an Organizer  An Organizer may add itself. In Registration, and as a late Participant until the Swiss Rounds are over; the participant limit does not hold Organizers back. Unknown usernames are capped per caller, see [&#x60;unknown_username&#x60;].

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AddTournamentAccountRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // AddAccountParticipantRequest
    AddAccountParticipantRequest: ...,
  } satisfies AddTournamentAccountRequest;

  try {
    const data = await api.addTournamentAccount(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **AddAccountParticipantRequest** | [AddAccountParticipantRequest](AddAccountParticipantRequest.md) |  | |

### Return type

[**AddTournamentAccount200Response**](AddTournamentAccount200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## addTournamentCoOrganizer

> AddTournamentCoOrganizer200Response addTournamentCoOrganizer(tournament, NameAccountRequest)

Name an Account a Co-organizer by its username, as one of the Organizers

Name an Account a Co-organizer by its username, as one of the Organizers  Unknown usernames are capped per caller, see [&#x60;unknown_username&#x60;].

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AddTournamentCoOrganizerRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // NameAccountRequest
    NameAccountRequest: ...,
  } satisfies AddTournamentCoOrganizerRequest;

  try {
    const data = await api.addTournamentCoOrganizer(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **NameAccountRequest** | [NameAccountRequest](NameAccountRequest.md) |  | |

### Return type

[**AddTournamentCoOrganizer200Response**](AddTournamentCoOrganizer200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## addTournamentGuest

> AddTournamentGuest200Response addTournamentGuest(tournament, AddGuestParticipantRequest)

Add a Guest by name, as an Organizer

Add a Guest by name, as an Organizer  In Registration, and as a late Participant until the Swiss Rounds are over. The name is trimmed; two Guests may share one.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AddTournamentGuestRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // AddGuestParticipantRequest
    AddGuestParticipantRequest: ...,
  } satisfies AddTournamentGuestRequest;

  try {
    const data = await api.addTournamentGuest(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **AddGuestParticipantRequest** | [AddGuestParticipantRequest](AddGuestParticipantRequest.md) |  | |

### Return type

[**AddTournamentGuest200Response**](AddTournamentGuest200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## addWatchListEntry

> any addWatchListEntry(list, AddWatchListEntryRequest)

Put a card on a watch list

Put a card on a watch list

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AddWatchListEntryOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    list: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // AddWatchListEntryRequest
    AddWatchListEntryRequest: ...,
  } satisfies AddWatchListEntryOperationRequest;

  try {
    const data = await api.addWatchListEntry(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **list** | `string` |  | [Defaults to `undefined`] |
| **AddWatchListEntryRequest** | [AddWatchListEntryRequest](AddWatchListEntryRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminDeleteAccount

> FormErrorResponseForAdminDeleteAccountErrors adminDeleteAccount(uuid, AdminDeleteAccountRequest)

Delete an Account

Delete an Account  By default its public decks go to the Tombstone, as on a self-deletion; a full Deletion takes them too. The Admin types the Account\&#39;s username to confirm, and cannot delete itself. The Admin log entry is written first, so it keeps the username once the Account is gone. Its Participants in other people\&#39;s Tournaments always appear anonymously.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminDeleteAccountOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    uuid: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // AdminDeleteAccountRequest
    AdminDeleteAccountRequest: ...,
  } satisfies AdminDeleteAccountOperationRequest;

  try {
    const data = await api.adminDeleteAccount(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **uuid** | `string` |  | [Defaults to `undefined`] |
| **AdminDeleteAccountRequest** | [AdminDeleteAccountRequest](AdminDeleteAccountRequest.md) |  | |

### Return type

[**FormErrorResponseForAdminDeleteAccountErrors**](FormErrorResponseForAdminDeleteAccountErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminGetAccount

> AdminAccountDetail adminGetAccount(uuid)

One Account with its card and passkey counts

One Account with its card and passkey counts

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminGetAccountRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    uuid: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies AdminGetAccountRequest;

  try {
    const data = await api.adminGetAccount(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **uuid** | `string` |  | [Defaults to `undefined`] |

### Return type

[**AdminAccountDetail**](AdminAccountDetail.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminGetBugReport

> AdminBugReportDetail adminGetBugReport(number)

One Bug report with its text, diagnostics and image references

One Bug report with its text, diagnostics and image references

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminGetBugReportRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // number
    number: 789,
  } satisfies AdminGetBugReportRequest;

  try {
    const data = await api.adminGetBugReport(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **number** | `number` |  | [Defaults to `undefined`] |

### Return type

[**AdminBugReportDetail**](AdminBugReportDetail.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminGetBugReportImage

> adminGetBugReportImage(number, image)

One image of a Bug report

One image of a Bug report

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminGetBugReportImageRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // number
    number: 789,
    // string
    image: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies AdminGetBugReportImageRequest;

  try {
    const data = await api.adminGetBugReportImage(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **number** | `number` |  | [Defaults to `undefined`] |
| **image** | `string` |  | [Defaults to `undefined`] |

### Return type

`void` (Empty response body)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `image/*`, `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminGetStatistics

> AdminStatisticsResponse adminGetStatistics()

The newest Statistics snapshot and the last 30 days of them

The newest Statistics snapshot and the last 30 days of them

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminGetStatisticsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.adminGetStatistics();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**AdminStatisticsResponse**](AdminStatisticsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminGetSyncs

> AdminSyncsResponse adminGetSyncs()

The state of the catalog and price guide syncs, with their recent Sync runs

The state of the catalog and price guide syncs, with their recent Sync runs

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminGetSyncsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.adminGetSyncs();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**AdminSyncsResponse**](AdminSyncsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminListAccounts

> AdminListAccountsResponse adminListAccounts(after, limit, locked, role, search)

List Accounts, newest first

List Accounts, newest first

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminListAccountsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string (optional)
    after: ...,
    // number (optional)
    limit: 56,
    // boolean (optional)
    locked: true,
    // Role (optional)
    role: ...,
    // string (optional)
    search: ...,
  } satisfies AdminListAccountsRequest;

  try {
    const data = await api.adminListAccounts(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **after** | `string` |  | [Optional] [Defaults to `undefined`] |
| **limit** | `number` |  | [Optional] [Defaults to `50`] |
| **locked** | `boolean` |  | [Optional] [Defaults to `undefined`] |
| **role** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: Member, Admin] |
| **search** | `string` |  | [Optional] [Defaults to `undefined`] |

### Return type

[**AdminListAccountsResponse**](AdminListAccountsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminListBugReports

> AdminListBugReportsResponse adminListBugReports(after, filter, limit)

List Bug reports, newest first, the open ones unless asked otherwise

List Bug reports, newest first, the open ones unless asked otherwise

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminListBugReportsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // number (optional)
    after: ...,
    // AdminBugReportFilter (optional)
    filter: ...,
    // number (optional)
    limit: 56,
  } satisfies AdminListBugReportsRequest;

  try {
    const data = await api.adminListBugReports(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **after** | `number` |  | [Optional] [Defaults to `undefined`] |
| **filter** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: Open, Done, All] |
| **limit** | `number` |  | [Optional] [Defaults to `50`] |

### Return type

[**AdminListBugReportsResponse**](AdminListBugReportsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminListLog

> AdminListLogResponse adminListLog(account, after, limit)

List the Admin log, newest first

List the Admin log, newest first

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminListLogRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string (optional)
    account: ...,
    // string (optional)
    after: ...,
    // number (optional)
    limit: 56,
  } satisfies AdminListLogRequest;

  try {
    const data = await api.adminListLog(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **account** | `string` |  | [Optional] [Defaults to `undefined`] |
| **after** | `string` |  | [Optional] [Defaults to `undefined`] |
| **limit** | `number` |  | [Optional] [Defaults to `50`] |

### Return type

[**AdminListLogResponse**](AdminListLogResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminLockAccount

> FormErrorResponseForAdminLockAccountErrors adminLockAccount(uuid, AdminLockAccountRequest)

Lock an Account

Lock an Account  Its Login and Registration link Enrollment are refused from now on, and its sessions fail on their next request. An Admin cannot Lock itself.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminLockAccountOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    uuid: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // AdminLockAccountRequest
    AdminLockAccountRequest: ...,
  } satisfies AdminLockAccountOperationRequest;

  try {
    const data = await api.adminLockAccount(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **uuid** | `string` |  | [Defaults to `undefined`] |
| **AdminLockAccountRequest** | [AdminLockAccountRequest](AdminLockAccountRequest.md) |  | |

### Return type

[**FormErrorResponseForAdminLockAccountErrors**](FormErrorResponseForAdminLockAccountErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminMarkBugReportDone

> any adminMarkBugReportDone(number)

Mark a Bug report done, recording the Admin and the time

Mark a Bug report done, recording the Admin and the time

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminMarkBugReportDoneRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // number
    number: 789,
  } satisfies AdminMarkBugReportDoneRequest;

  try {
    const data = await api.adminMarkBugReportDone(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **number** | `number` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminRenameAccount

> FormErrorResponseForAdminRenameAccountErrors adminRenameAccount(uuid, AdminRenameAccountRequest)

Rename an Account

Rename an Account  Takes the same usernames as a Rename by the Account itself, also for a locked Account, and mails the Account its new username without the reason. An Admin renames itself through its own settings, not here.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminRenameAccountOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    uuid: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // AdminRenameAccountRequest
    AdminRenameAccountRequest: ...,
  } satisfies AdminRenameAccountOperationRequest;

  try {
    const data = await api.adminRenameAccount(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **uuid** | `string` |  | [Defaults to `undefined`] |
| **AdminRenameAccountRequest** | [AdminRenameAccountRequest](AdminRenameAccountRequest.md) |  | |

### Return type

[**FormErrorResponseForAdminRenameAccountErrors**](FormErrorResponseForAdminRenameAccountErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminReopenBugReport

> any adminReopenBugReport(number)

Open a done Bug report again

Open a done Bug report again  What a purge removed stays removed.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminReopenBugReportRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // number
    number: 789,
  } satisfies AdminReopenBugReportRequest;

  try {
    const data = await api.adminReopenBugReport(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **number** | `number` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminSetBugReportNote

> any adminSetBugReportNote(number, AdminSetBugReportNoteRequest)

Set the Admins\&#39; internal note on a Bug report, an empty note removes it

Set the Admins\&#39; internal note on a Bug report, an empty note removes it

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminSetBugReportNoteOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // number
    number: 789,
    // AdminSetBugReportNoteRequest
    AdminSetBugReportNoteRequest: ...,
  } satisfies AdminSetBugReportNoteOperationRequest;

  try {
    const data = await api.adminSetBugReportNote(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **number** | `number` |  | [Defaults to `undefined`] |
| **AdminSetBugReportNoteRequest** | [AdminSetBugReportNoteRequest](AdminSetBugReportNoteRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminSetRole

> FormErrorResponseForAdminSetRoleErrors adminSetRole(uuid, AdminSetRoleRequest)

Change an Account\&#39;s Role

Change an Account\&#39;s Role  An Admin cannot demote itself, so there is always an Admin left to undo a change. A change writes an Admin log entry; setting the Role an Account has already writes none.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminSetRoleOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    uuid: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // AdminSetRoleRequest
    AdminSetRoleRequest: ...,
  } satisfies AdminSetRoleOperationRequest;

  try {
    const data = await api.adminSetRole(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **uuid** | `string` |  | [Defaults to `undefined`] |
| **AdminSetRoleRequest** | [AdminSetRoleRequest](AdminSetRoleRequest.md) |  | |

### Return type

[**FormErrorResponseForAdminSetRoleErrors**](FormErrorResponseForAdminSetRoleErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminStartImpersonation

> FormErrorResponseForAdminStartImpersonationErrors adminStartImpersonation(uuid, AdminStartImpersonationRequest)

Start an Impersonation of a Member Account

Start an Impersonation of a Member Account  From the session\&#39;s next request on, it acts as the Account until the Admin ends the Impersonation, logs out, or it expires. Refused for the Admin\&#39;s own Account and for another Admin; a locked Account can be impersonated.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminStartImpersonationOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    uuid: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // AdminStartImpersonationRequest
    AdminStartImpersonationRequest: ...,
  } satisfies AdminStartImpersonationOperationRequest;

  try {
    const data = await api.adminStartImpersonation(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **uuid** | `string` |  | [Defaults to `undefined`] |
| **AdminStartImpersonationRequest** | [AdminStartImpersonationRequest](AdminStartImpersonationRequest.md) |  | |

### Return type

[**FormErrorResponseForAdminStartImpersonationErrors**](FormErrorResponseForAdminStartImpersonationErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## adminUnlockAccount

> FormErrorResponseForAdminUnlockAccountErrors adminUnlockAccount(uuid, AdminUnlockAccountRequest)

Lift an Account\&#39;s Lock

Lift an Account\&#39;s Lock

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AdminUnlockAccountOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    uuid: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // AdminUnlockAccountRequest
    AdminUnlockAccountRequest: ...,
  } satisfies AdminUnlockAccountOperationRequest;

  try {
    const data = await api.adminUnlockAccount(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **uuid** | `string` |  | [Defaults to `undefined`] |
| **AdminUnlockAccountRequest** | [AdminUnlockAccountRequest](AdminUnlockAccountRequest.md) |  | |

### Return type

[**FormErrorResponseForAdminUnlockAccountErrors**](FormErrorResponseForAdminUnlockAccountErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## answerDate

> DateSessionResponse answerDate(deck, AnswerDateRequest)

Answer the Commander\&#39;s proposal with a level

Answer the Commander\&#39;s proposal with a level

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AnswerDateOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // AnswerDateRequest
    AnswerDateRequest: ...,
  } satisfies AnswerDateOperationRequest;

  try {
    const data = await api.answerDate(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **AnswerDateRequest** | [AnswerDateRequest](AnswerDateRequest.md) |  | |

### Return type

[**DateSessionResponse**](DateSessionResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## arrangeTournamentRound

> FormErrorResponseForArrangeRoundErrors arrangeTournamentRound(tournament, number, ArrangeRoundRequest)

Lay out a previewed Round by hand, as an Organizer

Lay out a previewed Round by hand, as an Organizer  The whole Round at once: every Match in table order with its Participants in Seat order, and the Byes. Starting the Round starts this layout.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ArrangeTournamentRoundRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // number
    number: 56,
    // ArrangeRoundRequest
    ArrangeRoundRequest: ...,
  } satisfies ArrangeTournamentRoundRequest;

  try {
    const data = await api.arrangeTournamentRound(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **number** | `number` |  | [Defaults to `undefined`] |
| **ArrangeRoundRequest** | [ArrangeRoundRequest](ArrangeRoundRequest.md) |  | |

### Return type

[**FormErrorResponseForArrangeRoundErrors**](FormErrorResponseForArrangeRoundErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## assignCollectionEntryTag

> any assignCollectionEntryTag(collection, entry, tag)

Put a card-wide tag on a stack

Put a card-wide tag on a stack  The tag lands on the card the stack holds, not on the row: another copy of the same card, in another printing, language or collection, carries it from then on, and so does every slot of it in a deck. That is what makes a tag worth keeping across a whole account, and why only the tags that are not local to a deck can be put on here.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AssignCollectionEntryTagRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    entry: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    tag: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies AssignCollectionEntryTagRequest;

  try {
    const data = await api.assignCollectionEntryTag(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |
| **entry** | `string` |  | [Defaults to `undefined`] |
| **tag** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## assignDeckCardTag

> any assignDeckCardTag(deck, card, tag)

Put a tag on a card

Put a tag on a card  An Editor only puts on tags local to this deck: a global one would tag the card on every deck of the owner.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AssignDeckCardTagRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    card: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    tag: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies AssignDeckCardTagRequest;

  try {
    const data = await api.assignDeckCardTag(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **card** | `string` |  | [Defaults to `undefined`] |
| **tag** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## bringTheme

> DateSessionResponse bringTheme(deck, BringThemeRequest)

Bring a theme from the palette

Bring a theme from the palette

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { BringThemeOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // BringThemeRequest
    BringThemeRequest: ...,
  } satisfies BringThemeOperationRequest;

  try {
    const data = await api.bringTheme(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **BringThemeRequest** | [BringThemeRequest](BringThemeRequest.md) |  | |

### Return type

[**DateSessionResponse**](DateSessionResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## cancelTournament

> any cancelTournament(tournament)

Cancel a Tournament, as an Organizer

Cancel a Tournament, as an Organizer  Any time before it is Finished. A previewed Round goes; the Rounds played so far stay visible.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CancelTournamentRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies CancelTournamentRequest;

  try {
    const data = await api.cancelTournament(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## captureMatchLifeConflict

> CaptureMatchLifeConflict200Response captureMatchLifeConflict(tournament, match, CaptureMatchLifeConflictRequest)

Preserves all recovered old-device changes as an independent authorized artifact.

Preserves all recovered old-device changes as an independent authorized artifact.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CaptureMatchLifeConflictOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    match: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // CaptureMatchLifeConflictRequest
    CaptureMatchLifeConflictRequest: ...,
  } satisfies CaptureMatchLifeConflictOperationRequest;

  try {
    const data = await api.captureMatchLifeConflict(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **match** | `string` |  | [Defaults to `undefined`] |
| **CaptureMatchLifeConflictRequest** | [CaptureMatchLifeConflictRequest](CaptureMatchLifeConflictRequest.md) |  | |

### Return type

[**CaptureMatchLifeConflict200Response**](CaptureMatchLifeConflict200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## checkInTournamentParticipants

> CheckInTournamentParticipants200Response checkInTournamentParticipants(tournament)

Check in every Participant that plays on, as an Organizer

Check in every Participant that plays on, as an Organizer  Only in a Tournament that takes check-in, until it is over. Where a deck is required, Accounts without a Registered deck are left out and named in the answer; Guests are checked in all the same.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CheckInTournamentParticipantsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies CheckInTournamentParticipantsRequest;

  try {
    const data = await api.checkInTournamentParticipants(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**CheckInTournamentParticipants200Response**](CheckInTournamentParticipants200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## checkPushDevice

> PushDeviceResponse checkPushDevice(PushDeviceRequest)

Whether a device gets the logged-in account\&#39;s pushes

Whether a device gets the logged-in account\&#39;s pushes  The browser knows it has a subscription, not whose it is: another account may have taken the device over since.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CheckPushDeviceRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // PushDeviceRequest
    PushDeviceRequest: ...,
  } satisfies CheckPushDeviceRequest;

  try {
    const data = await api.checkPushDevice(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **PushDeviceRequest** | [PushDeviceRequest](PushDeviceRequest.md) |  | |

### Return type

[**PushDeviceResponse**](PushDeviceResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## chooseUsername

> FormErrorResponseForChooseUsernameErrors chooseUsername(ChooseUsernameRequest)

Finish the username step: create the External Account and log it in

Finish the username step: create the External Account and log it in  Creates the Identity, the External identity and the Account, with the provider\&#39;s verified email, in one transaction. A refused username keeps the login pending, so the person can pick another, also when a concurrent request took it after the check. An email an Account took since the callback ends the pending login.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ChooseUsernameOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // ChooseUsernameRequest
    ChooseUsernameRequest: ...,
  } satisfies ChooseUsernameOperationRequest;

  try {
    const data = await api.chooseUsername(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **ChooseUsernameRequest** | [ChooseUsernameRequest](ChooseUsernameRequest.md) |  | |

### Return type

[**FormErrorResponseForChooseUsernameErrors**](FormErrorResponseForChooseUsernameErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## claimMatchLifeHistory

> SaveMatchLifeHistory200Response claimMatchLifeHistory(tournament, match, ClaimMatchLifeRequest)

Deliberately claim a recording slot with a private, device-local capability.

Deliberately claim a recording slot with a private, device-local capability.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ClaimMatchLifeHistoryRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    match: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // ClaimMatchLifeRequest
    ClaimMatchLifeRequest: ...,
  } satisfies ClaimMatchLifeHistoryRequest;

  try {
    const data = await api.claimMatchLifeHistory(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **match** | `string` |  | [Defaults to `undefined`] |
| **ClaimMatchLifeRequest** | [ClaimMatchLifeRequest](ClaimMatchLifeRequest.md) |  | |

### Return type

[**SaveMatchLifeHistory200Response**](SaveMatchLifeHistory200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## comeBackDate

> DateResponse comeBackDate(commander)

\&quot;No, come back\&quot;: a rejection or unmatch becomes a match

\&quot;No, come back\&quot;: a rejection or unmatch becomes a match

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ComeBackDateRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    commander: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ComeBackDateRequest;

  try {
    const data = await api.comeBackDate(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **commander** | `string` |  | [Defaults to `undefined`] |

### Return type

[**DateResponse**](DateResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## comeBackToDate

> DateSessionResponse comeBackToDate(deck)

\&quot;No, come back\&quot;: the Commander returns to a date it left

\&quot;No, come back\&quot;: the Commander returns to a date it left

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ComeBackToDateRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ComeBackToDateRequest;

  try {
    const data = await api.comeBackToDate(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**DateSessionResponse**](DateSessionResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## createCollection

> CollectionResponse createCollection(CreateCollectionRequest)



### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CreateCollectionOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // CreateCollectionRequest
    CreateCollectionRequest: ...,
  } satisfies CreateCollectionOperationRequest;

  try {
    const data = await api.createCollection(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **CreateCollectionRequest** | [CreateCollectionRequest](CreateCollectionRequest.md) |  | |

### Return type

[**CollectionResponse**](CollectionResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## createCollectionFolder

> CollectionFolderResponse createCollectionFolder(CreateCollectionFolderRequest)

Make a folder, at the top or inside another one

Make a folder, at the top or inside another one

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CreateCollectionFolderOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // CreateCollectionFolderRequest
    CreateCollectionFolderRequest: ...,
  } satisfies CreateCollectionFolderOperationRequest;

  try {
    const data = await api.createCollectionFolder(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **CreateCollectionFolderRequest** | [CreateCollectionFolderRequest](CreateCollectionFolderRequest.md) |  | |

### Return type

[**CollectionFolderResponse**](CollectionFolderResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## createDeck

> DeckResponse createDeck(CreateDeckRequest)

Create a deck

Create a deck

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CreateDeckOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // CreateDeckRequest
    CreateDeckRequest: ...,
  } satisfies CreateDeckOperationRequest;

  try {
    const data = await api.createDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **CreateDeckRequest** | [CreateDeckRequest](CreateDeckRequest.md) |  | |

### Return type

[**DeckResponse**](DeckResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## createDeckFolder

> DeckFolderResponse createDeckFolder(CreateDeckFolderRequest)

Make a folder, at the top or inside another one

Make a folder, at the top or inside another one

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CreateDeckFolderOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // CreateDeckFolderRequest
    CreateDeckFolderRequest: ...,
  } satisfies CreateDeckFolderOperationRequest;

  try {
    const data = await api.createDeckFolder(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **CreateDeckFolderRequest** | [CreateDeckFolderRequest](CreateDeckFolderRequest.md) |  | |

### Return type

[**DeckFolderResponse**](DeckFolderResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## createDeckTag

> DeckTagResponse createDeckTag(deck, CreateDeckTagRequest)

Create a tag on a deck

Create a tag on a deck  The tag is the owner\&#39;s, whoever creates it. An Editor only creates tags local to this deck: a global one reaches every deck of the owner.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CreateDeckTagOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // CreateDeckTagRequest
    CreateDeckTagRequest: ...,
  } satisfies CreateDeckTagOperationRequest;

  try {
    const data = await api.createDeckTag(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **CreateDeckTagRequest** | [CreateDeckTagRequest](CreateDeckTagRequest.md) |  | |

### Return type

[**DeckTagResponse**](DeckTagResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## createGlobalTag

> DeckTagResponse createGlobalTag(CreateGlobalTagRequest)

Create a tag that follows a card through every deck and every collection

Create a tag that follows a card through every deck and every collection  The same thing a deck\&#39;s tag manager makes when it is asked for a global tag, reachable without naming a deck: a shelf is worth sorting before the first deck exists.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CreateGlobalTagOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // CreateGlobalTagRequest
    CreateGlobalTagRequest: ...,
  } satisfies CreateGlobalTagOperationRequest;

  try {
    const data = await api.createGlobalTag(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **CreateGlobalTagRequest** | [CreateGlobalTagRequest](CreateGlobalTagRequest.md) |  | |

### Return type

[**DeckTagResponse**](DeckTagResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## createScannerSession

> ScannerSessionResponse createScannerSession(CreateScannerSessionRequest)

Start a new persisted scanner session

Start a new persisted scanner session

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CreateScannerSessionOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // CreateScannerSessionRequest
    CreateScannerSessionRequest: ...,
  } satisfies CreateScannerSessionOperationRequest;

  try {
    const data = await api.createScannerSession(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **CreateScannerSessionRequest** | [CreateScannerSessionRequest](CreateScannerSessionRequest.md) |  | |

### Return type

[**ScannerSessionResponse**](ScannerSessionResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## createTournament

> CreateTournament200Response createTournament(TournamentSettingsRequest)

Create a Tournament, owned by the logged-in Account

Create a Tournament, owned by the logged-in Account

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CreateTournamentRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // TournamentSettingsRequest
    TournamentSettingsRequest: ...,
  } satisfies CreateTournamentRequest;

  try {
    const data = await api.createTournament(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **TournamentSettingsRequest** | [TournamentSettingsRequest](TournamentSettingsRequest.md) |  | |

### Return type

[**CreateTournament200Response**](CreateTournament200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## createWatchList

> WatchListResponse createWatchList(CreateWatchListRequest)

Start a new watch list

Start a new watch list

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CreateWatchListOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // CreateWatchListRequest
    CreateWatchListRequest: ...,
  } satisfies CreateWatchListOperationRequest;

  try {
    const data = await api.createWatchList(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **CreateWatchListRequest** | [CreateWatchListRequest](CreateWatchListRequest.md) |  | |

### Return type

[**WatchListResponse**](WatchListResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## dateNight

> DateSessionResponse dateNight(deck)

\&quot;That\&#39;s all, date night\&quot;: finish with the themes so far

\&quot;That\&#39;s all, date night\&quot;: finish with the themes so far

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DateNightRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DateNightRequest;

  try {
    const data = await api.dateNight(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**DateSessionResponse**](DateSessionResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## declineTournamentHandover

> any declineTournamentHandover(tournament)

Turn down a Tournament offered to the logged-in Account

Turn down a Tournament offered to the logged-in Account  Everything stays as it was, and the offer is gone.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeclineTournamentHandoverRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeclineTournamentHandoverRequest;

  try {
    const data = await api.declineTournamentHandover(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteAccount

> FormErrorResponseForDeleteAccountErrors deleteAccount(DeleteAccountRequest)

Delete the logged-in account

Delete the logged-in account  The account, its passkeys, its collections, its watch lists and every deck it kept to itself are gone for good. What stays are the decks it put on show: those are handed to a tombstone, so a decklist somebody linked to keeps working while nothing points back at the account that built it.  Its Participants in other people\&#39;s Tournaments stay as Guests, named \&quot;Gelöschter Spieler N\&quot; unless the request asks to keep the last username.  The request has to spell the account\&#39;s own username. It is authenticated either way, so this is not what makes the deletion safe: it is what makes it deliberate.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteAccountOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // DeleteAccountRequest
    DeleteAccountRequest: ...,
  } satisfies DeleteAccountOperationRequest;

  try {
    const data = await api.deleteAccount(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **DeleteAccountRequest** | [DeleteAccountRequest](DeleteAccountRequest.md) |  | |

### Return type

[**FormErrorResponseForDeleteAccountErrors**](FormErrorResponseForDeleteAccountErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteCollection

> any deleteCollection(collection)



### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteCollectionRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeleteCollectionRequest;

  try {
    const data = await api.deleteCollection(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteCollectionEntry

> any deleteCollectionEntry(collection, entry)

Remove a stack from a collection

Remove a stack from a collection

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteCollectionEntryRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    entry: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeleteCollectionEntryRequest;

  try {
    const data = await api.deleteCollectionEntry(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |
| **entry** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteCollectionFolder

> any deleteCollectionFolder(folder)

Throw a folder away

Throw a folder away  The folders and collections in it move one level up, into the folder it lay in. From a folder at the top, the collections end up in no folder.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteCollectionFolderRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    folder: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeleteCollectionFolderRequest;

  try {
    const data = await api.deleteCollectionFolder(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **folder** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteDeck

> any deleteDeck(deck)

Delete a deck, its list and its Physical deck

Delete a deck, its list and its Physical deck  Refused while the Physical deck holds real cards: deleting a deck never deletes the owner\&#39;s cards, so it is taken apart first. Proxies go with it.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteDeckRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeleteDeckRequest;

  try {
    const data = await api.deleteDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteDeckCard

> any deleteDeckCard(deck, card)

Take a card out of a deck

Take a card out of a deck

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteDeckCardRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    card: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeleteDeckCardRequest;

  try {
    const data = await api.deleteDeckCard(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **card** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteDeckFolder

> any deleteDeckFolder(folder)

Throw a folder away

Throw a folder away  The folders and decks in it move one level up, into the folder it lay in. From a folder at the top, the decks end up on no shelf. The archive is refused, see [&#x60;update_deck_folder&#x60;].

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteDeckFolderRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    folder: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeleteDeckFolderRequest;

  try {
    const data = await api.deleteDeckFolder(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **folder** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteDeckTag

> any deleteDeckTag(deck, tag)

Delete a tag, taking it off every card it sat on

Delete a tag, taking it off every card it sat on  An Editor only deletes a tag local to this deck.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteDeckTagRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    tag: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeleteDeckTagRequest;

  try {
    const data = await api.deleteDeckTag(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **tag** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteGlobalTag

> any deleteGlobalTag(tag)

Throw a card-wide tag away, taking it off every card it sat on

Throw a card-wide tag away, taking it off every card it sat on

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteGlobalTagRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tag: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeleteGlobalTagRequest;

  try {
    const data = await api.deleteGlobalTag(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tag** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deletePasskey

> FormErrorResponseForDeletePasskeyErrors deletePasskey(uuid)

Delete one of the logged-in account\&#39;s passkeys

Delete one of the logged-in account\&#39;s passkeys  The last one cannot be deleted: with no passkey left there is no way back into the account, and the invite flow only issues a token while an account has none — which this would not restore, since the account still exists.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeletePasskeyRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    uuid: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeletePasskeyRequest;

  try {
    const data = await api.deletePasskey(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **uuid** | `string` |  | [Defaults to `undefined`] |

### Return type

[**FormErrorResponseForDeletePasskeyErrors**](FormErrorResponseForDeletePasskeyErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteScannerSession

> any deleteScannerSession(session)

Delete a session and its staging area

Delete a session and its staging area

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteScannerSessionRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    session: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeleteScannerSessionRequest;

  try {
    const data = await api.deleteScannerSession(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **session** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteScannerSessionEntry

> any deleteScannerSessionEntry(session, entry)

Remove a staged stack

Remove a staged stack

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteScannerSessionEntryRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    session: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    entry: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeleteScannerSessionEntryRequest;

  try {
    const data = await api.deleteScannerSessionEntry(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **session** | `string` |  | [Defaults to `undefined`] |
| **entry** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteTournament

> any deleteTournament(tournament)

Delete a Tournament and everything in it, as its Owner

Delete a Tournament and everything in it, as its Owner

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteTournamentRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeleteTournamentRequest;

  try {
    const data = await api.deleteTournament(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteWatchList

> any deleteWatchList(list)

Throw a watch list away, taking every entry on it with it

Throw a watch list away, taking every entry on it with it

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteWatchListRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    list: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeleteWatchListRequest;

  try {
    const data = await api.deleteWatchList(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **list** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteWatchListEntry

> any deleteWatchListEntry(list, entry)

Take a card off a watch list

Take a card off a watch list

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteWatchListEntryRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    list: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    entry: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DeleteWatchListEntryRequest;

  try {
    const data = await api.deleteWatchListEntry(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **list** | `string` |  | [Defaults to `undefined`] |
| **entry** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## discardDeckCards

> any discardDeckCards(deck, DiscardDeckCardsRequest)

Throw a stack out of the Physical deck, and so out of the account

Throw a stack out of the Physical deck, and so out of the account  For cards that are gone: sold, traded away, lost. A Proxy stack is simply thrown away. The last stack going removes the Physical deck with it.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DiscardDeckCardsOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // DiscardDeckCardsRequest
    DiscardDeckCardsRequest: ...,
  } satisfies DiscardDeckCardsOperationRequest;

  try {
    const data = await api.discardDeckCards(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **DiscardDeckCardsRequest** | [DiscardDeckCardsRequest](DiscardDeckCardsRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## discardTournamentRound

> FormErrorResponseForRoundErrors discardTournamentRound(tournament, number)

Throw a previewed Round away, as an Organizer, to pair it again

Throw a previewed Round away, as an Organizer, to pair it again

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DiscardTournamentRoundRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // number
    number: 56,
  } satisfies DiscardTournamentRoundRequest;

  try {
    const data = await api.discardTournamentRound(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **number** | `number` |  | [Defaults to `undefined`] |

### Return type

[**FormErrorResponseForRoundErrors**](FormErrorResponseForRoundErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## disputeTournamentMatchResult

> FormErrorResponseForDisputeResultErrors disputeTournamentMatchResult(tournament, match)

Dispute the Result another Participant reported for one\&#39;s own Match

Dispute the Result another Participant reported for one\&#39;s own Match  Possible while the Round runs. The Round cannot end until an Organizer settles the Result. A locked Account cannot dispute.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DisputeTournamentMatchResultRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    match: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DisputeTournamentMatchResultRequest;

  try {
    const data = await api.disputeTournamentMatchResult(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **match** | `string` |  | [Defaults to `undefined`] |

### Return type

[**FormErrorResponseForDisputeResultErrors**](FormErrorResponseForDisputeResultErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## dropOutOfTournament

> FormErrorResponseForDropErrors dropOutOfTournament(tournament)

Drop the logged-in Account out of a Tournament it plays in

Drop the logged-in Account out of a Tournament it plays in  Once the first Round started, until the Tournament is over; before the first Round an Account withdraws its sign-up instead. No later Round pairs it; it stays in the standings with its Results so far.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DropOutOfTournamentRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DropOutOfTournamentRequest;

  try {
    const data = await api.dropOutOfTournament(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**FormErrorResponseForDropErrors**](FormErrorResponseForDropErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## dropTournamentParticipant

> FormErrorResponseForDropErrors dropTournamentParticipant(tournament, participant)

Drop a Participant, as an Organizer

Drop a Participant, as an Organizer  Once the first Round started, until the Tournament is over. No later Round pairs it; it stays in the standings with its Results so far.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DropTournamentParticipantRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    participant: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies DropTournamentParticipantRequest;

  try {
    const data = await api.dropTournamentParticipant(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **participant** | `string` |  | [Defaults to `undefined`] |

### Return type

[**FormErrorResponseForDropErrors**](FormErrorResponseForDropErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## endImpersonation

> FormErrorResponseForEndImpersonationErrors endImpersonation()

End the session\&#39;s Impersonation, returning it to the impersonating Admin

End the session\&#39;s Impersonation, returning it to the impersonating Admin  Writes the end entry of the Admin log.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { EndImpersonationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.endImpersonation();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**FormErrorResponseForEndImpersonationErrors**](FormErrorResponseForEndImpersonationErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## endTournamentRound

> EndTournamentRound200Response endTournamentRound(tournament, number)

End a running Round once every Match has its Result, as an Organizer

End a running Round once every Match has its Result, as an Organizer  After the last Swiss Round the Tournament is Finished.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { EndTournamentRoundRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // number
    number: 56,
  } satisfies EndTournamentRoundRequest;

  try {
    const data = await api.endTournamentRound(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **number** | `number` |  | [Defaults to `undefined`] |

### Return type

[**EndTournamentRound200Response**](EndTournamentRound200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## fileScannerSession

> FileScannerSessionResponse fileScannerSession(session, FileScannerSessionRequest)

Atomically file every staged stack and empty the session

Atomically file every staged stack and empty the session  The target is a collection or one of the account\&#39;s own decks, whose Physical deck is created if missing; cards filed into a deck have no origin. Only a collection becomes the session\&#39;s preferred destination.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { FileScannerSessionOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    session: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // FileScannerSessionRequest
    FileScannerSessionRequest: ...,
  } satisfies FileScannerSessionOperationRequest;

  try {
    const data = await api.fileScannerSession(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **session** | `string` |  | [Defaults to `undefined`] |
| **FileScannerSessionRequest** | [FileScannerSessionRequest](FileScannerSessionRequest.md) |  | |

### Return type

[**FileScannerSessionResponse**](FileScannerSessionResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## fillDeckCollection

> FillDeckCollectionResponse fillDeckCollection(deck, FillDeckCollectionRequest)

Declare that the deck holds what its list asks for

Declare that the deck holds what its list asks for  Two things at once, because they are the same thing at different sizes: the way in for a deck that arrived from somewhere else, where the list is already right and saying so one card at a time would be an afternoon\&#39;s work, and the answer to \&quot;I bought that one\&quot; for a single slot.  The slots are topped up to what they ask for, in the printing and finish they name, as near mint and without an origin: nothing was taken out of a collection, so there is nowhere to put it back. Sorting them into one later is the same return call with a target. The first card creates the Physical deck. Proxies of a slot\&#39;s printing and finish count as held, and the list is never changed.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { FillDeckCollectionOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // FillDeckCollectionRequest
    FillDeckCollectionRequest: ...,
  } satisfies FillDeckCollectionOperationRequest;

  try {
    const data = await api.fillDeckCollection(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **FillDeckCollectionRequest** | [FillDeckCollectionRequest](FillDeckCollectionRequest.md) |  | |

### Return type

[**FillDeckCollectionResponse**](FillDeckCollectionResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## finishAddPasskey

> FormErrorResponseForAddPasskeyErrors finishAddPasskey(FinishAddPasskeyRequest)

Finish registering another passkey for the logged-in account

Finish registering another passkey for the logged-in account

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { FinishAddPasskeyOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // FinishAddPasskeyRequest
    FinishAddPasskeyRequest: ...,
  } satisfies FinishAddPasskeyOperationRequest;

  try {
    const data = await api.finishAddPasskey(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **FinishAddPasskeyRequest** | [FinishAddPasskeyRequest](FinishAddPasskeyRequest.md) |  | |

### Return type

[**FormErrorResponseForAddPasskeyErrors**](FormErrorResponseForAddPasskeyErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## finishLogin

> FormErrorResponseForFinishLoginErrors finishLogin(FinishLoginRequest)

Finish a passkey login

Finish a passkey login  Verifies the browser\&#39;s credential and logs the account in. An account locked since its login started is logged right out again.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { FinishLoginOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // FinishLoginRequest
    FinishLoginRequest: ...,
  } satisfies FinishLoginOperationRequest;

  try {
    const data = await api.finishLogin(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **FinishLoginRequest** | [FinishLoginRequest](FinishLoginRequest.md) |  | |

### Return type

[**FormErrorResponseForFinishLoginErrors**](FormErrorResponseForFinishLoginErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## finishOidcLogin

> finishOidcLogin(code, error, state)

Finish an OIDC login: the provider sends the browser back here

Finish an OIDC login: the provider sends the browser back here  A known External identity is logged in and lands on the app, unless its Account is locked. An unknown one is held pending and goes to the username step. A refused login goes back to the login page with &#x60;oidc_error&#x60; naming why.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { FinishOidcLoginRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string (optional)
    code: ...,
    // string (optional)
    error: ...,
    // string (optional)
    state: ...,
  } satisfies FinishOidcLoginRequest;

  try {
    const data = await api.finishOidcLogin(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **code** | `string` |  | [Optional] [Defaults to `undefined`] |
| **error** | `string` |  | [Optional] [Defaults to `undefined`] |
| **state** | `string` |  | [Optional] [Defaults to `undefined`] |

### Return type

`void` (Empty response body)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **303** |  |  -  |
| **307** |  |  -  |
| **308** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## finishRegistration

> FormErrorResponseForRegistrationErrors finishRegistration(FinishRegistrationRequest)

Finish a passkey registration

Finish a passkey registration

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { FinishRegistrationOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // FinishRegistrationRequest
    FinishRegistrationRequest: ...,
  } satisfies FinishRegistrationOperationRequest;

  try {
    const data = await api.finishRegistration(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **FinishRegistrationRequest** | [FinishRegistrationRequest](FinishRegistrationRequest.md) |  | |

### Return type

[**FormErrorResponseForRegistrationErrors**](FormErrorResponseForRegistrationErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## followSharedTournament

> TournamentEvent followSharedTournament(token)

Follow what changes in the Tournament a share link points at, as Server-Sent Events

Follow what changes in the Tournament a share link points at, as Server-Sent Events  What anybody sees: never the previewed Round.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { FollowSharedTournamentRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    token: token_example,
  } satisfies FollowSharedTournamentRequest;

  try {
    const data = await api.followSharedTournament(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **token** | `string` |  | [Defaults to `undefined`] |

### Return type

[**TournamentEvent**](TournamentEvent.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `text/event-stream`, `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## followTournament

> TournamentEvent followTournament(tournament)

Follow what changes in a Tournament the reader may see, as Server-Sent Events

Follow what changes in a Tournament the reader may see, as Server-Sent Events  Each event names what changed; the reader fetches that again. Organizers also hear about the previewed Round.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { FollowTournamentRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies FollowTournamentRequest;

  try {
    const data = await api.followTournament(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**TournamentEvent**](TournamentEvent.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `text/event-stream`, `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getAllCollectionFolders

> ListCollectionFoldersResponse getAllCollectionFolders()

List every folder the account keeps for its collections

List every folder the account keeps for its collections

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetAllCollectionFoldersRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getAllCollectionFolders();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**ListCollectionFoldersResponse**](ListCollectionFoldersResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getAllCollections

> Array&lt;CollectionOverviewResponse&gt; getAllCollections()



### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetAllCollectionsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getAllCollections();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**Array&lt;CollectionOverviewResponse&gt;**](CollectionOverviewResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getAllDeckFolders

> ListDeckFoldersResponse getAllDeckFolders()

List every folder the account keeps

List every folder the account keeps  The archive is part of the answer whether or not anything was ever put away: a client offering to file a deck needs the shelf to exist before the first deck goes onto it.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetAllDeckFoldersRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getAllDeckFolders();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**ListDeckFoldersResponse**](ListDeckFoldersResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getAllDecks

> Array&lt;DeckOverviewResponse&gt; getAllDecks()

The decks an account owns

The decks an account owns

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetAllDecksRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getAllDecks();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**Array&lt;DeckOverviewResponse&gt;**](DeckOverviewResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getAllGlobalTags

> ListGlobalTagsResponse getAllGlobalTags()

Every tag the account keeps for all of its decks and collections

Every tag the account keeps for all of its decks and collections

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetAllGlobalTagsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getAllGlobalTags();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**ListGlobalTagsResponse**](ListGlobalTagsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getAllScannerSessions

> ListScannerSessionsResponse getAllScannerSessions()

List every scanner session and its current staging count

List every scanner session and its current staging count

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetAllScannerSessionsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getAllScannerSessions();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**ListScannerSessionsResponse**](ListScannerSessionsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getAllWatchLists

> ListWatchListsResponse getAllWatchLists()

Every watch list the account keeps

Every watch list the account keeps

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetAllWatchListsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getAllWatchLists();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**ListWatchListsResponse**](ListWatchListsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getBracketFlags

> BracketFlagsResponse getBracketFlags(BracketFlagsRequest)

Which Commander bracket rules the given printings count towards

Which Commander bracket rules the given printings count towards  What a card would do to a deck\&#39;s Bracket claim, asked before it is added.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetBracketFlagsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // BracketFlagsRequest
    BracketFlagsRequest: ...,
  } satisfies GetBracketFlagsRequest;

  try {
    const data = await api.getBracketFlags(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **BracketFlagsRequest** | [BracketFlagsRequest](BracketFlagsRequest.md) |  | |

### Return type

[**BracketFlagsResponse**](BracketFlagsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getCollection

> CollectionResponse getCollection(collection)

Fetch a single collection

Fetch a single collection  Resolves for the owner and for anything public — a page showing one collection should not have to pull the whole list to learn its name.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetCollectionRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetCollectionRequest;

  try {
    const data = await api.getCollection(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |

### Return type

[**CollectionResponse**](CollectionResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getCollectionStatistics

> CollectionStatisticsResponse getCollectionStatistics(collection)



### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetCollectionStatisticsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetCollectionStatisticsRequest;

  try {
    const data = await api.getCollectionStatistics(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |

### Return type

[**CollectionStatisticsResponse**](CollectionStatisticsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getCollectionTotals

> CollectionTotalsResponse getCollectionTotals()

How many cards the account owns and what they are worth

How many cards the account owns and what they are worth  Real cards in a Physical deck count as the account\&#39;s cards, though the Physical deck is listed with no collections; Proxies never count.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetCollectionTotalsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getCollectionTotals();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**CollectionTotalsResponse**](CollectionTotalsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDate

> DateSessionResponse getDate(deck)

The date planning a deck

The date planning a deck

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDateRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetDateRequest;

  try {
    const data = await api.getDate(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**DateSessionResponse**](DateSessionResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDates

> DatesResponse getDates()

Matches and the Commanders that said no

Matches and the Commanders that said no

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDatesRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getDates();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**DatesResponse**](DatesResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDatingProfile

> DatingProfileResponse getDatingProfile()

What Commanders see of the account

What Commanders see of the account

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDatingProfileRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getDatingProfile();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**DatingProfileResponse**](DatingProfileResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDatingSets

> Array&lt;DatingSetResponse&gt; getDatingSets()

The sets the stack can be filtered by

The sets the stack can be filtered by

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDatingSetsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getDatingSets();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**Array&lt;DatingSetResponse&gt;**](DatingSetResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDatingStack

> DatingStackResponse getDatingStack(DatingStackRequest)

The next Commanders to swipe

The next Commanders to swipe

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDatingStackRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // DatingStackRequest
    DatingStackRequest: ...,
  } satisfies GetDatingStackRequest;

  try {
    const data = await api.getDatingStack(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **DatingStackRequest** | [DatingStackRequest](DatingStackRequest.md) |  | |

### Return type

[**DatingStackResponse**](DatingStackResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDeck

> DeckResponse getDeck(deck)

Fetch a single deck, with the caller\&#39;s role on it

Fetch a single deck, with the caller\&#39;s role on it  Only the owner gets its share link and folder.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDeckRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetDeckRequest;

  try {
    const data = await api.getDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**DeckResponse**](DeckResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDeckAdvisorSettings

> AdvisorSettingsResponse getDeckAdvisorSettings(deck)

Read this deck\&#39;s advisor settings

Read this deck\&#39;s advisor settings  A deck nobody has advised yet still answers: the document at its defaults, not a 404. The 404 is reserved for a deck this account may not edit.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDeckAdvisorSettingsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetDeckAdvisorSettingsRequest;

  try {
    const data = await api.getDeckAdvisorSettings(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**AdvisorSettingsResponse**](AdvisorSettingsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDeckDeviation

> DeckDeviationResponse getDeckDeviation(deck)

The Deviation between the deck list and the Physical deck

The Deviation between the deck list and the Physical deck  Read on its own rather than out of the sourcing answer: the header and the card list ask this on every tab of the deck, and they have no use for the whole account\&#39;s shelf. An Editor reads it too; the sourcing answer, which shows the owner\&#39;s collections, stays the owner\&#39;s.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDeckDeviationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetDeckDeviationRequest;

  try {
    const data = await api.getDeckDeviation(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**DeckDeviationResponse**](DeckDeviationResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDeckFormats

> ListFormatsResponse getDeckFormats()

What the offered formats ask of a deck

What the offered formats ask of a deck  Construction rules only: size, copies, commander, sideboard. Whether a card is legal is answered per card by the catalog — except for the bans that apply to a zone rather than to a deck, which a printing row cannot carry and which ride along here instead.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDeckFormatsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getDeckFormats();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**ListFormatsResponse**](ListFormatsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDeckHistory

> DeckHistoryResponse getDeckHistory(deck, after, limit)

A deck\&#39;s Deck history, newest first

A deck\&#39;s Deck history, newest first  Only the owner reads it, whoever else may see the deck itself.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDeckHistoryRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string (optional)
    after: ...,
    // number (optional)
    limit: 56,
  } satisfies GetDeckHistoryRequest;

  try {
    const data = await api.getDeckHistory(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **after** | `string` |  | [Optional] [Defaults to `undefined`] |
| **limit** | `number` |  | [Optional] [Defaults to `50`] |

### Return type

[**DeckHistoryResponse**](DeckHistoryResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDeckPoint

> DeckPointResponse getDeckPoint(deck, change)

The deck as it was right after one of its Deck changes, read-only

The deck as it was right after one of its Deck changes, read-only  Only the owner reads it. Computed backwards from the deck as it is now.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDeckPointRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    change: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetDeckPointRequest;

  try {
    const data = await api.getDeckPoint(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **change** | `string` |  | [Defaults to `undefined`] |

### Return type

[**DeckPointResponse**](DeckPointResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDeckSourcing

> DeckSourcingResponse getDeckSourcing(deck)

What the deck asks for, what is in it, and where the rest could come from

What the deck asks for, what is in it, and where the rest could come from

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDeckSourcingRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetDeckSourcingRequest;

  try {
    const data = await api.getDeckSourcing(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**DeckSourcingResponse**](DeckSourcingResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDeckValues

> DeckValuesResponse getDeckValues(deck)

What the deck\&#39;s list costs, what its Physical deck is worth and what

What the deck\&#39;s list costs, what its Physical deck is worth and what replacing its Proxies would cost  An Editor reads it too, as it reads the Deviation; a Viewer sees nothing of the Physical deck.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDeckValuesRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetDeckValuesRequest;

  try {
    const data = await api.getDeckValues(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**DeckValuesResponse**](DeckValuesResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDecksSharedWithMe

> ListSharedWithMeResponse getDecksSharedWithMe()

The decks other Accounts named the caller on, alphabetically by name

The decks other Accounts named the caller on, alphabetically by name  \&quot;Shared with me\&quot;: never filed into the caller\&#39;s folders, which hold only the caller\&#39;s own decks.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDecksSharedWithMeRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getDecksSharedWithMe();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**ListSharedWithMeResponse**](ListSharedWithMeResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getDefaultPrintingOrder

> DefaultPrintingOrderResponse getDefaultPrintingOrder()

The logged-in account\&#39;s Default printing order

The logged-in account\&#39;s Default printing order

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetDefaultPrintingOrderRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getDefaultPrintingOrder();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**DefaultPrintingOrderResponse**](DefaultPrintingOrderResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getMatchLifeConflict

> MatchLifeConflict getMatchLifeConflict(tournament, match, conflict)

Reads one recovered branch without applying it to the Match.

Reads one recovered branch without applying it to the Match.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetMatchLifeConflictRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    match: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    conflict: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetMatchLifeConflictRequest;

  try {
    const data = await api.getMatchLifeConflict(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **match** | `string` |  | [Defaults to `undefined`] |
| **conflict** | `string` |  | [Defaults to `undefined`] |

### Return type

[**MatchLifeConflict**](MatchLifeConflict.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getMatchLifeHistory

> MatchLifeHistoryResponse getMatchLifeHistory(tournament, match)

Observe uploaded history without claiming the recording device.

Observe uploaded history without claiming the recording device.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetMatchLifeHistoryRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    match: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetMatchLifeHistoryRequest;

  try {
    const data = await api.getMatchLifeHistory(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **match** | `string` |  | [Defaults to `undefined`] |

### Return type

[**MatchLifeHistoryResponse**](MatchLifeHistoryResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getMpcfillCardbacks

> MpcFillCardbacksResponse getMpcfillCardbacks()

The card backs MPCFill offers

The card backs MPCFill offers  An order names one back for every card that does not bring its own, so this is the list that choice is made from. The same for everybody, so it is fetched once and held for a few hours.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetMpcfillCardbacksRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getMpcfillCardbacks();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**MpcFillCardbacksResponse**](MpcFillCardbacksResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getMpcfillFavorites

> MpcFillFavoritesResponse getMpcfillFavorites()

Everything the account starred

Everything the account starred

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetMpcfillFavoritesRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getMpcfillFavorites();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**MpcFillFavoritesResponse**](MpcFillFavoritesResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getMyTournamentDeck

> MyRegisteredDeckResponse getMyTournamentDeck(tournament)

The logged-in Account\&#39;s own Registered deck in a Tournament it plays in

The logged-in Account\&#39;s own Registered deck in a Tournament it plays in  Says whether it may still change it itself, which ends when the first Round starts; a late Participant registers its own until it is pinned. Says too how many of its copies are Proxies and whether they break the Tournament\&#39;s Proxy rule, which the Participant sees before anyone else\&#39;s list.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetMyTournamentDeckRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetMyTournamentDeckRequest;

  try {
    const data = await api.getMyTournamentDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**MyRegisteredDeckResponse**](MyRegisteredDeckResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getMyTournamentMatch

> MyMatchResponse getMyTournamentMatch(tournament)

The reader\&#39;s Match in the running Round of a Tournament, with the round timer

The reader\&#39;s Match in the running Round of a Tournament, with the round timer  For a Participant with an Account: its table, its opponents and its Seat, or its Bye. An Account playing in none gets the Round and timer only.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetMyTournamentMatchRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetMyTournamentMatchRequest;

  try {
    const data = await api.getMyTournamentMatch(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**MyMatchResponse**](MyMatchResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getMyTournaments

> MyTournamentsResponse getMyTournaments()

The Tournaments the logged-in Account organizes and the ones it plays in

The Tournaments the logged-in Account organizes and the ones it plays in  Private and unlisted ones included: the Account has its part in each.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetMyTournamentsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getMyTournaments();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**MyTournamentsResponse**](MyTournamentsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getOracleTags

> OracleTagsResponse getOracleTags(printing)

What the card on a printing does, as the Scryfall Tagger project tags it

What the card on a printing does, as the Scryfall Tagger project tags it  The rarest tag comes first. Open to anybody, since shared decks and collections show card details without a login. An empty list is the answer for a printing the catalog does not know and for a card without tags.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetOracleTagsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    printing: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetOracleTagsRequest;

  try {
    const data = await api.getOracleTags(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **printing** | `string` |  | [Defaults to `undefined`] |

### Return type

[**OracleTagsResponse**](OracleTagsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getPendingOidcLogin

> GetPendingOidcLoginResponse getPendingOidcLogin()

The session\&#39;s OIDC login waiting for its username step

The session\&#39;s OIDC login waiting for its username step

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetPendingOidcLoginRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getPendingOidcLogin();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**GetPendingOidcLoginResponse**](GetPendingOidcLoginResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getPhysicalDeck

> PhysicalDeckResponse getPhysicalDeck(deck)

What lies in the Physical deck: real cards and Proxies

What lies in the Physical deck: real cards and Proxies  What an Editor reads to see what the owner has built. Where the real cards came from is left out, since the owner\&#39;s collections stay the owner\&#39;s; an empty list for a deck without a Physical deck.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetPhysicalDeckRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetPhysicalDeckRequest;

  try {
    const data = await api.getPhysicalDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**PhysicalDeckResponse**](PhysicalDeckResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getPriceHistory

> PriceHistoryResponse getPriceHistory(printing)

What a card has cost over time

What a card has cost over time  Read from Cardmarket\&#39;s daily price guide, keyed by the product the printing is sold as. Daily for the last quarter, weekly before that — see &#x60;models::price&#x60;.  An empty list is the honest answer for a card the guide does not carry and for one whose first day has not been read yet. Nothing here is per language: Cardmarket sells every language of a card as the one product.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetPriceHistoryRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    printing: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetPriceHistoryRequest;

  try {
    const data = await api.getPriceHistory(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **printing** | `string` |  | [Defaults to `undefined`] |

### Return type

[**PriceHistoryResponse**](PriceHistoryResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getPrintingLanguages

> PrintingLanguagesResponse getPrintingLanguages(printing)

Every language the same card exists in

Every language the same card exists in  A printing is one language, so this is what a card\&#39;s language is changed through: pick the sibling and point the stack at it. Nothing is fetched from Scryfall for this — the catalog already holds every language of every printing, prices included (see &#x60;Printing::inherit_from_english&#x60;).  An empty list is the honest answer for a printing the catalog does not know.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetPrintingLanguagesRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    printing: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetPrintingLanguagesRequest;

  try {
    const data = await api.getPrintingLanguages(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **printing** | `string` |  | [Defaults to `undefined`] |

### Return type

[**PrintingLanguagesResponse**](PrintingLanguagesResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getPublicCollection

> PublicCollectionResponse getPublicCollection(collection)

Fetch one collection its owner put on show

Fetch one collection its owner put on show

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetPublicCollectionRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetPublicCollectionRequest;

  try {
    const data = await api.getPublicCollection(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |

### Return type

[**PublicCollectionResponse**](PublicCollectionResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getPublicCollectionStatistics

> CollectionStatisticsResponse getPublicCollectionStatistics(collection)

Count a public collection\&#39;s statistics

Count a public collection\&#39;s statistics  Minus the purchase figures, see [&#x60;redact_statistics&#x60;].

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetPublicCollectionStatisticsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetPublicCollectionStatisticsRequest;

  try {
    const data = await api.getPublicCollectionStatistics(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |

### Return type

[**CollectionStatisticsResponse**](CollectionStatisticsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getPublicDeck

> PublicDeckResponse getPublicDeck(deck)

Fetch one deck its owner put on show

Fetch one deck its owner put on show

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetPublicDeckRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetPublicDeckRequest;

  try {
    const data = await api.getPublicDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**PublicDeckResponse**](PublicDeckResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getPublicProfile

> PublicProfileResponse getPublicProfile(username)

Fetch an account\&#39;s public profile: what it put on show

Fetch an account\&#39;s public profile: what it put on show

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetPublicProfileRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    username: username_example,
  } satisfies GetPublicProfileRequest;

  try {
    const data = await api.getPublicProfile(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **username** | `string` |  | [Defaults to `undefined`] |

### Return type

[**PublicProfileResponse**](PublicProfileResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getPushSettings

> PushSettingsResponse getPushSettings()

The logged-in account\&#39;s push settings and the key its devices subscribe with

The logged-in account\&#39;s push settings and the key its devices subscribe with

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetPushSettingsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getPushSettings();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**PushSettingsResponse**](PushSettingsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getScannerSession

> ScannerSessionDetailResponse getScannerSession(session)

Read one session from any signed-in device

Read one session from any signed-in device

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetScannerSessionRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    session: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetScannerSessionRequest;

  try {
    const data = await api.getScannerSession(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **session** | `string` |  | [Defaults to `undefined`] |

### Return type

[**ScannerSessionDetailResponse**](ScannerSessionDetailResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getSharedCollection

> SharedCollectionResponse getSharedCollection(token)

Fetch the collection a share link points at

Fetch the collection a share link points at

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetSharedCollectionRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    token: token_example,
  } satisfies GetSharedCollectionRequest;

  try {
    const data = await api.getSharedCollection(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **token** | `string` |  | [Defaults to `undefined`] |

### Return type

[**SharedCollectionResponse**](SharedCollectionResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getSharedCollectionStatistics

> CollectionStatisticsResponse getSharedCollectionStatistics(token)

Count a shared collection\&#39;s statistics

Count a shared collection\&#39;s statistics  Minus the purchase figures, see [&#x60;redact_statistics&#x60;].

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetSharedCollectionStatisticsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    token: token_example,
  } satisfies GetSharedCollectionStatisticsRequest;

  try {
    const data = await api.getSharedCollectionStatistics(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **token** | `string` |  | [Defaults to `undefined`] |

### Return type

[**CollectionStatisticsResponse**](CollectionStatisticsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getSharedDeck

> SharedDeckResponse getSharedDeck(token)

Fetch the deck a share link points at

Fetch the deck a share link points at

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetSharedDeckRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    token: token_example,
  } satisfies GetSharedDeckRequest;

  try {
    const data = await api.getSharedDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **token** | `string` |  | [Defaults to `undefined`] |

### Return type

[**SharedDeckResponse**](SharedDeckResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getSharedTournament

> TournamentResponse getSharedTournament(token)

Fetch the Tournament a share link points at

Fetch the Tournament a share link points at  As anybody without a part in running it sees it: the link is the authorization, not the reader, so even an Organizer gets no share link back.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetSharedTournamentRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    token: token_example,
  } satisfies GetSharedTournamentRequest;

  try {
    const data = await api.getSharedTournament(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **token** | `string` |  | [Defaults to `undefined`] |

### Return type

[**TournamentResponse**](TournamentResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getSharedTournamentStandings

> StandingsResponse getSharedTournamentStandings(token)

The standings of the Tournament a share link points at

The standings of the Tournament a share link points at

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetSharedTournamentStandingsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    token: token_example,
  } satisfies GetSharedTournamentStandingsRequest;

  try {
    const data = await api.getSharedTournamentStandings(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **token** | `string` |  | [Defaults to `undefined`] |

### Return type

[**StandingsResponse**](StandingsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getTournament

> TournamentResponse getTournament(tournament)

Fetch a Tournament by its id

Fetch a Tournament by its id  Anybody gets a public one; its Organizers get it whatever its Visibility. An unlisted one is read through its share link, see &#x60;get_shared_tournament&#x60;.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetTournamentRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetTournamentRequest;

  try {
    const data = await api.getTournament(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**TournamentResponse**](TournamentResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getTournamentHandovers

> ListTournamentsResponse getTournamentHandovers()

The Tournaments offered to the logged-in Account to take over, latest start first

The Tournaments offered to the logged-in Account to take over, latest start first

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetTournamentHandoversRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getTournamentHandovers();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**ListTournamentsResponse**](ListTournamentsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getTournamentMatchPlay

> MatchPlayResponse getTournamentMatchPlay(tournament, match)

Opens a Match for its Participants or Organizers without recording or submitting any Result.

Opens a Match for its Participants or Organizers without recording or submitting any Result.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetTournamentMatchPlayRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    match: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetTournamentMatchPlayRequest;

  try {
    const data = await api.getTournamentMatchPlay(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **match** | `string` |  | [Defaults to `undefined`] |

### Return type

[**MatchPlayResponse**](MatchPlayResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getTournamentStandings

> StandingsResponse getTournamentStandings(tournament)

The standings of a Tournament: Match points from every Result so far

The standings of a Tournament: Match points from every Result so far

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetTournamentStandingsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetTournamentStandingsRequest;

  try {
    const data = await api.getTournamentStandings(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**StandingsResponse**](StandingsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getWatchList

> WatchListResponse getWatchList(list)

One watch list, without what is on it

One watch list, without what is on it

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetWatchListRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    list: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies GetWatchListRequest;

  try {
    const data = await api.getWatchList(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **list** | `string` |  | [Defaults to `undefined`] |

### Return type

[**WatchListResponse**](WatchListResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getWatchListAlarms

> ListWatchListAlarmsResponse getWatchListAlarms()

Every alarm standing across the account\&#39;s watch lists

Every alarm standing across the account\&#39;s watch lists  What the navigation badge is drawn from, which is why it is reachable without naming a list: the point of an alarm is to be seen from wherever the reader happens to be.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetWatchListAlarmsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getWatchListAlarms();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**ListWatchListAlarmsResponse**](ListWatchListAlarmsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## importDeckCards

> ImportDeckCardsResponse importDeckCards(deck, ImportDeckCardsRequest)

Write a whole decklist into a deck

Write a whole decklist into a deck  One transaction for the lot: a pasted list either lands or it does not.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ImportDeckCardsOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // ImportDeckCardsRequest
    ImportDeckCardsRequest: ...,
  } satisfies ImportDeckCardsOperationRequest;

  try {
    const data = await api.importDeckCards(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **ImportDeckCardsRequest** | [ImportDeckCardsRequest](ImportDeckCardsRequest.md) |  | |

### Return type

[**ImportDeckCardsResponse**](ImportDeckCardsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## leaveDeck

> any leaveDeck(deck)

Take oneself off a deck another Account named one on

Take oneself off a deck another Account named one on  The deck leaves \&quot;Shared with me\&quot; and its access ends with the next request. Its owner cannot leave it.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { LeaveDeckRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies LeaveDeckRequest;

  try {
    const data = await api.leaveDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listCollectionCards

> ListCardsResponse listCollectionCards(collection, after, condition, descending, finish, group, limit, offset, printing, rarity, search, sort, tags, untagged)

List a page of a collection\&#39;s cards, sorted and filtered

List a page of a collection\&#39;s cards, sorted and filtered  The endpoint the card list is meant to be read through. Everything comes out of one query joined against the catalog, so a page costs one request and the client resolves nothing against Scryfall.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListCollectionCardsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string (optional)
    after: ...,
    // CardCondition (optional)
    condition: ...,
    // boolean (optional)
    descending: true,
    // CardFinish (optional)
    finish: ...,
    // EntryGrouping (optional)
    group: ...,
    // number (optional)
    limit: 56,
    // number (optional)
    offset: 56,
    // string (optional)
    printing: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // CardRarity (optional)
    rarity: ...,
    // string (optional)
    search: search_example,
    // EntrySort (optional)
    sort: ...,
    // string (optional)
    tags: ...,
    // boolean (optional)
    untagged: true,
  } satisfies ListCollectionCardsRequest;

  try {
    const data = await api.listCollectionCards(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |
| **after** | `string` |  | [Optional] [Defaults to `undefined`] |
| **condition** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: Mint, NearMint, Excellent, Good, LightPlayed, Played, Poor] |
| **descending** | `boolean` |  | [Optional] [Defaults to `false`] |
| **finish** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: Nonfoil, Foil, Etched] |
| **group** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: none, type, mana_value, color, set, tag] |
| **limit** | `number` |  | [Optional] [Defaults to `60`] |
| **offset** | `number` |  | [Optional] [Defaults to `0`] |
| **printing** | `string` |  | [Optional] [Defaults to `undefined`] |
| **rarity** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: Common, Uncommon, Rare, Mythic, Special, Bonus] |
| **search** | `string` |  | [Optional] [Defaults to `undefined`] |
| **sort** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: filed, name, set, rarity, mana_value, unit_price, stack_value, quantity, condition] |
| **tags** | `string` |  | [Optional] [Defaults to `undefined`] |
| **untagged** | `boolean` |  | [Optional] [Defaults to `false`] |

### Return type

[**ListCardsResponse**](ListCardsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listCollectionEntries

> ListCollectionEntriesResponse listCollectionEntries(collection)

List every stack filed in a collection

List every stack filed in a collection  Superseded by [&#x60;list_collection_cards&#x60;], which pages and carries the card data with it. Kept while the import dialog still reads the whole collection to work out what it would be topping up.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListCollectionEntriesRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ListCollectionEntriesRequest;

  try {
    const data = await api.listCollectionEntries(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |

### Return type

[**ListCollectionEntriesResponse**](ListCollectionEntriesResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listCollectionOnLoan

> ListOnLoanResponse listCollectionOnLoan(collection)

Count a collection\&#39;s statistics

Count a collection\&#39;s statistics  Everything the statistics tab draws, from one query joined against the catalog — the client fetches this single object instead of every entry and every card behind it. All money is euro cents, all counts are copies. What this collection has lent out to decks  Cards that moved into a deck are no longer rows of the collection, so a list of it would quietly be missing them. This is the other half of the shelf: what is out, and which deck it is in.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListCollectionOnLoanRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ListCollectionOnLoanRequest;

  try {
    const data = await api.listCollectionOnLoan(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |

### Return type

[**ListOnLoanResponse**](ListOnLoanResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listDeckCards

> ListDeckCardsResponse listDeckCards(deck)

Every card of a deck, with the catalog data and the tags on it

Every card of a deck, with the catalog data and the tags on it  The whole deck in one answer: a hundred slots are not worth paging, and the client groups and sorts them however the list is being looked at. A Collaborator reads the same list the owner does: a Deck entry says nothing about the owner\&#39;s shelf (ADR 0007).

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListDeckCardsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ListDeckCardsRequest;

  try {
    const data = await api.listDeckCards(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**ListDeckCardsResponse**](ListDeckCardsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listDeckCollaborators

> ListDeckCollaboratorsResponse listDeckCollaborators(deck)

The owner and the Collaborators of a deck, the latter alphabetically by username

The owner and the Collaborators of a deck, the latter alphabetically by username  The owner and every Collaborator read it.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListDeckCollaboratorsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ListDeckCollaboratorsRequest;

  try {
    const data = await api.listDeckCollaborators(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**ListDeckCollaboratorsResponse**](ListDeckCollaboratorsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listMatchLifeConflicts

> MatchLifeConflicts listMatchLifeConflicts(tournament, match)

Lists recovered branches only for this Match\&#39;s authorized audience.

Lists recovered branches only for this Match\&#39;s authorized audience.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListMatchLifeConflictsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    match: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ListMatchLifeConflictsRequest;

  try {
    const data = await api.listMatchLifeConflicts(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **match** | `string` |  | [Defaults to `undefined`] |

### Return type

[**MatchLifeConflicts**](MatchLifeConflicts.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listOpenidProviders

> ListOpenIdProvidersResponse listOpenidProviders()

List the OpenID providers people may log in through

List the OpenID providers people may log in through  Empty while no provider is configured; the frontend then shows no button.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListOpenidProvidersRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.listOpenidProviders();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**ListOpenIdProvidersResponse**](ListOpenIdProvidersResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listPasskeys

> ListPasskeysResponse listPasskeys()

List the passkeys of the logged-in account

List the passkeys of the logged-in account

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListPasskeysRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.listPasskeys();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**ListPasskeysResponse**](ListPasskeysResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listPublicCollectionCards

> ListCardsResponse listPublicCollectionCards(collection, after, condition, descending, finish, group, limit, offset, printing, rarity, search, sort, tags, untagged)

List a page of a public collection\&#39;s cards, sorted and filtered

List a page of a public collection\&#39;s cards, sorted and filtered  The listing the owner reads, minus what was paid, see [&#x60;redact_entry&#x60;].

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListPublicCollectionCardsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string (optional)
    after: ...,
    // CardCondition (optional)
    condition: ...,
    // boolean (optional)
    descending: true,
    // CardFinish (optional)
    finish: ...,
    // EntryGrouping (optional)
    group: ...,
    // number (optional)
    limit: 56,
    // number (optional)
    offset: 56,
    // string (optional)
    printing: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // CardRarity (optional)
    rarity: ...,
    // string (optional)
    search: search_example,
    // EntrySort (optional)
    sort: ...,
    // string (optional)
    tags: ...,
    // boolean (optional)
    untagged: true,
  } satisfies ListPublicCollectionCardsRequest;

  try {
    const data = await api.listPublicCollectionCards(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |
| **after** | `string` |  | [Optional] [Defaults to `undefined`] |
| **condition** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: Mint, NearMint, Excellent, Good, LightPlayed, Played, Poor] |
| **descending** | `boolean` |  | [Optional] [Defaults to `false`] |
| **finish** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: Nonfoil, Foil, Etched] |
| **group** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: none, type, mana_value, color, set, tag] |
| **limit** | `number` |  | [Optional] [Defaults to `60`] |
| **offset** | `number` |  | [Optional] [Defaults to `0`] |
| **printing** | `string` |  | [Optional] [Defaults to `undefined`] |
| **rarity** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: Common, Uncommon, Rare, Mythic, Special, Bonus] |
| **search** | `string` |  | [Optional] [Defaults to `undefined`] |
| **sort** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: filed, name, set, rarity, mana_value, unit_price, stack_value, quantity, condition] |
| **tags** | `string` |  | [Optional] [Defaults to `undefined`] |
| **untagged** | `boolean` |  | [Optional] [Defaults to `false`] |

### Return type

[**ListCardsResponse**](ListCardsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listPublicDeckCards

> ListDeckCardsResponse listPublicDeckCards(deck)

Every card of a public deck, with the catalog data and the tags on it

Every card of a public deck, with the catalog data and the tags on it  The listing the owner reads.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListPublicDeckCardsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ListPublicDeckCardsRequest;

  try {
    const data = await api.listPublicDeckCards(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**ListDeckCardsResponse**](ListDeckCardsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listPublicTournaments

> ListTournamentsResponse listPublicTournaments(format, location, timeframe)

The public Tournaments, narrowed down by the filters given

The public Tournaments, narrowed down by the filters given  Upcoming ones come soonest first, past and unfiltered ones latest first.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListPublicTournamentsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string (optional)
    format: ...,
    // string (optional)
    location: ...,
    // Timeframe (optional)
    timeframe: ...,
  } satisfies ListPublicTournamentsRequest;

  try {
    const data = await api.listPublicTournaments(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **format** | `string` |  | [Optional] [Defaults to `undefined`] |
| **location** | `string` |  | [Optional] [Defaults to `undefined`] |
| **timeframe** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: Upcoming, Past] |

### Return type

[**ListTournamentsResponse**](ListTournamentsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listSharedCollectionCards

> ListCardsResponse listSharedCollectionCards(token, after, condition, descending, finish, group, limit, offset, printing, rarity, search, sort, tags, untagged)

List a page of a shared collection\&#39;s cards, sorted and filtered

List a page of a shared collection\&#39;s cards, sorted and filtered  The listing the owner reads, minus what was paid, see [&#x60;redact_entry&#x60;].

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListSharedCollectionCardsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    token: token_example,
    // string (optional)
    after: ...,
    // CardCondition (optional)
    condition: ...,
    // boolean (optional)
    descending: true,
    // CardFinish (optional)
    finish: ...,
    // EntryGrouping (optional)
    group: ...,
    // number (optional)
    limit: 56,
    // number (optional)
    offset: 56,
    // string (optional)
    printing: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // CardRarity (optional)
    rarity: ...,
    // string (optional)
    search: search_example,
    // EntrySort (optional)
    sort: ...,
    // string (optional)
    tags: ...,
    // boolean (optional)
    untagged: true,
  } satisfies ListSharedCollectionCardsRequest;

  try {
    const data = await api.listSharedCollectionCards(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **token** | `string` |  | [Defaults to `undefined`] |
| **after** | `string` |  | [Optional] [Defaults to `undefined`] |
| **condition** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: Mint, NearMint, Excellent, Good, LightPlayed, Played, Poor] |
| **descending** | `boolean` |  | [Optional] [Defaults to `false`] |
| **finish** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: Nonfoil, Foil, Etched] |
| **group** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: none, type, mana_value, color, set, tag] |
| **limit** | `number` |  | [Optional] [Defaults to `60`] |
| **offset** | `number` |  | [Optional] [Defaults to `0`] |
| **printing** | `string` |  | [Optional] [Defaults to `undefined`] |
| **rarity** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: Common, Uncommon, Rare, Mythic, Special, Bonus] |
| **search** | `string` |  | [Optional] [Defaults to `undefined`] |
| **sort** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: filed, name, set, rarity, mana_value, unit_price, stack_value, quantity, condition] |
| **tags** | `string` |  | [Optional] [Defaults to `undefined`] |
| **untagged** | `boolean` |  | [Optional] [Defaults to `false`] |

### Return type

[**ListCardsResponse**](ListCardsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listSharedDeckCards

> ListDeckCardsResponse listSharedDeckCards(token)

Every card of a shared deck, with the catalog data and the tags on it

Every card of a shared deck, with the catalog data and the tags on it  The listing the owner reads.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListSharedDeckCardsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    token: token_example,
  } satisfies ListSharedDeckCardsRequest;

  try {
    const data = await api.listSharedDeckCards(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **token** | `string` |  | [Defaults to `undefined`] |

### Return type

[**ListDeckCardsResponse**](ListDeckCardsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listSharedTournamentParticipants

> ListParticipantsResponse listSharedTournamentParticipants(token)

The Participants of the Tournament a share link points at

The Participants of the Tournament a share link points at  Says which of them is the reader, if any.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListSharedTournamentParticipantsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    token: token_example,
  } satisfies ListSharedTournamentParticipantsRequest;

  try {
    const data = await api.listSharedTournamentParticipants(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **token** | `string` |  | [Defaults to `undefined`] |

### Return type

[**ListParticipantsResponse**](ListParticipantsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listSharedTournamentRegisteredLists

> RegisteredListsResponse listSharedTournamentRegisteredLists(token)

The shared lists of the Tournament a share link points at, once it is Finished

The shared lists of the Tournament a share link points at, once it is Finished  None before; a link never reads as an Organizer.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListSharedTournamentRegisteredListsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    token: token_example,
  } satisfies ListSharedTournamentRegisteredListsRequest;

  try {
    const data = await api.listSharedTournamentRegisteredLists(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **token** | `string` |  | [Defaults to `undefined`] |

### Return type

[**RegisteredListsResponse**](RegisteredListsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listSharedTournamentRounds

> RoundsResponse listSharedTournamentRounds(token)

The Rounds of the Tournament a share link points at

The Rounds of the Tournament a share link points at  Never a previewed one: the link shows what anybody sees.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListSharedTournamentRoundsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    token: token_example,
  } satisfies ListSharedTournamentRoundsRequest;

  try {
    const data = await api.listSharedTournamentRounds(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **token** | `string` |  | [Defaults to `undefined`] |

### Return type

[**RoundsResponse**](RoundsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listTournamentOrganizers

> ListOrganizersResponse listTournamentOrganizers(tournament)

Who runs a Tournament, and whom its Owner offered it to

Who runs a Tournament, and whom its Owner offered it to  Every Organizer reads it.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListTournamentOrganizersRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ListTournamentOrganizersRequest;

  try {
    const data = await api.listTournamentOrganizers(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**ListOrganizersResponse**](ListOrganizersResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listTournamentParticipantDecks

> ListParticipantDecksResponse listTournamentParticipantDecks(tournament, participant)

The decks a Participant\&#39;s Account owns, as an Organizer about to register one

The decks a Participant\&#39;s Account owns, as an Organizer about to register one  Private decks are left out: an Organizer registers none of them.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListTournamentParticipantDecksRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    participant: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ListTournamentParticipantDecksRequest;

  try {
    const data = await api.listTournamentParticipantDecks(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **participant** | `string` |  | [Defaults to `undefined`] |

### Return type

[**ListParticipantDecksResponse**](ListParticipantDecksResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listTournamentParticipants

> ListParticipantsResponse listTournamentParticipants(tournament)

The Participants of a Tournament the reader may see

The Participants of a Tournament the reader may see  Says which of them is the reader, if any.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListTournamentParticipantsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ListTournamentParticipantsRequest;

  try {
    const data = await api.listTournamentParticipants(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**ListParticipantsResponse**](ListParticipantsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listTournamentRegisteredDecks

> ListRegisteredDecksResponse listTournamentRegisteredDecks(tournament)

Every Registered deck of a Tournament, as an Organizer

Every Registered deck of a Tournament, as an Organizer

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListTournamentRegisteredDecksRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ListTournamentRegisteredDecksRequest;

  try {
    const data = await api.listTournamentRegisteredDecks(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**ListRegisteredDecksResponse**](ListRegisteredDecksResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listTournamentRegisteredLists

> RegisteredListsResponse listTournamentRegisteredLists(tournament)

The Registered decks\&#39; lists the reader may see

The Registered decks\&#39; lists the reader may see  Organizers read every list at any time, to check them against the format. Everybody else reads none before the Tournament is Finished and the shared ones afterwards, also once their deck was deleted.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListTournamentRegisteredListsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ListTournamentRegisteredListsRequest;

  try {
    const data = await api.listTournamentRegisteredLists(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**RegisteredListsResponse**](RegisteredListsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listTournamentRounds

> RoundsResponse listTournamentRounds(tournament)

The Rounds of a Tournament the reader may see

The Rounds of a Tournament the reader may see  A previewed Round only shows to the Tournament\&#39;s Organizers.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListTournamentRoundsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ListTournamentRoundsRequest;

  try {
    const data = await api.listTournamentRounds(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**RoundsResponse**](RoundsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listWatchListCopies

> ListWatchListCopiesResponse listWatchListCopies(list, entry)

Where the copies of one watched card are

Where the copies of one watched card are  Fetched when a row is opened rather than with the list: most rows are never opened, and a shelf of full collections is a lot of stacks to send along on the chance that one of them is.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListWatchListCopiesRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    list: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    entry: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ListWatchListCopiesRequest;

  try {
    const data = await api.listWatchListCopies(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **list** | `string` |  | [Defaults to `undefined`] |
| **entry** | `string` |  | [Defaults to `undefined`] |

### Return type

[**ListWatchListCopiesResponse**](ListWatchListCopiesResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## listWatchListEntries

> ListWatchListEntriesResponse listWatchListEntries(list)

Everything one watch list page is drawn from

Everything one watch list page is drawn from  The catalog data, the stock counts and the alarm state in one request: the counting follows each entry\&#39;s own switches, so it is the database that does it and the client is handed numbers rather than the whole shelf.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ListWatchListEntriesRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    list: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ListWatchListEntriesRequest;

  try {
    const data = await api.listWatchListEntries(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **list** | `string` |  | [Defaults to `undefined`] |

### Return type

[**ListWatchListEntriesResponse**](ListWatchListEntriesResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## logout

> logout()

Log out, dropping the session

Log out, dropping the session  During an Impersonation the end entry of the Admin log is written first.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { LogoutRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.logout();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

`void` (Empty response body)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## me

> Me200Response me()

The account the current session acts as

The account the current session acts as  During an Impersonation that is the impersonated Account, with the Impersonation reported alongside. The one route a locked Account\&#39;s session still reaches: it answers with the &#x60;locked&#x60; flag, never the Lock reason, and logs the session out.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { MeRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.me();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**Me200Response**](Me200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## mergeCollectionEntries

> CollectionEntryResponse mergeCollectionEntries(collection, MergeCollectionEntriesRequest)

Combine stacks of the same cards into one

Combine stacks of the same cards into one  The oldest of them survives and takes over the copies, the averaged purchase price and the earliest acquisition date.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { MergeCollectionEntriesOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // MergeCollectionEntriesRequest
    MergeCollectionEntriesRequest: ...,
  } satisfies MergeCollectionEntriesOperationRequest;

  try {
    const data = await api.mergeCollectionEntries(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |
| **MergeCollectionEntriesRequest** | [MergeCollectionEntriesRequest](MergeCollectionEntriesRequest.md) |  | |

### Return type

[**CollectionEntryResponse**](CollectionEntryResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## moveDeckCard

> DeckCardResponse moveDeckCard(deck, card, MoveDeckCardRequest)

Move copies of a Deck entry to another zone

Move copies of a Deck entry to another zone  One Deck change, also where only some of the copies move: they leave the entry and join an alike one in the zone or open their own. Either gets the entry\&#39;s tags. The answer is the Deck entry the copies sit in.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { MoveDeckCardOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    card: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // MoveDeckCardRequest
    MoveDeckCardRequest: ...,
  } satisfies MoveDeckCardOperationRequest;

  try {
    const data = await api.moveDeckCard(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **card** | `string` |  | [Defaults to `undefined`] |
| **MoveDeckCardRequest** | [MoveDeckCardRequest](MoveDeckCardRequest.md) |  | |

### Return type

[**DeckCardResponse**](DeckCardResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## offerTournamentHandover

> OfferTournamentHandover200Response offerTournamentHandover(tournament, NameAccountRequest)

Offer a Tournament to an Account by its username, as its Owner

Offer a Tournament to an Account by its username, as its Owner  Replaces a pending offer. Nothing changes until the Account accepts. Unknown usernames are capped per caller, see [&#x60;unknown_username&#x60;].

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { OfferTournamentHandoverRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // NameAccountRequest
    NameAccountRequest: ...,
  } satisfies OfferTournamentHandoverRequest;

  try {
    const data = await api.offerTournamentHandover(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **NameAccountRequest** | [NameAccountRequest](NameAccountRequest.md) |  | |

### Return type

[**OfferTournamentHandover200Response**](OfferTournamentHandover200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## pairTournamentRound

> PairTournamentRound200Response pairTournamentRound(tournament)

Pair the next Round as a preview, as an Organizer

Pair the next Round as a preview, as an Organizer  Round 1 is paired at random, later Rounds by Match points without rematches. Only Organizers see the preview until it starts. Refused while another Round is previewed or running and once every Swiss Round was paired.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { PairTournamentRoundRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies PairTournamentRoundRequest;

  try {
    const data = await api.pairTournamentRound(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**PairTournamentRound200Response**](PairTournamentRound200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## putDeckCollaborator

> PutDeckCollaborator200Response putDeckCollaborator(deck, PutDeckCollaboratorRequest)

Name an Account on a deck by its username, or change the level it is named at

Name an Account on a deck by its username, or change the level it is named at  Naming an Account that is already on the deck changes its level, so it is on the deck once. The owner and the Tombstone cannot be named.  Unknown usernames are capped per caller, see [&#x60;UNKNOWN_USERNAMES&#x60;].

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { PutDeckCollaboratorOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // PutDeckCollaboratorRequest
    PutDeckCollaboratorRequest: ...,
  } satisfies PutDeckCollaboratorOperationRequest;

  try {
    const data = await api.putDeckCollaborator(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **PutDeckCollaboratorRequest** | [PutDeckCollaboratorRequest](PutDeckCollaboratorRequest.md) |  | |

### Return type

[**PutDeckCollaborator200Response**](PutDeckCollaborator200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## putDeckProxies

> any putDeckProxies(deck, PutDeckProxiesRequest)

Put Proxies into the Physical deck for a Deck entry

Put Proxies into the Physical deck for a Deck entry  They stand for the entry\&#39;s printing and finish. The first card creates the Physical deck.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { PutDeckProxiesOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // PutDeckProxiesRequest
    PutDeckProxiesRequest: ...,
  } satisfies PutDeckProxiesOperationRequest;

  try {
    const data = await api.putDeckProxies(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **PutDeckProxiesRequest** | [PutDeckProxiesRequest](PutDeckProxiesRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## readDeckUrl

> ReadDeckUrlResponse readDeckUrl(ReadDeckUrlRequest)

Read a decklist off a link to another builder, or off one of our own links

Read a decklist off a link to another builder, or off one of our own links  Only the sites this knows are fetched, and only through a url composed here from the deck\&#39;s id — the link is read, never followed. A link to this instance is not fetched at all: it is resolved against the database, which is what lets a deck come back with the print of every card.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ReadDeckUrlOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // ReadDeckUrlRequest
    ReadDeckUrlRequest: ...,
  } satisfies ReadDeckUrlOperationRequest;

  try {
    const data = await api.readDeckUrl(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **ReadDeckUrlRequest** | [ReadDeckUrlRequest](ReadDeckUrlRequest.md) |  | |

### Return type

[**ReadDeckUrlResponse**](ReadDeckUrlResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## recoverAccount

> any recoverAccount(RecoverAccountRequest)

Send a fresh registration link to an account\&#39;s stored address

Send a fresh registration link to an account\&#39;s stored address  The \&quot;lost passkey\&quot; flow: a new device has no passkey, so the login form offers this instead of a dead end. Registering over the link only *adds* a passkey — the existing ones keep working until their owner removes them.  Always answers &#x60;200&#x60;, whether or not the username exists — the response must not be usable to probe which usernames are registered. The link is only ever sent to the address stored on the account, never to one from the request, so this endpoint cannot be used to mail a third party. A locked account gets no link either, and only a Local Account gets one at all, including one not enrolled yet whose invite mail got lost; the answer is the same &#x60;200&#x60;.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RecoverAccountOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // RecoverAccountRequest
    RecoverAccountRequest: ...,
  } satisfies RecoverAccountOperationRequest;

  try {
    const data = await api.recoverAccount(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **RecoverAccountRequest** | [RecoverAccountRequest](RecoverAccountRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## redoDeckChange

> DeckUndoResponse redoDeckChange(deck)

Apply the latest undone Deck change again

Apply the latest undone Deck change again  Only the owner redoes. Refused when nothing is undone or a later Deck change discarded the undo.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RedoDeckChangeRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies RedoDeckChangeRequest;

  try {
    const data = await api.redoDeckChange(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**DeckUndoResponse**](DeckUndoResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## registerMyTournamentDeck

> FormErrorResponseForRegisterDeckErrors registerMyTournamentDeck(tournament, RegisterDeckRequest)

Register one of the logged-in Account\&#39;s decks for a Tournament it plays in,

Register one of the logged-in Account\&#39;s decks for a Tournament it plays in, or swap the one registered  While the Tournament is in Registration, where the Registered deck follows the deck until the first Round starts; a late Participant registers its own afterwards, pinned at once, and can no longer swap it then.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RegisterMyTournamentDeckRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // RegisterDeckRequest
    RegisterDeckRequest: ...,
  } satisfies RegisterMyTournamentDeckRequest;

  try {
    const data = await api.registerMyTournamentDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **RegisterDeckRequest** | [RegisterDeckRequest](RegisterDeckRequest.md) |  | |

### Return type

[**FormErrorResponseForRegisterDeckErrors**](FormErrorResponseForRegisterDeckErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## registerTournamentParticipantDeck

> FormErrorResponseForRegisterDeckErrors registerTournamentParticipantDeck(tournament, participant, RegisterDeckRequest)

Register or swap a Participant\&#39;s Registered deck, as an Organizer

Register or swap a Participant\&#39;s Registered deck, as an Organizer  At any time, with any of the Participant\&#39;s decks that is not private; after the first Round started the new Registered deck is pinned at once and sets its own Deck checkpoint.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RegisterTournamentParticipantDeckRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    participant: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // RegisterDeckRequest
    RegisterDeckRequest: ...,
  } satisfies RegisterTournamentParticipantDeckRequest;

  try {
    const data = await api.registerTournamentParticipantDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **participant** | `string` |  | [Defaults to `undefined`] |
| **RegisterDeckRequest** | [RegisterDeckRequest](RegisterDeckRequest.md) |  | |

### Return type

[**FormErrorResponseForRegisterDeckErrors**](FormErrorResponseForRegisterDeckErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## releaseMatchLifeHistory

> SaveMatchLifeHistory200Response releaseMatchLifeHistory(tournament, match, ClaimMatchLifeRequest)

Release a synchronized recording slot without deleting its history.

Release a synchronized recording slot without deleting its history.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ReleaseMatchLifeHistoryRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    match: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // ClaimMatchLifeRequest
    ClaimMatchLifeRequest: ...,
  } satisfies ReleaseMatchLifeHistoryRequest;

  try {
    const data = await api.releaseMatchLifeHistory(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **match** | `string` |  | [Defaults to `undefined`] |
| **ClaimMatchLifeRequest** | [ClaimMatchLifeRequest](ClaimMatchLifeRequest.md) |  | |

### Return type

[**SaveMatchLifeHistory200Response**](SaveMatchLifeHistory200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## removeDeckCheckpoint

> any removeDeckCheckpoint(deck, change)

Remove the Deck checkpoint of one of the deck\&#39;s Deck changes

Remove the Deck checkpoint of one of the deck\&#39;s Deck changes  Only the owner removes. A Deck change without one stays as it is.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RemoveDeckCheckpointRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    change: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies RemoveDeckCheckpointRequest;

  try {
    const data = await api.removeDeckCheckpoint(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **change** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## removeDeckCollaborator

> any removeDeckCollaborator(deck, account)

Take an Account off a deck

Take an Account off a deck  It loses its access with the next request it makes.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RemoveDeckCollaboratorRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    account: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies RemoveDeckCollaboratorRequest;

  try {
    const data = await api.removeDeckCollaborator(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **account** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## removeMyTournamentDeck

> FormErrorResponseForRegisterDeckErrors removeMyTournamentDeck(tournament)

Remove the logged-in Account\&#39;s own Registered deck, to play without one

Remove the logged-in Account\&#39;s own Registered deck, to play without one  Only while the Tournament is in Registration.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RemoveMyTournamentDeckRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies RemoveMyTournamentDeckRequest;

  try {
    const data = await api.removeMyTournamentDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**FormErrorResponseForRegisterDeckErrors**](FormErrorResponseForRegisterDeckErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## removeTournamentCoOrganizer

> any removeTournamentCoOrganizer(tournament, account)

Take a Co-organizer off a Tournament

Take a Co-organizer off a Tournament  The Owner takes off any Co-organizer, a Co-organizer only itself.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RemoveTournamentCoOrganizerRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    account: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies RemoveTournamentCoOrganizerRequest;

  try {
    const data = await api.removeTournamentCoOrganizer(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **account** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## removeTournamentParticipant

> any removeTournamentParticipant(tournament, participant)

Take a Participant out of a Tournament, as an Organizer

Take a Participant out of a Tournament, as an Organizer  Only before the first Round starts; afterwards a Participant leaves by a Drop.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RemoveTournamentParticipantRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    participant: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies RemoveTournamentParticipantRequest;

  try {
    const data = await api.removeTournamentParticipant(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **participant** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## removeTournamentParticipantDeck

> FormErrorResponseForRegisterDeckErrors removeTournamentParticipantDeck(tournament, participant)

Remove a Participant\&#39;s Registered deck, as an Organizer, at any time

Remove a Participant\&#39;s Registered deck, as an Organizer, at any time

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RemoveTournamentParticipantDeckRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    participant: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies RemoveTournamentParticipantDeckRequest;

  try {
    const data = await api.removeTournamentParticipantDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **participant** | `string` |  | [Defaults to `undefined`] |

### Return type

[**FormErrorResponseForRegisterDeckErrors**](FormErrorResponseForRegisterDeckErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## renameAccount

> RenameAccount200Response renameAccount(RenameAccountRequest)

Rename the logged-in account

Rename the logged-in account  The old username is free for anybody right away, and its profile link stops working. The session stays: it belongs to the account\&#39;s identity, not its name.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RenameAccountOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // RenameAccountRequest
    RenameAccountRequest: ...,
  } satisfies RenameAccountOperationRequest;

  try {
    const data = await api.renameAccount(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **RenameAccountRequest** | [RenameAccountRequest](RenameAccountRequest.md) |  | |

### Return type

[**RenameAccount200Response**](RenameAccount200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## renamePasskey

> FormErrorResponseForRenamePasskeyErrors renamePasskey(uuid, RenamePasskeyRequest)

Rename one of the logged-in account\&#39;s passkeys

Rename one of the logged-in account\&#39;s passkeys

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RenamePasskeyOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    uuid: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // RenamePasskeyRequest
    RenamePasskeyRequest: ...,
  } satisfies RenamePasskeyOperationRequest;

  try {
    const data = await api.renamePasskey(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **uuid** | `string` |  | [Defaults to `undefined`] |
| **RenamePasskeyRequest** | [RenamePasskeyRequest](RenamePasskeyRequest.md) |  | |

### Return type

[**FormErrorResponseForRenamePasskeyErrors**](FormErrorResponseForRenamePasskeyErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## replaceDeckProxy

> any replaceDeckProxy(deck, ReplaceDeckProxyRequest)

Replace Proxies with real copies out of a collection

Replace Proxies with real copies out of a collection  One step: the real copies move in, remembering where they came from, and as many Proxies are thrown away. Either both happen or neither does.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ReplaceDeckProxyOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // ReplaceDeckProxyRequest
    ReplaceDeckProxyRequest: ...,
  } satisfies ReplaceDeckProxyOperationRequest;

  try {
    const data = await api.replaceDeckProxy(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **ReplaceDeckProxyRequest** | [ReplaceDeckProxyRequest](ReplaceDeckProxyRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## replaceMpcfillFavorite

> any replaceMpcfillFavorite(favorite, ReplaceMpcFillFavoriteRequest)

Move a star to the file that replaced its image

Move a star to the file that replaced its image

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ReplaceMpcfillFavoriteRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    favorite: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // ReplaceMpcFillFavoriteRequest
    ReplaceMpcFillFavoriteRequest: ...,
  } satisfies ReplaceMpcfillFavoriteRequest;

  try {
    const data = await api.replaceMpcfillFavorite(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **favorite** | `string` |  | [Defaults to `undefined`] |
| **ReplaceMpcFillFavoriteRequest** | [ReplaceMpcFillFavoriteRequest](ReplaceMpcFillFavoriteRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## reportTournamentMatchResult

> FormErrorResponseForReportResultErrors reportTournamentMatchResult(tournament, match, ReportResultRequest)

Report the Result of one\&#39;s own Match, as its Participant

Report the Result of one\&#39;s own Match, as its Participant  It counts at once. The reporter may correct it while the Round runs; another Participant who disagrees disputes it instead. A locked Account cannot report: an Organizer sets its Result.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ReportTournamentMatchResultRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    match: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // ReportResultRequest
    ReportResultRequest: ...,
  } satisfies ReportTournamentMatchResultRequest;

  try {
    const data = await api.reportTournamentMatchResult(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **match** | `string` |  | [Defaults to `undefined`] |
| **ReportResultRequest** | [ReportResultRequest](ReportResultRequest.md) |  | |

### Return type

[**FormErrorResponseForReportResultErrors**](FormErrorResponseForReportResultErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## resetDatingPasses

> any resetDatingPasses()

Forget every pass

Forget every pass

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ResetDatingPassesRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.resetDatingPasses();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## resetDeck

> DeckUndoResponse resetDeck(deck, change)

Bring the deck back to how it was right after one of its Deck changes

Bring the deck back to how it was right after one of its Deck changes  Only the owner resets. Recorded as one Deck change of its own, which can be undone; the Deck changes since stay in the Deck history.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ResetDeckRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    change: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies ResetDeckRequest;

  try {
    const data = await api.resetDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **change** | `string` |  | [Defaults to `undefined`] |

### Return type

[**DeckUndoResponse**](DeckUndoResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## resolvePrintings

> ResolvePrintingsResponse resolvePrintings(ResolvePrintingsRequest)

Place cards in the catalog

Place cards in the catalog  Takes the rows of an imported collection as the exporter wrote them (an id, a set and a collector number, or a bare name) and answers with the printing each names. A bare name gets the card\&#39;s Default printing under the logged-in Account\&#39;s Default printing order. Every answer carries the position of the lookup it belongs to; a lookup nothing names is one the catalog holds no card for.  This is the catalog the collection listing and the statistics are already answered from, so nothing can be filed here that those cannot read back.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ResolvePrintingsOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // ResolvePrintingsRequest
    ResolvePrintingsRequest: ...,
  } satisfies ResolvePrintingsOperationRequest;

  try {
    const data = await api.resolvePrintings(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **ResolvePrintingsRequest** | [ResolvePrintingsRequest](ResolvePrintingsRequest.md) |  | |

### Return type

[**ResolvePrintingsResponse**](ResolvePrintingsResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## returnDeckCards

> any returnDeckCards(deck, ReturnDeckCardsRequest)

Sort copies out of the Physical deck back into a collection

Sort copies out of the Physical deck back into a collection  Proxies have nowhere to go back to: returning them throws them away, and &#x60;target&#x60; is not read for them. Whatever leaves the Physical deck empty removes it, as taking it apart does.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { ReturnDeckCardsOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // ReturnDeckCardsRequest
    ReturnDeckCardsRequest: ...,
  } satisfies ReturnDeckCardsOperationRequest;

  try {
    const data = await api.returnDeckCards(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **ReturnDeckCardsRequest** | [ReturnDeckCardsRequest](ReturnDeckCardsRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## rewindSwipe

> RewindResponse rewindSwipe()

Undo the newest swipe

Undo the newest swipe

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RewindSwipeRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.rewindSwipe();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**RewindResponse**](RewindResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## rotateDeckShareToken

> RotateDeckShareTokenResponse rotateDeckShareToken(deck)

Mint a fresh secret for a deck\&#39;s share link

Mint a fresh secret for a deck\&#39;s share link

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RotateDeckShareTokenRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies RotateDeckShareTokenRequest;

  try {
    const data = await api.rotateDeckShareToken(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**RotateDeckShareTokenResponse**](RotateDeckShareTokenResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## rotateShareToken

> RotateShareTokenResponse rotateShareToken(collection)

Mint a fresh secret for a collection\&#39;s share link

Mint a fresh secret for a collection\&#39;s share link  Invalidates every link handed out so far. Does not change the visibility — a token only resolves while the collection is &#x60;Unlisted&#x60;.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RotateShareTokenRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies RotateShareTokenRequest;

  try {
    const data = await api.rotateShareToken(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |

### Return type

[**RotateShareTokenResponse**](RotateShareTokenResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## saveMatchLifeHistory

> SaveMatchLifeHistory200Response saveMatchLifeHistory(tournament, match, SaveMatchLifeRequest)

Upload history using only the active recording Account, device and private capability.

Upload history using only the active recording Account, device and private capability.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SaveMatchLifeHistoryRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    match: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SaveMatchLifeRequest
    SaveMatchLifeRequest: ...,
  } satisfies SaveMatchLifeHistoryRequest;

  try {
    const data = await api.saveMatchLifeHistory(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **match** | `string` |  | [Defaults to `undefined`] |
| **SaveMatchLifeRequest** | [SaveMatchLifeRequest](SaveMatchLifeRequest.md) |  | |

### Return type

[**SaveMatchLifeHistory200Response**](SaveMatchLifeHistory200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## searchCollaboratorCandidates

> CollaboratorCandidatesResponse searchCollaboratorCandidates(deck, query)

Accounts whose username starts with what the owner typed, to name on a deck

Accounts whose username starts with what the owner typed, to name on a deck  Answers with up to ten Accounts, the caller among them if it matches, alphabetically by username. Fewer than two characters search nothing. Searches are capped per caller, see [&#x60;CANDIDATE_SEARCHES&#x60;]; past the cap the answer is empty and says so.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SearchCollaboratorCandidatesRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string (optional)
    query: ...,
  } satisfies SearchCollaboratorCandidatesRequest;

  try {
    const data = await api.searchCollaboratorCandidates(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **query** | `string` |  | [Optional] [Defaults to `undefined`] |

### Return type

[**CollaboratorCandidatesResponse**](CollaboratorCandidatesResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## searchMpcfillArt

> MpcFillSearchResponse searchMpcfillArt(MpcFillSearchRequest)

The art MPCFill has for these cards

The art MPCFill has for these cards  One list per name, in the order they were asked, each in the order MPCFill ranks it. Every image carries the Google Drive id an order xml names it by, plus the thumbnails to show it with, so a client can put the art in front of a reader and write the order they pick.  Proxied rather than asked from the browser: MPCFill answers cross-origin requests for their own site only. The answers are cached for a few hours per name, so picking through a deck card by card is one request per card at worst, not one per click.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SearchMpcfillArtRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // MpcFillSearchRequest
    MpcFillSearchRequest: ...,
  } satisfies SearchMpcfillArtRequest;

  try {
    const data = await api.searchMpcfillArt(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **MpcFillSearchRequest** | [MpcFillSearchRequest](MpcFillSearchRequest.md) |  | |

### Return type

[**MpcFillSearchResponse**](MpcFillSearchResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## searchPublicDecks

> SearchPublicDecksResponse searchPublicDecks(bracket, descending, format, limit, offset, owner, search, sort)

Search the decks their owners put on show

Search the decks their owners put on show  By what a deck or its commander is called, by format, by the Commander bracket it claims, or by who built it. Only decks at [&#x60;Visibility::Public&#x60;] are ever found here — an unlisted deck stays behind its share link.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SearchPublicDecksRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // number (optional)
    bracket: 56,
    // boolean (optional)
    descending: true,
    // string (optional)
    format: format_example,
    // number (optional)
    limit: 56,
    // number (optional)
    offset: 56,
    // string (optional)
    owner: owner_example,
    // string (optional)
    search: search_example,
    // PublicDeckSort (optional)
    sort: ...,
  } satisfies SearchPublicDecksRequest;

  try {
    const data = await api.searchPublicDecks(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **bracket** | `number` |  | [Optional] [Defaults to `undefined`] |
| **descending** | `boolean` |  | [Optional] [Defaults to `false`] |
| **format** | `string` |  | [Optional] [Defaults to `undefined`] |
| **limit** | `number` |  | [Optional] [Defaults to `24`] |
| **offset** | `number` |  | [Optional] [Defaults to `0`] |
| **owner** | `string` |  | [Optional] [Defaults to `undefined`] |
| **search** | `string` |  | [Optional] [Defaults to `undefined`] |
| **sort** | [](.md) |  | [Optional] [Defaults to `undefined`] [Enum: Created, Name, Cards, Price] |

### Return type

[**SearchPublicDecksResponse**](SearchPublicDecksResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## sendBugReport

> SendBugReport200Response sendBugReport(report, images)

Send a Bug report

Send a Bug report  A multipart body: the &#x60;report&#x60; part as json and up to three &#x60;images&#x60;. Every Admin is mailed a notice without diagnostics or images; a mail that fails is logged and does not fail the send.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SendBugReportOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // SendBugReportRequest | The [`SendBugReportRequest`] as json
    report: ...,
    // Array<Blob> | JPEG, PNG or WebP images of at most 5 MB each (optional)
    images: [new Blob(['example file content'], { type: 'application/octet-stream' })],
  } satisfies SendBugReportOperationRequest;

  try {
    const data = await api.sendBugReport(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **report** | [SendBugReportRequest](SendBugReportRequest.md) | The [&#x60;SendBugReportRequest&#x60;] as json | [Defaults to `undefined`] |
| **images** | `Array<Blob>` | JPEG, PNG or WebP images of at most 5 MB each | [Optional] |

### Return type

[**SendBugReport200Response**](SendBugReport200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `multipart/form-data`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setCollectionFolder

> any setCollectionFolder(collection, SetCollectionFolderRequest)

File a collection into one of the account\&#39;s folders

File a collection into one of the account\&#39;s folders  &#x60;null&#x60; takes it out of its folder.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetCollectionFolderOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetCollectionFolderRequest
    SetCollectionFolderRequest: ...,
  } satisfies SetCollectionFolderOperationRequest;

  try {
    const data = await api.setCollectionFolder(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |
| **SetCollectionFolderRequest** | [SetCollectionFolderRequest](SetCollectionFolderRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setCollectionFolderParent

> any setCollectionFolderParent(folder, SetCollectionFolderParentRequest)

Put a folder, with everything in it, into another one or at the top

Put a folder, with everything in it, into another one or at the top  Refused for a folder that would end up inside itself.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetCollectionFolderParentOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    folder: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetCollectionFolderParentRequest
    SetCollectionFolderParentRequest: ...,
  } satisfies SetCollectionFolderParentOperationRequest;

  try {
    const data = await api.setCollectionFolderParent(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **folder** | `string` |  | [Defaults to `undefined`] |
| **SetCollectionFolderParentRequest** | [SetCollectionFolderParentRequest](SetCollectionFolderParentRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setDeckAdvisorSettings

> any setDeckAdvisorSettings(deck, SetAdvisorSettingsRequest)

Replace this deck\&#39;s advisor settings

Replace this deck\&#39;s advisor settings  A theme id, a bucket id and an oracle id are the graph service\&#39;s vocabulary and it already reports what it cannot parse, so nothing here validates them. The only shapes checked are the pool query\&#39;s length, the curve\&#39;s and the number of directions.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetDeckAdvisorSettingsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetAdvisorSettingsRequest
    SetAdvisorSettingsRequest: ...,
  } satisfies SetDeckAdvisorSettingsRequest;

  try {
    const data = await api.setDeckAdvisorSettings(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **SetAdvisorSettingsRequest** | [SetAdvisorSettingsRequest](SetAdvisorSettingsRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setDeckBracket

> any setDeckBracket(deck, SetDeckBracketRequest)

Say which Commander bracket the deck is built to

Say which Commander bracket the deck is built to  Nothing is checked: the bracket is a claim its builder makes, and the client says where the claim and the cards disagree.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetDeckBracketOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetDeckBracketRequest
    SetDeckBracketRequest: ...,
  } satisfies SetDeckBracketOperationRequest;

  try {
    const data = await api.setDeckBracket(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **SetDeckBracketRequest** | [SetDeckBracketRequest](SetDeckBracketRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setDeckCheckpoint

> any setDeckCheckpoint(deck, change, SetDeckCheckpointRequest)

Name one of the deck\&#39;s Deck changes with a Deck checkpoint, or rename its

Name one of the deck\&#39;s Deck changes with a Deck checkpoint, or rename its Deck checkpoint  Only the owner names. A Deck change carries at most one Deck checkpoint, so naming a named one renames it.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetDeckCheckpointOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    change: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetDeckCheckpointRequest
    SetDeckCheckpointRequest: ...,
  } satisfies SetDeckCheckpointOperationRequest;

  try {
    const data = await api.setDeckCheckpoint(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **change** | `string` |  | [Defaults to `undefined`] |
| **SetDeckCheckpointRequest** | [SetDeckCheckpointRequest](SetDeckCheckpointRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setDeckColors

> any setDeckColors(deck, SetDeckColorsRequest)

Overrule which colours the deck may play

Overrule which colours the deck may play  &#x60;null&#x60; hands the decision back to the commander zone. This exists because there are commanders that grant the deck a colour outside their own identity, and the service has no business knowing which ones.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetDeckColorsOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetDeckColorsRequest
    SetDeckColorsRequest: ...,
  } satisfies SetDeckColorsOperationRequest;

  try {
    const data = await api.setDeckColors(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **SetDeckColorsRequest** | [SetDeckColorsRequest](SetDeckColorsRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setDeckFolder

> any setDeckFolder(deck, SetDeckFolderRequest)

File a deck into one of the account\&#39;s folders

File a deck into one of the account\&#39;s folders  &#x60;null&#x60; takes it off every shelf. Putting a deck away is this call with the archive, which is the folder [&#x60;crate::http::handler_frontend::folders&#x60;] hands out alongside the account\&#39;s own.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetDeckFolderOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetDeckFolderRequest
    SetDeckFolderRequest: ...,
  } satisfies SetDeckFolderOperationRequest;

  try {
    const data = await api.setDeckFolder(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **SetDeckFolderRequest** | [SetDeckFolderRequest](SetDeckFolderRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setDeckFolderParent

> any setDeckFolderParent(folder, SetDeckFolderParentRequest)

Put a folder, with everything in it, into another one or at the top

Put a folder, with everything in it, into another one or at the top  Refused for the archive on either side, and for a folder that would end up inside itself.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetDeckFolderParentOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    folder: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetDeckFolderParentRequest
    SetDeckFolderParentRequest: ...,
  } satisfies SetDeckFolderParentOperationRequest;

  try {
    const data = await api.setDeckFolderParent(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **folder** | `string` |  | [Defaults to `undefined`] |
| **SetDeckFolderParentRequest** | [SetDeckFolderParentRequest](SetDeckFolderParentRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setDeckRuleZero

> any setDeckRuleZero(deck, SetDeckRuleZeroRequest)

Record the house rules the deck is played under, colours included

Record the house rules the deck is played under, colours included  Beyond a deck size that would hold no cards, nothing is checked: what a table agreed to is a claim its builder makes, and the client says where the claim and the cards disagree.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetDeckRuleZeroOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetDeckRuleZeroRequest
    SetDeckRuleZeroRequest: ...,
  } satisfies SetDeckRuleZeroOperationRequest;

  try {
    const data = await api.setDeckRuleZero(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **SetDeckRuleZeroRequest** | [SetDeckRuleZeroRequest](SetDeckRuleZeroRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setDefaultPrintingOrder

> any setDefaultPrintingOrder(SetDefaultPrintingOrderRequest)

Change the logged-in account\&#39;s Default printing order

Change the logged-in account\&#39;s Default printing order  Deck entries and collection entries added before keep their printing.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetDefaultPrintingOrderOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // SetDefaultPrintingOrderRequest
    SetDefaultPrintingOrderRequest: ...,
  } satisfies SetDefaultPrintingOrderOperationRequest;

  try {
    const data = await api.setDefaultPrintingOrder(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **SetDefaultPrintingOrderRequest** | [SetDefaultPrintingOrderRequest](SetDefaultPrintingOrderRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setMpcfillFavoriteDrives

> any setMpcfillFavoriteDrives(SetMpcFillFavoriteDrivesRequest)

Set the starred drives, first one first

Set the starred drives, first one first

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetMpcfillFavoriteDrivesRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // SetMpcFillFavoriteDrivesRequest
    SetMpcFillFavoriteDrivesRequest: ...,
  } satisfies SetMpcfillFavoriteDrivesRequest;

  try {
    const data = await api.setMpcfillFavoriteDrives(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **SetMpcFillFavoriteDrivesRequest** | [SetMpcFillFavoriteDrivesRequest](SetMpcFillFavoriteDrivesRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setMyTournamentListSharing

> FormErrorResponseForSetListSharingErrors setMyTournamentListSharing(tournament, SetListSharingRequest)

Choose whether others may see the logged-in Account\&#39;s list once the

Choose whether others may see the logged-in Account\&#39;s list once the Tournament is Finished  The Participant\&#39;s own choice, open until the Tournament is Finished or Cancelled; from then on it is refused.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetMyTournamentListSharingRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetListSharingRequest
    SetListSharingRequest: ...,
  } satisfies SetMyTournamentListSharingRequest;

  try {
    const data = await api.setMyTournamentListSharing(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **SetListSharingRequest** | [SetListSharingRequest](SetListSharingRequest.md) |  | |

### Return type

[**FormErrorResponseForSetListSharingErrors**](FormErrorResponseForSetListSharingErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setPushSettings

> any setPushSettings(SetPushSettingsRequest)

Turn tournament pushes on or off for every device of the logged-in account

Turn tournament pushes on or off for every device of the logged-in account

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetPushSettingsOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // SetPushSettingsRequest
    SetPushSettingsRequest: ...,
  } satisfies SetPushSettingsOperationRequest;

  try {
    const data = await api.setPushSettings(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **SetPushSettingsRequest** | [SetPushSettingsRequest](SetPushSettingsRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setTournamentMatchResult

> FormErrorResponseForSetResultErrors setTournamentMatchResult(tournament, match, SetResultRequest)

Set or correct the Result of a Match, as an Organizer

Set or correct the Result of a Match, as an Organizer  Any time once its Round started, also after the Tournament is over; the standings follow, the pairings stay as they are. This is how an Organizer settles a disputed Result and reports for Guests and locked Accounts.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetTournamentMatchResultRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    match: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetResultRequest
    SetResultRequest: ...,
  } satisfies SetTournamentMatchResultRequest;

  try {
    const data = await api.setTournamentMatchResult(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **match** | `string` |  | [Defaults to `undefined`] |
| **SetResultRequest** | [SetResultRequest](SetResultRequest.md) |  | |

### Return type

[**FormErrorResponseForSetResultErrors**](FormErrorResponseForSetResultErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setTournamentParticipantCheckedIn

> FormErrorResponseForSetCheckedInErrors setTournamentParticipantCheckedIn(tournament, participant, SetCheckedInRequest)

Check a Participant in or out, as an Organizer

Check a Participant in or out, as an Organizer  Only in a Tournament that takes check-in, until it is over, and not for a Participant that dropped; once the first Round started, in only. Where a deck is required, an Account checks in only with a Registered deck, which keeps following its deck until the first Round starts. A Participant not checked in is left out of the pairing; changing the flag discards a previewed Round.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetTournamentParticipantCheckedInRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    participant: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetCheckedInRequest
    SetCheckedInRequest: ...,
  } satisfies SetTournamentParticipantCheckedInRequest;

  try {
    const data = await api.setTournamentParticipantCheckedIn(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **participant** | `string` |  | [Defaults to `undefined`] |
| **SetCheckedInRequest** | [SetCheckedInRequest](SetCheckedInRequest.md) |  | |

### Return type

[**FormErrorResponseForSetCheckedInErrors**](FormErrorResponseForSetCheckedInErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setTournamentParticipantPaid

> FormErrorResponseForSetPaidErrors setTournamentParticipantPaid(tournament, participant, SetPaidRequest)

Mark a Participant paid or unpaid, as an Organizer

Mark a Participant paid or unpaid, as an Organizer  Only in a Tournament with an entry fee, until it is over. An unpaid Participant is left out of the pairing; changing the flag discards a previewed Round.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetTournamentParticipantPaidRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    participant: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetPaidRequest
    SetPaidRequest: ...,
  } satisfies SetTournamentParticipantPaidRequest;

  try {
    const data = await api.setTournamentParticipantPaid(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **participant** | `string` |  | [Defaults to `undefined`] |
| **SetPaidRequest** | [SetPaidRequest](SetPaidRequest.md) |  | |

### Return type

[**FormErrorResponseForSetPaidErrors**](FormErrorResponseForSetPaidErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setTournamentRoundTimer

> SetTournamentRoundTimer200Response setTournamentRoundTimer(tournament, number, SetRoundTimerRequest)

Pause, resume, adjust or reset the round timer of a running Round, as an Organizer

Pause, resume, adjust or reset the round timer of a running Round, as an Organizer  Answers the timer afterwards; everybody following the Tournament hears of it.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetTournamentRoundTimerRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // number
    number: 56,
    // SetRoundTimerRequest
    SetRoundTimerRequest: ...,
  } satisfies SetTournamentRoundTimerRequest;

  try {
    const data = await api.setTournamentRoundTimer(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **number** | `number` |  | [Defaults to `undefined`] |
| **SetRoundTimerRequest** | [SetRoundTimerRequest](SetRoundTimerRequest.md) |  | |

### Return type

[**SetTournamentRoundTimer200Response**](SetTournamentRoundTimer200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setTournamentSwissRounds

> SetTournamentSwissRounds200Response setTournamentSwissRounds(tournament, SetSwissRoundsRequest)

Set how many Swiss Rounds are played, as an Organizer

Set how many Swiss Rounds are played, as an Organizer  At least as many as were paired. Set to the Rounds played once the last of them ended, the Tournament is Finished.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetTournamentSwissRoundsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetSwissRoundsRequest
    SetSwissRoundsRequest: ...,
  } satisfies SetTournamentSwissRoundsRequest;

  try {
    const data = await api.setTournamentSwissRounds(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **SetSwissRoundsRequest** | [SetSwissRoundsRequest](SetSwissRoundsRequest.md) |  | |

### Return type

[**SetTournamentSwissRounds200Response**](SetTournamentSwissRounds200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setVisibilityCollection

> any setVisibilityCollection(collection, SetCollectionVisibilityRequest)

Change who may see a collection

Change who may see a collection

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetVisibilityCollectionRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetCollectionVisibilityRequest
    SetCollectionVisibilityRequest: ...,
  } satisfies SetVisibilityCollectionRequest;

  try {
    const data = await api.setVisibilityCollection(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |
| **SetCollectionVisibilityRequest** | [SetCollectionVisibilityRequest](SetCollectionVisibilityRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## setVisibilityDeck

> any setVisibilityDeck(deck, SetDeckVisibilityRequest)

Change who may see a deck

Change who may see a deck

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SetVisibilityDeckRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SetDeckVisibilityRequest
    SetDeckVisibilityRequest: ...,
  } satisfies SetVisibilityDeckRequest;

  try {
    const data = await api.setVisibilityDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **SetDeckVisibilityRequest** | [SetDeckVisibilityRequest](SetDeckVisibilityRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## signUpForSharedTournament

> SignUpForSharedTournament200Response signUpForSharedTournament(token)

Sign the logged-in Account up for the Tournament a share link points at

Sign the logged-in Account up for the Tournament a share link points at  The way into an unlisted Tournament; refused like &#x60;sign_up_for_tournament&#x60;.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SignUpForSharedTournamentRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    token: token_example,
  } satisfies SignUpForSharedTournamentRequest;

  try {
    const data = await api.signUpForSharedTournament(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **token** | `string` |  | [Defaults to `undefined`] |

### Return type

[**SignUpForSharedTournament200Response**](SignUpForSharedTournament200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## signUpForTournament

> SignUpForSharedTournament200Response signUpForTournament(tournament)

Sign the logged-in Account up for a Tournament it sees by its id

Sign the logged-in Account up for a Tournament it sees by its id  Takes effect at once. Refused unless the Owner turned self sign-up on and the Tournament is in Registration, and once the participant limit is reached. An unlisted Tournament is signed up for through its share link, see &#x60;sign_up_for_shared_tournament&#x60;.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SignUpForTournamentRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies SignUpForTournamentRequest;

  try {
    const data = await api.signUpForTournament(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

[**SignUpForSharedTournament200Response**](SignUpForSharedTournament200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## signup

> Signup200Response signup(SignupRequest)

Sign up for a new account

Sign up for a new account  Reports a taken username back to the form — profiles are reachable by name, so that is public information anyway. Everything else answers &#x60;200&#x60; whether or not anything was created, so the response cannot be used to probe which email addresses are in use.  A link is only ever sent to the address stored on the account, never to the one in the request, so this endpoint cannot be used to mail a third party.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SignupOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // SignupRequest
    SignupRequest: ...,
  } satisfies SignupOperationRequest;

  try {
    const data = await api.signup(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **SignupRequest** | [SignupRequest](SignupRequest.md) |  | |

### Return type

[**Signup200Response**](Signup200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## splitCollectionEntry

> SplitCollectionEntryResponse splitCollectionEntry(collection, entry, SplitCollectionEntryRequest)

Move copies out of a stack into a new one

Move copies out of a stack into a new one  For the case where part of a stack is no longer interchangeable with the rest — one of four copies got played, or was sleeved as a foil by mistake.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SplitCollectionEntryOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    entry: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SplitCollectionEntryRequest
    SplitCollectionEntryRequest: ...,
  } satisfies SplitCollectionEntryOperationRequest;

  try {
    const data = await api.splitCollectionEntry(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |
| **entry** | `string` |  | [Defaults to `undefined`] |
| **SplitCollectionEntryRequest** | [SplitCollectionEntryRequest](SplitCollectionEntryRequest.md) |  | |

### Return type

[**SplitCollectionEntryResponse**](SplitCollectionEntryResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## starMpcfillImage

> MpcFillFavoriteResponse starMpcfillImage(StarMpcFillImageRequest)

Star an image for a face, or star it again as the newest

Star an image for a face, or star it again as the newest

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { StarMpcfillImageRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // StarMpcFillImageRequest
    StarMpcFillImageRequest: ...,
  } satisfies StarMpcfillImageRequest;

  try {
    const data = await api.starMpcfillImage(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **StarMpcFillImageRequest** | [StarMpcFillImageRequest](StarMpcFillImageRequest.md) |  | |

### Return type

[**MpcFillFavoriteResponse**](MpcFillFavoriteResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## startAddPasskey

> StartAddPasskeyResponse startAddPasskey()

Start registering another passkey for the logged-in account

Start registering another passkey for the logged-in account  This is how a second device is added. Unlike the invite flow it needs no token — proving the session is proof enough, and the account already exists.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { StartAddPasskeyRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.startAddPasskey();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**StartAddPasskeyResponse**](StartAddPasskeyResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## startDate

> DateSessionResponse startDate(commander, StartDateRequest)

Plan a deck\&#39;s themes on a date with its Commander

Plan a deck\&#39;s themes on a date with its Commander

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { StartDateOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    commander: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // StartDateRequest
    StartDateRequest: ...,
  } satisfies StartDateOperationRequest;

  try {
    const data = await api.startDate(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **commander** | `string` |  | [Defaults to `undefined`] |
| **StartDateRequest** | [StartDateRequest](StartDateRequest.md) |  | |

### Return type

[**DateSessionResponse**](DateSessionResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## startLogin

> StartLogin200Response startLogin(StartLoginRequest)

Start a passkey login for a given username

Start a passkey login for a given username  The account\&#39;s passkeys are sent as the credential allow-list.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { StartLoginOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // StartLoginRequest
    StartLoginRequest: ...,
  } satisfies StartLoginOperationRequest;

  try {
    const data = await api.startLogin(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **StartLoginRequest** | [StartLoginRequest](StartLoginRequest.md) |  | |

### Return type

[**StartLogin200Response**](StartLogin200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## startOidcLogin

> StartOidcLogin200Response startOidcLogin(StartOidcLoginRequest)

Start an OIDC login, for signing up and logging in alike

Start an OIDC login, for signing up and logging in alike  Answers the provider\&#39;s authorization url to send the browser to.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { StartOidcLoginOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // StartOidcLoginRequest
    StartOidcLoginRequest: ...,
  } satisfies StartOidcLoginOperationRequest;

  try {
    const data = await api.startOidcLogin(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **StartOidcLoginRequest** | [StartOidcLoginRequest](StartOidcLoginRequest.md) |  | |

### Return type

[**StartOidcLogin200Response**](StartOidcLogin200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## startRegistration

> StartRegistration200Response startRegistration(StartRegistrationRequest)

Start a passkey registration

Start a passkey registration

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { StartRegistrationOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // StartRegistrationRequest
    StartRegistrationRequest: ...,
  } satisfies StartRegistrationOperationRequest;

  try {
    const data = await api.startRegistration(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **StartRegistrationRequest** | [StartRegistrationRequest](StartRegistrationRequest.md) |  | |

### Return type

[**StartRegistration200Response**](StartRegistration200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## startTournamentRound

> FormErrorResponseForRoundErrors startTournamentRound(tournament, number)

Start a previewed Round, as an Organizer: from now on everybody sees it

Start a previewed Round, as an Organizer: from now on everybody sees it  Starting Round 1 closes Registration and settles the number of Swiss Rounds.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { StartTournamentRoundRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // number
    number: 56,
  } satisfies StartTournamentRoundRequest;

  try {
    const data = await api.startTournamentRound(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **number** | `number` |  | [Defaults to `undefined`] |

### Return type

[**FormErrorResponseForRoundErrors**](FormErrorResponseForRoundErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## subscribePushDevice

> FormErrorResponseForSubscribePushDeviceErrors subscribePushDevice(SubscribePushDeviceRequest)

Subscribe this device to the logged-in account\&#39;s pushes

Subscribe this device to the logged-in account\&#39;s pushes  A device subscribed for another account before gets this one\&#39;s pushes from now on.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SubscribePushDeviceOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // SubscribePushDeviceRequest
    SubscribePushDeviceRequest: ...,
  } satisfies SubscribePushDeviceOperationRequest;

  try {
    const data = await api.subscribePushDevice(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **SubscribePushDeviceRequest** | [SubscribePushDeviceRequest](SubscribePushDeviceRequest.md) |  | |

### Return type

[**FormErrorResponseForSubscribePushDeviceErrors**](FormErrorResponseForSubscribePushDeviceErrors.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## swapDeckCard

> DeckCardResponse swapDeckCard(deck, card, SwapDeckCardRequest)

Give up copies of a Deck entry for another card in the same zone

Give up copies of a Deck entry for another card in the same zone  Both halves happen in one transaction: the entry loses the copies, which removes it when none are left, and the incoming card joins an alike Deck entry or opens its own. A swap that cannot happen as a whole changes nothing. The answer is the Deck entry the incoming card sits in.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SwapDeckCardOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    card: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // SwapDeckCardRequest
    SwapDeckCardRequest: ...,
  } satisfies SwapDeckCardOperationRequest;

  try {
    const data = await api.swapDeckCard(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **card** | `string` |  | [Defaults to `undefined`] |
| **SwapDeckCardRequest** | [SwapDeckCardRequest](SwapDeckCardRequest.md) |  | |

### Return type

[**DeckCardResponse**](DeckCardResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## swipeCommander

> SwipeResponse swipeCommander(SwipeRequest)

Swipe on a Commander; a like is answered by the Commander

Swipe on a Commander; a like is answered by the Commander

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { SwipeCommanderRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // SwipeRequest
    SwipeRequest: ...,
  } satisfies SwipeCommanderRequest;

  try {
    const data = await api.swipeCommander(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **SwipeRequest** | [SwipeRequest](SwipeRequest.md) |  | |

### Return type

[**SwipeResponse**](SwipeResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## takeApartPhysicalDeck

> TakeApartPhysicalDeckResponse takeApartPhysicalDeck(deck, TakeApartPhysicalDeckRequest)

Take the Physical deck apart

Take the Physical deck apart  Real cards go back to the collection they came from; those without a usable origin (none recorded, or that collection is gone) go into &#x60;target&#x60;. Refused if a single real card has nowhere to go, and then nothing moves. Afterwards the deck has no Physical deck.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { TakeApartPhysicalDeckOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // TakeApartPhysicalDeckRequest
    TakeApartPhysicalDeckRequest: ...,
  } satisfies TakeApartPhysicalDeckOperationRequest;

  try {
    const data = await api.takeApartPhysicalDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **TakeApartPhysicalDeckRequest** | [TakeApartPhysicalDeckRequest](TakeApartPhysicalDeckRequest.md) |  | |

### Return type

[**TakeApartPhysicalDeckResponse**](TakeApartPhysicalDeckResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## takeBackTournamentRound

> EndTournamentRound200Response takeBackTournamentRound(tournament, number)

Take back the latest ended Round, as an Organizer: it runs again

Take back the latest ended Round, as an Organizer: it runs again  Only while no later Round started; a previewed next Round goes. Its Results stay. A Tournament its last Swiss Round finished is back in Swiss.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { TakeBackTournamentRoundRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // number
    number: 56,
  } satisfies TakeBackTournamentRoundRequest;

  try {
    const data = await api.takeBackTournamentRound(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **number** | `number` |  | [Defaults to `undefined`] |

### Return type

[**EndTournamentRound200Response**](EndTournamentRound200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## takeDeckCards

> any takeDeckCards(deck, TakeDeckCardsRequest)

Move copies out of a collection and into the Physical deck

Move copies out of a collection and into the Physical deck  Where they came from is written down with them, which is what makes taking the deck apart again possible. The first card creates the Physical deck.  The list leads: copies of another printing or finish than a line asks for do not change the line, they are a Deviation.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { TakeDeckCardsOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // TakeDeckCardsRequest
    TakeDeckCardsRequest: ...,
  } satisfies TakeDeckCardsOperationRequest;

  try {
    const data = await api.takeDeckCards(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **TakeDeckCardsRequest** | [TakeDeckCardsRequest](TakeDeckCardsRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## takeoverMatchLifeHistory

> SaveMatchLifeHistory200Response takeoverMatchLifeHistory(tournament, match, ClaimMatchLifeRequest)

Explicitly take over the confirmed latest saved state while online.

Explicitly take over the confirmed latest saved state while online.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { TakeoverMatchLifeHistoryRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    match: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // ClaimMatchLifeRequest
    ClaimMatchLifeRequest: ...,
  } satisfies TakeoverMatchLifeHistoryRequest;

  try {
    const data = await api.takeoverMatchLifeHistory(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **match** | `string` |  | [Defaults to `undefined`] |
| **ClaimMatchLifeRequest** | [ClaimMatchLifeRequest](ClaimMatchLifeRequest.md) |  | |

### Return type

[**SaveMatchLifeHistory200Response**](SaveMatchLifeHistory200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## unassignCollectionEntryTag

> any unassignCollectionEntryTag(collection, entry, tag)

Take a card-wide tag off a stack, see [&#x60;assign_collection_entry_tag&#x60;]

Take a card-wide tag off a stack, see [&#x60;assign_collection_entry_tag&#x60;]

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UnassignCollectionEntryTagRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    entry: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    tag: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies UnassignCollectionEntryTagRequest;

  try {
    const data = await api.unassignCollectionEntryTag(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |
| **entry** | `string` |  | [Defaults to `undefined`] |
| **tag** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## unassignDeckCardTag

> any unassignDeckCardTag(deck, card, tag)

Take a tag off a card

Take a tag off a card  An Editor only takes off tags local to this deck, as with putting one on.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UnassignDeckCardTagRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    card: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    tag: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies UnassignDeckCardTagRequest;

  try {
    const data = await api.unassignDeckCardTag(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **card** | `string` |  | [Defaults to `undefined`] |
| **tag** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## undoDeckChange

> DeckUndoResponse undoDeckChange(deck)

Take back the latest Deck change that is not undone yet

Take back the latest Deck change that is not undone yet  Only the owner undoes. Refused when only the deck\&#39;s first Deck change is left.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UndoDeckChangeRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies UndoDeckChangeRequest;

  try {
    const data = await api.undoDeckChange(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |

### Return type

[**DeckUndoResponse**](DeckUndoResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## unmatchDate

> DateResponse unmatchDate(commander)

End a match

End a match

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UnmatchDateRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    commander: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies UnmatchDateRequest;

  try {
    const data = await api.unmatchDate(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **commander** | `string` |  | [Defaults to `undefined`] |

### Return type

[**DateResponse**](DateResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## unstarMpcfillImage

> any unstarMpcfillImage(favorite)

Take the star off an image

Take the star off an image

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UnstarMpcfillImageRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    favorite: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies UnstarMpcfillImageRequest;

  try {
    const data = await api.unstarMpcfillImage(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **favorite** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## unsubscribePushDevice

> any unsubscribePushDevice(PushDeviceRequest)

Unsubscribe one of the logged-in account\&#39;s devices; a device that is none of its is left alone

Unsubscribe one of the logged-in account\&#39;s devices; a device that is none of its is left alone

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UnsubscribePushDeviceRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // PushDeviceRequest
    PushDeviceRequest: ...,
  } satisfies UnsubscribePushDeviceRequest;

  try {
    const data = await api.unsubscribePushDevice(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **PushDeviceRequest** | [PushDeviceRequest](PushDeviceRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateCollection

> any updateCollection(collection, UpdateCollectionRequest)



### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateCollectionOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // UpdateCollectionRequest
    UpdateCollectionRequest: ...,
  } satisfies UpdateCollectionOperationRequest;

  try {
    const data = await api.updateCollection(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |
| **UpdateCollectionRequest** | [UpdateCollectionRequest](UpdateCollectionRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateCollectionEntry

> CollectionEntryResponse updateCollectionEntry(collection, entry, UpdateCollectionEntryRequest)

Change a stack: its count, condition, finish, signature, price, date or printing

Change a stack: its count, condition, finish, signature, price, date or printing  Every field is optional; whatever is left out stays as it is.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateCollectionEntryOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    collection: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    entry: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // UpdateCollectionEntryRequest
    UpdateCollectionEntryRequest: ...,
  } satisfies UpdateCollectionEntryOperationRequest;

  try {
    const data = await api.updateCollectionEntry(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **collection** | `string` |  | [Defaults to `undefined`] |
| **entry** | `string` |  | [Defaults to `undefined`] |
| **UpdateCollectionEntryRequest** | [UpdateCollectionEntryRequest](UpdateCollectionEntryRequest.md) |  | |

### Return type

[**CollectionEntryResponse**](CollectionEntryResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateCollectionFolder

> any updateCollectionFolder(folder, UpdateCollectionFolderRequest)

Rename a folder

Rename a folder

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateCollectionFolderOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    folder: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // UpdateCollectionFolderRequest
    UpdateCollectionFolderRequest: ...,
  } satisfies UpdateCollectionFolderOperationRequest;

  try {
    const data = await api.updateCollectionFolder(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **folder** | `string` |  | [Defaults to `undefined`] |
| **UpdateCollectionFolderRequest** | [UpdateCollectionFolderRequest](UpdateCollectionFolderRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateDatingProfile

> DatingProfileResponse updateDatingProfile(DatingAnswers)

Answer the dating-profile questions

Answer the dating-profile questions

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateDatingProfileRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // DatingAnswers
    DatingAnswers: ...,
  } satisfies UpdateDatingProfileRequest;

  try {
    const data = await api.updateDatingProfile(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **DatingAnswers** | [DatingAnswers](DatingAnswers.md) |  | |

### Return type

[**DatingProfileResponse**](DatingProfileResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateDeck

> any updateDeck(deck, UpdateDeckRequest)

Rename a deck, change its description or the format it is built for

Rename a deck, change its description or the format it is built for

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateDeckOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // UpdateDeckRequest
    UpdateDeckRequest: ...,
  } satisfies UpdateDeckOperationRequest;

  try {
    const data = await api.updateDeck(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **UpdateDeckRequest** | [UpdateDeckRequest](UpdateDeckRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateDeckCard

> any updateDeckCard(deck, card, UpdateDeckCardRequest)

Change a Deck entry: its count, its zone or the print it sleeves

Change a Deck entry: its count, its zone or the print it sleeves  An entry made alike to another one merges into it, and a count of zero removes it.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateDeckCardOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    card: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // UpdateDeckCardRequest
    UpdateDeckCardRequest: ...,
  } satisfies UpdateDeckCardOperationRequest;

  try {
    const data = await api.updateDeckCard(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **card** | `string` |  | [Defaults to `undefined`] |
| **UpdateDeckCardRequest** | [UpdateDeckCardRequest](UpdateDeckCardRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateDeckFolder

> any updateDeckFolder(folder, UpdateDeckFolderRequest)

Rename a folder

Rename a folder  The archive is refused: it is called what the app calls it.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateDeckFolderOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    folder: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // UpdateDeckFolderRequest
    UpdateDeckFolderRequest: ...,
  } satisfies UpdateDeckFolderOperationRequest;

  try {
    const data = await api.updateDeckFolder(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **folder** | `string` |  | [Defaults to `undefined`] |
| **UpdateDeckFolderRequest** | [UpdateDeckFolderRequest](UpdateDeckFolderRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateDeckTag

> any updateDeckTag(deck, tag, UpdateDeckTagRequest)

Rename a tag, change its marker or move its scope

Rename a tag, change its marker or move its scope  An Editor only changes a tag local to this deck and keeps it there.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateDeckTagOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    deck: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    tag: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // UpdateDeckTagRequest
    UpdateDeckTagRequest: ...,
  } satisfies UpdateDeckTagOperationRequest;

  try {
    const data = await api.updateDeckTag(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **deck** | `string` |  | [Defaults to `undefined`] |
| **tag** | `string` |  | [Defaults to `undefined`] |
| **UpdateDeckTagRequest** | [UpdateDeckTagRequest](UpdateDeckTagRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateGlobalTag

> any updateGlobalTag(tag, UpdateGlobalTagRequest)

Rename a card-wide tag or change its marker

Rename a card-wide tag or change its marker

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateGlobalTagOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tag: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // UpdateGlobalTagRequest
    UpdateGlobalTagRequest: ...,
  } satisfies UpdateGlobalTagOperationRequest;

  try {
    const data = await api.updateGlobalTag(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tag** | `string` |  | [Defaults to `undefined`] |
| **UpdateGlobalTagRequest** | [UpdateGlobalTagRequest](UpdateGlobalTagRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateScannerSession

> any updateScannerSession(session, UpdateScannerSessionRequest)

Rename a session or change its marker and preferred collection

Rename a session or change its marker and preferred collection

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateScannerSessionOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    session: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // UpdateScannerSessionRequest
    UpdateScannerSessionRequest: ...,
  } satisfies UpdateScannerSessionOperationRequest;

  try {
    const data = await api.updateScannerSession(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **session** | `string` |  | [Defaults to `undefined`] |
| **UpdateScannerSessionRequest** | [UpdateScannerSessionRequest](UpdateScannerSessionRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateScannerSessionEntry

> ScannerSessionEntryResponse updateScannerSessionEntry(session, entry, UpdateScannerSessionEntryRequest)

Adjust count, finish, signed state, paid price or printing

Adjust count, finish, signed state, paid price or printing

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateScannerSessionEntryOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    session: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    entry: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // UpdateScannerSessionEntryRequest
    UpdateScannerSessionEntryRequest: ...,
  } satisfies UpdateScannerSessionEntryOperationRequest;

  try {
    const data = await api.updateScannerSessionEntry(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **session** | `string` |  | [Defaults to `undefined`] |
| **entry** | `string` |  | [Defaults to `undefined`] |
| **UpdateScannerSessionEntryRequest** | [UpdateScannerSessionEntryRequest](UpdateScannerSessionEntryRequest.md) |  | |

### Return type

[**ScannerSessionEntryResponse**](ScannerSessionEntryResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateTournament

> CreateTournament200Response updateTournament(tournament, TournamentSettingsRequest)

Replace a Tournament\&#39;s settings, as one of its Organizers

Replace a Tournament\&#39;s settings, as one of its Organizers  Table size, Ruleset and best-of stay as they are once the first Round started, the Top cut and its best-of once the Swiss Rounds are over. Settings that change which Participants are pairable throw a previewed Round away.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateTournamentRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // TournamentSettingsRequest
    TournamentSettingsRequest: ...,
  } satisfies UpdateTournamentRequest;

  try {
    const data = await api.updateTournament(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |
| **TournamentSettingsRequest** | [TournamentSettingsRequest](TournamentSettingsRequest.md) |  | |

### Return type

[**CreateTournament200Response**](CreateTournament200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateWatchList

> any updateWatchList(list, UpdateWatchListRequest)

Rename a watch list or change its marker

Rename a watch list or change its marker

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateWatchListOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    list: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // UpdateWatchListRequest
    UpdateWatchListRequest: ...,
  } satisfies UpdateWatchListOperationRequest;

  try {
    const data = await api.updateWatchList(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **list** | `string` |  | [Defaults to `undefined`] |
| **UpdateWatchListRequest** | [UpdateWatchListRequest](UpdateWatchListRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateWatchListEntry

> any updateWatchListEntry(list, entry, UpdateWatchListEntryRequest)

Change some of an entry\&#39;s fields, leaving the rest alone

Change some of an entry\&#39;s fields, leaving the rest alone

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateWatchListEntryOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    list: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // string
    entry: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
    // UpdateWatchListEntryRequest
    UpdateWatchListEntryRequest: ...,
  } satisfies UpdateWatchListEntryOperationRequest;

  try {
    const data = await api.updateWatchListEntry(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **list** | `string` |  | [Defaults to `undefined`] |
| **entry** | `string` |  | [Defaults to `undefined`] |
| **UpdateWatchListEntryRequest** | [UpdateWatchListEntryRequest](UpdateWatchListEntryRequest.md) |  | |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## withdrawTournamentHandover

> any withdrawTournamentHandover(tournament)

Withdraw the pending offer of a Tournament, as its Owner

Withdraw the pending offer of a Tournament, as its Owner

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { WithdrawTournamentHandoverRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies WithdrawTournamentHandoverRequest;

  try {
    const data = await api.withdrawTournamentHandover(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## withdrawTournamentSignUp

> any withdrawTournamentSignUp(tournament)

Withdraw the logged-in Account\&#39;s own sign-up

Withdraw the logged-in Account\&#39;s own sign-up  Only before the first Round starts; afterwards a Participant leaves by a Drop.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { WithdrawTournamentSignUpRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string
    tournament: 38400000-8cf0-11bd-b23e-10b96e4ef00d,
  } satisfies WithdrawTournamentSignUpRequest;

  try {
    const data = await api.withdrawTournamentSignUp(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **tournament** | `string` |  | [Defaults to `undefined`] |

### Return type

**any**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)

