import React from "react";
import { Link } from "@tanstack/react-router";
import {
    ArrowPathIcon,
    ArrowUpTrayIcon,
    BellIcon,
    BoltIcon,
    Cog6ToothIcon,
    DocumentTextIcon,
    FireIcon,
    MagnifyingGlassIcon,
    PhotoIcon,
    ShieldExclamationIcon,
    SignalSlashIcon,
    Squares2X2Icon,
    WrenchScrewdriverIcon,
    XMarkIcon,
    ChevronDownIcon,
    ClipboardDocumentListIcon,
    EllipsisHorizontalIcon,
    CalendarDaysIcon,
    PencilIcon,
    TrashIcon,
    HomeIcon,
    LightBulbIcon,
    SunIcon,
    UserCircleIcon,
    UsersIcon,
} from "@heroicons/react/20/solid";
import {
    Alert,
    AlertActions,
    AlertBody,
    AlertDescription,
    AlertTitle,
    Attachment,
    AttachmentAction,
    AttachmentActions,
    AttachmentContent,
    AttachmentDescription,
    AttachmentGroup,
    AttachmentMedia,
    AttachmentTitle,
    AttachmentTrigger,
    type AttachmentState,
    Avatar,
    AvatarButton,
    BackButton,
    Badge,
    BadgeButton,
    BrandSurface,
    Button,
    CardSkeleton,
    Checkbox,
    CheckboxField,
    CheckboxFilterTile,
    CheckboxGroup,
    CheckboxTile,
    CheckboxTileGroup,
    Code,
    Combobox,
    ComboboxDescription,
    ComboboxLabel,
    ComboboxOption,
    ConfirmDialog,
    ConsoleFrame,
    CopyButton,
    createColumnHelper,
    Cut,
    DataTable,
    Description,
    DescriptionDetails,
    DescriptionList,
    DescriptionTerm,
    Dialog,
    DialogActions,
    DialogBody,
    DialogDescription,
    DateInput,
    DateTimeInput,
    DialogTitle,
    Divider,
    Dropdown,
    DropdownButton,
    DropdownDescription,
    DropdownDivider,
    DropdownHeader,
    DropdownHeading,
    DropdownItem,
    DropdownLabel,
    DropdownMenu,
    DropdownSection,
    DropdownShortcut,
    EmptyState,
    ErrorMessage,
    Field,
    FieldGroup,
    Fieldset,
    FileInput,
    FilterBar,
    FilterBarControl,
    FilterBarSearch,
    FilterChip,
    FilterChipGroup,
    FilterTile,
    FilterTileGroup,
    Form,
    Heading,
    HeadingLayout,
    HorizontalField,
    HorizontalFieldDivider,
    InlineError,
    Input,
    InputGroup,
    Label,
    type Lang,
    LanguageSelect,
    Legend,
    LinkCard,
    List,
    ListActions,
    ListContent,
    ListDetail,
    ListRow,
    ListTitle,
    Listbox,
    ListboxDescription,
    ListboxLabel,
    ListboxOption,
    LocalTab,
    Meter,
    Navbar,
    NavbarDivider,
    NavbarItem,
    NavbarLabel,
    NavbarSection,
    NavbarSpacer,
    notify,
    Outlet,
    Pagination,
    PaginationGap,
    PaginationList,
    PaginationNext,
    PaginationPage,
    PaginationPrevious,
    Panel,
    PasswordStrength,
    PhoneInput,
    PrimaryButton,
    ProgressBar,
    Radio,
    RadioField,
    RadioGroup,
    RadioTile,
    RadioTileGroup,
    Readout,
    ReorderItem,
    ReorderList,
    RequiredLabel,
    Ring,
    ScrollFade,
    Segment,
    SegmentedControl,
    Select,
    Sidebar,
    SidebarBody,
    SidebarDivider,
    SidebarFooter,
    SidebarHeader,
    SidebarHeading,
    SidebarItem,
    SidebarLabel,
    SidebarLayout,
    SidebarSection,
    SidebarSpacer,
    Sheet,
    Skeleton,
    SkeletonText,
    Slider,
    Sparkline,
    StackedList,
    StackedListDescription,
    StackedListFlexRow,
    StackedListGridRow,
    StackedListItem,
    StackedListTitle,
    Stat,
    StatList,
    StatTile,
    StepBar,
    Strong,
    Subheading,
    Switch,
    SwitchField,
    Tab,
    TabBar,
    TabBarButton,
    TabBarGate,
    TabBarItem,
    TabItem,
    TabMenu,
    Table,
    TableBody,
    TableBodySkeleton,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    TabList,
    TabPanel,
    TabPanels,
    Tabs,
    Text,
    Textarea,
    TextLink,
    Tile,
    TimeInput,
    useDataTable,
    UserInfo,
} from "../lib/main.ts";

type Room = "living" | "kitchen" | "bedroom";

type Repeat = "once" | "daily" | "weekly" | "monthly";

type Notify = "silent" | "push" | "alarm";
type Mode = "off" | "auto" | "on";
type Item = { name: string; amount: string; done: boolean; due?: boolean };
const SUGGESTIONS = ["Milch", "Mehl", "Eier", "Butter", "Brot", "Bananen", "Kaffee"];

/**
 * One member of the demo household
 */
type Member = {
    /** The member's name */
    name: string;
    /** The initials on the avatar */
    initials: string;
    /** The member's role in the household */
    role: string;
    /** Open chores */
    chores: number;
};

const MEMBERS: Member[] = [
    { name: "Elizabeth Weir", initials: "EW", role: "Admin", chores: 2 },
    { name: "John Sheppard", initials: "JS", role: "Member", chores: 5 },
    { name: "Rodney McKay", initials: "RM", role: "Member", chores: 0 },
];

/**
 * One device of the demo house
 */
type Device = {
    /** The device's name */
    name: string;
    /** The room it is in */
    room: string;
    /** What it is */
    kind: string;
    /** Its battery in percent, `null` on mains */
    battery: number | null;
    /** Whether it answers */
    online: boolean;
};

const DEVICES: Device[] = [
    { name: "Deckenlicht", room: "Wohnzimmer", kind: "Light", battery: null, online: true },
    { name: "Stehlampe", room: "Wohnzimmer", kind: "Light", battery: null, online: true },
    { name: "Klima WZ1", room: "Wohnzimmer", kind: "Sensor", battery: 84, online: true },
    { name: "Thermostat", room: "Wohnzimmer", kind: "Heating", battery: 61, online: true },
    { name: "Arbeitslicht", room: "Küche", kind: "Light", battery: null, online: true },
    { name: "Kühlschrank", room: "Küche", kind: "Sensor", battery: 9, online: false },
    { name: "Rauchmelder", room: "Küche", kind: "Sensor", battery: 72, online: true },
    { name: "Nachtlicht", room: "Schlafzimmer", kind: "Light", battery: null, online: true },
    { name: "Fenster SZ", room: "Schlafzimmer", kind: "Sensor", battery: 12, online: true },
    { name: "Heizkörper SZ", room: "Schlafzimmer", kind: "Heating", battery: 55, online: false },
    { name: "Feuchte BD4", room: "Bad", kind: "Sensor", battery: 90, online: true },
];

const deviceColumn = createColumnHelper<Device>();

const DEVICE_COLUMNS = deviceColumn.columns([
    deviceColumn.accessor((device) => device.name, {
        id: "name",
        header: "Device",
        cell: (info) => <Strong>{info.getValue()}</Strong>,
        meta: { className: "max-w-48" },
    }),
    deviceColumn.accessor((device) => device.room, { id: "room", header: "Room" }),
    deviceColumn.accessor((device) => device.kind, { id: "kind", header: "Kind" }),
    deviceColumn.accessor((device) => device.battery ?? 101, {
        id: "battery",
        header: "Battery",
        cell: (info) =>
            info.getValue() > 100 ? (
                "Mains"
            ) : (
                <span
                    className={
                        info.getValue() < 15 ? "atlantis:text-atl-alert text-red-600 dark:text-red-400" : undefined
                    }
                >
                    {info.getValue()} %
                </span>
            ),
        meta: { className: "sm:text-right tabular-nums", headerClassName: "text-right" },
    }),
    deviceColumn.accessor((device) => (device.online ? "Online" : "Offline"), {
        id: "status",
        header: "Status",
        cell: (info) => <Badge color={info.getValue() === "Offline" ? "red" : "sky"}>{info.getValue()}</Badge>,
    }),
]);

/**
 * Attachments in every state, one of them uploading over and over
 */
function Attachments() {
    const [tick, setTick] = React.useState(0);
    const [files, setFiles] = React.useState<File[]>([]);
    React.useEffect(() => {
        const timer = setInterval(() => setTick((value) => (value >= 140 ? 0 : value + 4)), 250);
        return () => clearInterval(timer);
    }, []);
    const state: AttachmentState = tick < 100 ? "uploading" : tick < 124 ? "processing" : "done";
    const line =
        state === "uploading" ? `Uploading // ${tick} %` : state === "processing" ? "Processing" : "PDF · 2.4 MB";

    return (
        <div className={"flex flex-col gap-3"}>
            <Attachment state={"idle"} className={"w-full"}>
                <AttachmentTrigger
                    onSelectFiles={(picked) => setFiles((all) => [...all, ...picked])}
                    multiple={true}
                    aria-label={"Pick files"}
                />
                <AttachmentMedia>
                    <ArrowUpTrayIcon />
                </AttachmentMedia>
                <AttachmentContent>
                    <AttachmentTitle>Drop files or tap to pick</AttachmentTitle>
                    <AttachmentDescription>PDF or images</AttachmentDescription>
                </AttachmentContent>
            </Attachment>
            {files.map((file, index) => (
                <Attachment key={`${file.name}-${index}`} className={"w-full"}>
                    <AttachmentMedia>
                        <DocumentTextIcon />
                    </AttachmentMedia>
                    <AttachmentContent>
                        <AttachmentTitle>{file.name}</AttachmentTitle>
                        <AttachmentDescription>{Math.ceil(file.size / 1024)} KB</AttachmentDescription>
                    </AttachmentContent>
                    <AttachmentActions>
                        <AttachmentAction
                            aria-label={`Remove ${file.name}`}
                            onClick={() => setFiles((all) => all.filter((_, other) => other !== index))}
                        >
                            <XMarkIcon />
                        </AttachmentAction>
                    </AttachmentActions>
                </Attachment>
            ))}
            <Attachment state={state} className={"w-full"}>
                <AttachmentMedia progress={tick}>
                    <DocumentTextIcon />
                </AttachmentMedia>
                <AttachmentContent>
                    <AttachmentTitle>grundriss.pdf</AttachmentTitle>
                    <AttachmentDescription>{line}</AttachmentDescription>
                </AttachmentContent>
            </Attachment>
            <Attachment state={"error"} className={"w-full"}>
                <AttachmentMedia>
                    <DocumentTextIcon />
                </AttachmentMedia>
                <AttachmentContent>
                    <AttachmentTitle>handbuch-heizung.zip</AttachmentTitle>
                    <AttachmentDescription>Larger than 100 MB</AttachmentDescription>
                </AttachmentContent>
                <AttachmentActions>
                    <AttachmentAction aria-label={"Retry handbuch-heizung.zip"}>
                        <ArrowPathIcon />
                    </AttachmentAction>
                    <AttachmentAction aria-label={"Remove handbuch-heizung.zip"}>
                        <XMarkIcon />
                    </AttachmentAction>
                </AttachmentActions>
            </Attachment>
            <Attachment size={"lg"} className={"w-full"}>
                <AttachmentTrigger
                    onDownload={() => new Promise((resolve) => setTimeout(resolve, 1500))}
                    aria-label={"Download rechnung-11.pdf"}
                />
                <AttachmentMedia>
                    <DocumentTextIcon />
                </AttachmentMedia>
                <AttachmentContent>
                    <AttachmentTitle>rechnung-11.pdf</AttachmentTitle>
                    <AttachmentDescription>Tap to download</AttachmentDescription>
                </AttachmentContent>
            </Attachment>
            <Attachment className={"w-full"}>
                <AttachmentTrigger href={"/documents"} aria-label={"Open vertrag.pdf"} />
                <AttachmentMedia>
                    <DocumentTextIcon />
                </AttachmentMedia>
                <AttachmentContent>
                    <AttachmentTitle>vertrag.pdf</AttachmentTitle>
                    <AttachmentDescription>Opens a page of the app</AttachmentDescription>
                </AttachmentContent>
            </Attachment>
            <Attachment size={"sm"} disabled={true}>
                <AttachmentMedia>
                    <DocumentTextIcon />
                </AttachmentMedia>
                <AttachmentContent>
                    <AttachmentTitle>gesperrt.txt</AttachmentTitle>
                </AttachmentContent>
            </Attachment>
            <AttachmentGroup>
                {(["done", "uploading", "processing", "error", "done"] as const).map((each, index) => (
                    <Attachment key={index} state={each} orientation={"vertical"}>
                        <AttachmentMedia progress={each === "uploading" ? 65 : undefined}>
                            <PhotoIcon />
                        </AttachmentMedia>
                        <AttachmentContent>
                            <AttachmentTitle>balkon-{index + 1}.jpg</AttachmentTitle>
                            <AttachmentDescription>840 KB</AttachmentDescription>
                        </AttachmentContent>
                        <AttachmentActions>
                            <AttachmentAction aria-label={`Remove balkon-${index + 1}.jpg`}>
                                <XMarkIcon />
                            </AttachmentAction>
                        </AttachmentActions>
                    </Attachment>
                ))}
            </AttachmentGroup>
        </div>
    );
}

/**
 * The components that came from the Catalyst library: navigation, lists, progress and inputs
 */
function CatalystExtras() {
    const [page, setPage] = React.useState(2);
    const [local, setLocal] = React.useState<"rooms" | "devices">("rooms");
    const [chip, setChip] = React.useState("all");
    const [phone, setPhone] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [lang, setLang] = React.useState<Lang>("EN");
    const [tiles, setTiles] = React.useState({ lights: true, heating: false });
    const [progress, setProgress] = React.useState(35);

    return (
        <div className={"grid gap-4 lg:grid-cols-2"}>
            <Panel title={"Navbar"} className={"lg:col-span-2"}>
                <Navbar>
                    <NavbarItem href={"/"} current={true}>
                        <HomeIcon data-slot={"icon"} />
                        <NavbarLabel>Overview</NavbarLabel>
                    </NavbarItem>
                    <NavbarDivider />
                    <NavbarSection>
                        <NavbarItem href={"/lights"}>
                            <NavbarLabel>Lights</NavbarLabel>
                        </NavbarItem>
                        <NavbarItem href={"/power"}>
                            <NavbarLabel>Power</NavbarLabel>
                        </NavbarItem>
                    </NavbarSection>
                    <NavbarSpacer />
                    <NavbarSection>
                        <NavbarItem aria-label={"Search"} onClick={() => notify.info("Search opened")}>
                            <MagnifyingGlassIcon data-slot={"icon"} />
                        </NavbarItem>
                        <NavbarItem href={"/profile"}>
                            <Avatar initials={"EW"} square={true} />
                        </NavbarItem>
                    </NavbarSection>
                </Navbar>
            </Panel>

            <Panel title={"Tab menu"}>
                <div className={"flex flex-col gap-4"}>
                    <TabMenu>
                        <Tab href={"/"}>Overview</Tab>
                        <Tab href={"/lights"}>Lights</Tab>
                        <Tab href={"/power"}>Power</Tab>
                    </TabMenu>
                    <TabMenu>
                        <LocalTab active={local === "rooms"} onClick={() => setLocal("rooms")}>
                            Rooms
                        </LocalTab>
                        <LocalTab active={local === "devices"} onClick={() => setLocal("devices")}>
                            Devices
                        </LocalTab>
                    </TabMenu>
                    <Text>
                        Local tab: <Strong>{local}</Strong>
                    </Text>
                </div>
            </Panel>

            <Panel title={"Pagination"}>
                <Pagination>
                    <PaginationPrevious disabled={page === 1} onClick={() => setPage(page - 1)} />
                    <PaginationList>
                        {[1, 2, 3].map((each) => (
                            <PaginationPage key={each} current={each === page} onClick={() => setPage(each)}>
                                {each}
                            </PaginationPage>
                        ))}
                        <PaginationGap />
                        <PaginationPage current={page === 9} onClick={() => setPage(9)}>
                            9
                        </PaginationPage>
                    </PaginationList>
                    <PaginationNext disabled={page === 9} onClick={() => setPage(page + 1)} />
                </Pagination>
            </Panel>

            <Panel title={"Stacked list"}>
                <StackedList>
                    {MEMBERS.map((member) => (
                        <StackedListFlexRow key={member.initials}>
                            <StackedListItem>
                                <StackedListTitle>{member.name}</StackedListTitle>
                                <StackedListDescription>{member.role}</StackedListDescription>
                            </StackedListItem>
                            <Badge color={member.chores > 3 ? "red" : "zinc"}>{member.chores} chores</Badge>
                        </StackedListFlexRow>
                    ))}
                    <StackedListGridRow grid_cols={"grid-cols-3"}>
                        <StackedListTitle>Grid row</StackedListTitle>
                        <StackedListDescription>second column</StackedListDescription>
                        <StackedListDescription>third column</StackedListDescription>
                    </StackedListGridRow>
                </StackedList>
            </Panel>

            <Panel title={"Progress"}>
                <div className={"flex flex-col gap-5"}>
                    <ProgressBar progress={progress} />
                    <div className={"flex gap-2"}>
                        <Button outline={true} onClick={() => setProgress(Math.max(0, progress - 15))}>
                            Less
                        </Button>
                        <Button outline={true} onClick={() => setProgress(Math.min(100, progress + 15))}>
                            More
                        </Button>
                    </div>
                    <StepBar
                        steps={[
                            { label: "Account", description: "Name and mail", state: "finished" },
                            { label: "Household", state: "active" },
                            { label: "Devices", state: "pending" },
                            { label: "Gateway", state: "error" },
                        ]}
                    />
                </div>
            </Panel>

            <Panel title={"Filter bar"} className={"lg:col-span-2"}>
                <FilterBar>
                    <FilterBarSearch>
                        <InputGroup>
                            <MagnifyingGlassIcon data-slot={"icon"} />
                            <Input placeholder={"Search devices"} aria-label={"Search devices"} />
                        </InputGroup>
                    </FilterBarSearch>
                    <FilterBarControl>
                        <Select aria-label={"Room"} defaultValue={"all"}>
                            <option value={"all"}>All rooms</option>
                            <option value={"living"}>Living room</option>
                            <option value={"kitchen"}>Kitchen</option>
                        </Select>
                    </FilterBarControl>
                </FilterBar>
                <FilterChipGroup className={"mt-4"}>
                    <FilterChip
                        active={chip === "all"}
                        label={"All"}
                        count={11}
                        icon={<Squares2X2Icon />}
                        onClick={() => setChip("all")}
                    />
                    <FilterChip
                        active={chip === "lights"}
                        label={"Lights"}
                        count={4}
                        icon={<LightBulbIcon />}
                        onClick={() => setChip("lights")}
                    />
                    <FilterChip
                        active={chip === "offline"}
                        label={"Offline"}
                        count={2}
                        onClick={() => setChip("offline")}
                    />
                </FilterChipGroup>
            </Panel>

            <Panel title={"Stats"} className={"lg:col-span-2"}>
                <StatList>
                    <Stat label={"Devices"} value={11} sub={"2 offline"} />
                    <Stat label={"Rooms"} value={4} />
                    <Stat label={"Power"} value={"412"} unit={"W"} change={"+12 / 1 h"} trend={"up"} />
                </StatList>
                <div className={"mt-4 grid gap-3 sm:grid-cols-3"}>
                    <StatTile icon={<UsersIcon data-slot={"icon"} />} label={"Members"} value={3} />
                    <StatTile icon={<LightBulbIcon data-slot={"icon"} />} label={"Lights on"} value={4} sub={"/ 6"} />
                    <StatTile icon={<FireIcon data-slot={"icon"} />} label={"Heating"} value={"21.5 °C"} />
                </div>
            </Panel>

            <Panel title={"More inputs"}>
                <FieldGroup>
                    <HorizontalField>
                        <RequiredLabel>Household name</RequiredLabel>
                        <Input defaultValue={"Atlantis Expedition"} />
                    </HorizontalField>
                    <HorizontalFieldDivider />
                    <HorizontalField>
                        <Label>Phone</Label>
                        <PhoneInput value={phone} onChange={setPhone} defaultCountry={"DE"} />
                    </HorizontalField>
                    <HorizontalFieldDivider />
                    <HorizontalField>
                        <Label>Floor plan</Label>
                        <FileInput />
                    </HorizontalField>
                    <Field>
                        <Label>Password</Label>
                        <Input
                            type={"password"}
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                        />
                        <PasswordStrength password={password} />
                    </Field>
                    <Field>
                        <Label>Language</Label>
                        <LanguageSelect lang={lang} setLang={setLang} />
                    </Field>
                </FieldGroup>
            </Panel>

            <Panel title={"Tiles and copy"}>
                <CheckboxTileGroup>
                    <CheckboxTile
                        checked={tiles.lights}
                        onChange={(lights) => setTiles((all) => ({ ...all, lights }))}
                        icon={<LightBulbIcon />}
                        label={"Lights"}
                    />
                    <CheckboxTile
                        checked={tiles.heating}
                        onChange={(heating) => setTiles((all) => ({ ...all, heating }))}
                        icon={<FireIcon />}
                        label={"Heating"}
                    />
                    <CheckboxTile checked={false} onChange={() => {}} label={"Shutters"} disabled={true} />
                </CheckboxTileGroup>
                <Divider className={"my-4"} />
                <div className={"flex items-center gap-3"}>
                    <Code>gw-7f3a-29c1</Code>
                    <CopyButton value={"gw-7f3a-29c1"} label={"Copy gateway id"} />
                    <CopyButton value={"gw-7f3a-29c1"} size={"sm"} />
                </div>
                <Divider className={"my-4"} />
                <UserInfo displayName={"Elizabeth Weir"} mail={"weir@atlantis.example"} />
            </Panel>

            <Panel title={"Surfaces"} className={"lg:col-span-2"}>
                <div className={"grid gap-4 sm:grid-cols-2"}>
                    <BrandSurface className={"p-6"}>
                        <Subheading>Brand surface</Subheading>
                        <Text>The app's brand behind a welcome text.</Text>
                    </BrandSurface>
                    <ScrollFade className={"h-32"}>
                        <div className={"flex w-max gap-3"}>
                            {DEVICES.map((device) => (
                                <Badge key={device.name}>{device.name}</Badge>
                            ))}
                        </div>
                    </ScrollFade>
                    <Cut
                        line={"bg-zinc-300 dark:bg-zinc-700 atlantis:bg-atl-edge"}
                        fill={"bg-white dark:bg-zinc-900 atlantis:bg-atl-panel"}
                        innerClassName={"p-4"}
                    >
                        <Text>A cut: the chamfered corner of the console look.</Text>
                    </Cut>
                    <ConsoleFrame title={"2563_25"} left={"Frame"} right={"Atlantis"} footer={"Console"}>
                        <div className={"p-4"}>
                            <Text>A console frame, the shell of the Atlantis layouts.</Text>
                        </div>
                    </ConsoleFrame>
                </div>
            </Panel>
        </div>
    );
}

/**
 * Every component of the library on one page
 */
export default function Showcase() {
    const [dialog, setDialog] = React.useState(false);
    const [alertOpen, setAlertOpen] = React.useState(false);
    const [lights, setLights] = React.useState(true);
    const [heating, setHeating] = React.useState(false);
    const [room, setRoom] = React.useState<Room>("living");
    const [loading, setLoading] = React.useState(false);
    const [more, setMore] = React.useState(false);
    const [repeat, setRepeat] = React.useState<Repeat>("weekly");
    const [notifyBy, setNotifyBy] = React.useState<Notify>("push");
    const [dimmer, setDimmer] = React.useState(60);
    const [target, setTarget] = React.useState(21.5);
    const [mode, setMode] = React.useState<Mode>("auto");
    const [order, setOrder] = React.useState<"asc" | "desc">("asc");
    const members = [...MEMBERS].sort((a, b) =>
        order === "asc" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name),
    );
    const [items, setItems] = React.useState<Item[]>([
        { name: "Milch", amount: "2 l", done: false },
        { name: "Eier", amount: "10 Stück", done: true },
        { name: "Kaffee", amount: "500 g", done: false, due: true },
    ]);
    const [chores, setChores] = React.useState(["Fenster putzen", "Müll rausbringen", "Pflanzen gießen"]);
    const [pick, setPick] = React.useState<string | null>(null);
    const [alerts, setAlerts] = React.useState({ due: true, done: false });
    const [confirm, setConfirm] = React.useState(false);
    const [submitted, setSubmitted] = React.useState("");
    const [devicePage, setDevicePage] = React.useState(0);
    const [deviceSearch, setDeviceSearch] = React.useState("");
    const needle = deviceSearch.trim().toLowerCase();
    const foundDevices = React.useMemo(
        () =>
            DEVICES.filter((device) =>
                [device.name, device.room, device.kind].some((each) => each.toLowerCase().includes(needle)),
            ),
        [needle],
    );
    const devices = useDataTable({
        data: foundDevices,
        columns: DEVICE_COLUMNS,
        initialSorting: [{ id: "name", desc: false }],
        groupBy: ["room"],
        pageIndex: devicePage,
        onPageChange: setDevicePage,
        pageSize: 5,
    });
    const [kind, setKind] = React.useState("all");
    const [shown, setShown] = React.useState({ lights: true, sensors: false, heating: false });

    return (
        <SidebarLayout
            title={"2563_25 // 14:02:11"}
            left={"Atlantis // Stadtübersicht"}
            right={"Qualität: L M H // Aktuell: Hoch"}
            footer={
                <span className={"atlantis:text-atl-mute px-2 text-xs/6 text-zinc-500 dark:text-zinc-400"}>
                    Record Enhance Track motion
                </span>
            }
            tabBar={
                <TabBar>
                    <TabBarItem href={"/"} exact={true} icon={<HomeIcon data-slot={"icon"} />}>
                        Overview
                    </TabBarItem>
                    <TabBarItem href={"/lights"} icon={<LightBulbIcon data-slot={"icon"} />}>
                        Lights
                    </TabBarItem>
                    <TabBarGate href={"/voice"}>Speak</TabBarGate>
                    <TabBarItem href={"/power"} icon={<BoltIcon data-slot={"icon"} />}>
                        Power
                    </TabBarItem>
                    <TabBarButton
                        onClick={() => setMore(true)}
                        current={more}
                        icon={<EllipsisHorizontalIcon data-slot={"icon"} />}
                    >
                        More
                    </TabBarButton>
                </TabBar>
            }
            navbar={
                <span
                    className={
                        "atlantis:font-atl-display atlantis:text-[0.625rem] atlantis:font-normal atlantis:tracking-[0.22em] atlantis:text-atl-ink atlantis:uppercase text-sm/6 font-semibold text-zinc-950 dark:text-white"
                    }
                >
                    Atlantis
                </span>
            }
            sidebar={
                <Sidebar>
                    <SidebarHeader>
                        <Link
                            to={"/"}
                            activeOptions={{ exact: true }}
                            className={
                                "atlantis:font-atl-display atlantis:text-[0.625rem] atlantis:font-normal atlantis:tracking-[0.2em] atlantis:text-atl-ink atlantis:uppercase flex items-center gap-3 text-sm/6 font-semibold text-zinc-950 dark:text-white"
                            }
                        >
                            <Ring chevrons={9} className={"size-9"} />
                            Atlantis
                        </Link>
                    </SidebarHeader>
                    <SidebarBody>
                        <SidebarSection>
                            <SidebarItem href={"/"} activeOptions={{ exact: true }}>
                                <HomeIcon data-slot={"icon"} />
                                <SidebarLabel>Overview</SidebarLabel>
                            </SidebarItem>
                            <SidebarItem href={"/lights"}>
                                <LightBulbIcon data-slot={"icon"} />
                                <SidebarLabel>Lights</SidebarLabel>
                            </SidebarItem>
                        </SidebarSection>
                        <SidebarDivider />
                        <SidebarSection>
                            <SidebarHeading>Energy</SidebarHeading>
                            <SidebarItem href={"/power"}>
                                <BoltIcon data-slot={"icon"} />
                                <SidebarLabel>Power</SidebarLabel>
                            </SidebarItem>
                            <SidebarItem onClick={() => notify.info("A sidebar item can be a button too")}>
                                <BellIcon data-slot={"icon"} />
                                <SidebarLabel>Notify</SidebarLabel>
                            </SidebarItem>
                        </SidebarSection>
                        <SidebarSpacer />
                    </SidebarBody>
                    <SidebarFooter>
                        <SidebarItem href={"/profile"}>
                            <UserCircleIcon data-slot={"icon"} />
                            <SidebarLabel>Profile</SidebarLabel>
                        </SidebarItem>
                    </SidebarFooter>
                </Sidebar>
            }
        >
            <HeadingLayout
                heading={"Control room"}
                headingDescription={"Every component of the library on one page."}
                headingChildren={
                    <>
                        <BackButton href={"/"}>Back</BackButton>
                        <PrimaryButton onClick={() => setDialog(true)}>Open dialog</PrimaryButton>
                    </>
                }
            >
                <div className={"grid gap-3 sm:grid-cols-3"}>
                    <Readout label={"Ortszeit // Lantea"} value={"14:02"} sub={"Sa 29.11."} />
                    <Readout
                        label={"Wohnzimmer // WZ1"}
                        value={"21.4"}
                        unit={"°C"}
                        change={"+0.4 / 1 h"}
                        trend={"up"}
                        sub={"42 % Feuchte"}
                    >
                        <Sparkline
                            values={[19.8, 20.1, 20.0, 20.4, 20.9, null, 21.0, 21.2, 21.4]}
                            aria-label={"Temperatur der letzten 24 h, 19.8 bis 21.4 °C"}
                        />
                    </Readout>
                    <Readout
                        label={"Bad // BD4"}
                        value={"68"}
                        unit={"%"}
                        change={"+9 / 1 h"}
                        trend={"up"}
                        sub={"Feuchte zu hoch"}
                        alert={true}
                    >
                        <Sparkline
                            values={[52, 54, 53, 55, 58, 63, 66, 68]}
                            min={40}
                            max={80}
                            bands={[
                                { from: 60, to: 65, tone: "warm" },
                                { from: 65, tone: "alert" },
                            ]}
                            aria-label={"Feuchte der letzten 24 h, 52 bis 68 %, über der Warnschwelle 60 %"}
                        />
                    </Readout>
                </div>

                <Panel title={"Sensoren"}>
                    <div className={"grid grid-cols-2 gap-4 sm:grid-cols-4"}>
                        <Stat label={"Außen"} value={"4.2"} unit={"°C"} change={"-1.1 / 3 h"} trend={"down"} />
                        <Stat label={"CO₂ // WZ1"} value={"820"} unit={"ppm"} change={"±0"} trend={"flat"} />
                        <Stat label={"Strom"} value={"412"} unit={"W"} sub={"Heute 3.1 kWh"} />
                        <Stat label={"Kühlschrank"} value={"--"} sub={"Offline seit 13:40"} alert={true} />
                    </div>
                </Panel>

                <div className={"flex flex-col gap-1"}>
                    <Heading>Sensor-Scan</Heading>
                    <Subheading>Tiles, 3-09</Subheading>
                </div>
                <Divider />

                <div className={"grid gap-1.5 sm:grid-cols-3"}>
                    <Tile title={"Müll rausbringen"} tag={"Heute 19:00"} alert={true}>
                        Restmüll
                    </Tile>
                    <Tile title={"Filter wechseln"} tag={"Fr"}>
                        Lüftung Küche
                    </Tile>
                    <Tile title={"Pflanzen gießen"} tag={"So"}>
                        Balkon
                    </Tile>
                </div>

                <div className={"grid gap-4 lg:grid-cols-2"}>
                    <Panel title={"Buttons"} lit={true}>
                        <div className={"flex flex-wrap gap-2"}>
                            <PrimaryButton>Primary</PrimaryButton>
                            <Button color={"zinc"}>Solid zinc</Button>
                            <Button outline={true}>Outline</Button>
                            <Button plain={true}>Plain</Button>
                            <Button color={"red"}>Danger</Button>
                            <PrimaryButton disabled={true}>Disabled</PrimaryButton>
                            <Button
                                outline={true}
                                loading={loading}
                                onClick={() => {
                                    setLoading(true);
                                    setTimeout(() => setLoading(false), 2000);
                                }}
                            >
                                <SunIcon data-slot={"icon"} />
                                Loading
                            </Button>
                            <Button href={"/lights"} outline={true}>
                                As link
                            </Button>
                        </div>
                    </Panel>

                    <Panel
                        title={"Status"}
                        actions={
                            <BadgeButton color={"lime"} onClick={() => notify.success("Live data is on")}>
                                Live
                            </BadgeButton>
                        }
                    >
                        <div className={"flex flex-wrap gap-1.5"}>
                            <Badge>WZ1 21.4</Badge>
                            <Badge color={"sky"}>KU2 20.1</Badge>
                            <Badge color={"amber"}>Licht 80 %</Badge>
                            <Badge color={"red"}>Offline</Badge>
                            <Badge color={"zinc"}>Unbekannt</Badge>
                            <BadgeButton href={"/devices"} color={"blue"}>
                                Devices
                            </BadgeButton>
                        </div>
                        <div className={"mt-4 flex items-center gap-4"}>
                            <Ring className={"size-16"} />
                            <Ring chevrons={4} className={"size-16"} />
                            <Ring chevrons={9} spinning={true} className={"size-16"} />
                            <Meter value={60} vertical={true} segments={12} aria-label={"Power"} />
                        </div>
                        <Text className={"mt-3"}>
                            The <Strong>gate</Strong>: chevrons light up one by one.
                        </Text>
                        <Meter className={"mt-3"} value={70} aria-label={"Signal"} />
                    </Panel>

                    <Panel title={"Form"}>
                        <Fieldset>
                            <Legend>Room</Legend>
                            <Text>Settings of one room.</Text>
                            <FieldGroup>
                                <Field>
                                    <Label>Name</Label>
                                    <Input placeholder={"Living room"} />
                                    <Description>Shown on the dashboard.</Description>
                                </Field>
                                <Field>
                                    <Label>Target temperature</Label>
                                    <Input type={"number"} invalid={true} defaultValue={42} />
                                    <ErrorMessage>Must be between 5 and 30 °C.</ErrorMessage>
                                </Field>
                                <Field>
                                    <Label>Room</Label>
                                    <Listbox value={room} onChange={setRoom}>
                                        <ListboxOption value={"living"}>
                                            <HomeIcon data-slot={"icon"} />
                                            <ListboxLabel>Living room</ListboxLabel>
                                            <ListboxDescription>Ground floor</ListboxDescription>
                                        </ListboxOption>
                                        <ListboxOption value={"kitchen"}>
                                            <ListboxLabel>Kitchen</ListboxLabel>
                                        </ListboxOption>
                                        <ListboxOption value={"bedroom"}>
                                            <ListboxLabel>Bedroom</ListboxLabel>
                                            <ListboxDescription>First floor</ListboxDescription>
                                        </ListboxOption>
                                    </Listbox>
                                </Field>
                                <Field>
                                    <Label>Floor</Label>
                                    <Select defaultValue={"ground"}>
                                        <option value={"ground"}>Ground floor</option>
                                        <option value={"first"}>First floor</option>
                                    </Select>
                                </Field>
                            </FieldGroup>
                        </Fieldset>
                    </Panel>

                    <Panel title={"Reminders"}>
                        <Fieldset>
                            <Legend>Water the plants</Legend>
                            <FieldGroup>
                                <Field>
                                    <Label>Due</Label>
                                    <DateTimeInput defaultValue={"2026-12-01T08:30"} />
                                </Field>
                                <div className={"grid grid-cols-2 gap-3"}>
                                    <Field>
                                        <Label>Date</Label>
                                        <DateInput defaultValue={"2026-12-01"} />
                                    </Field>
                                    <Field>
                                        <Label>Time</Label>
                                        <TimeInput invalid={true} defaultValue={"25:00"} />
                                    </Field>
                                </div>
                                <Field>
                                    <Label>Repeat</Label>
                                    <RadioTileGroup value={repeat} onChange={setRepeat} className={"mt-2"}>
                                        <RadioTile value={"once"} icon={<BellIcon />} label={"Once"} />
                                        <RadioTile value={"daily"} icon={<SunIcon />} label={"Daily"} />
                                        <RadioTile value={"weekly"} icon={<CalendarDaysIcon />} label={"Weekly"} />
                                        <RadioTile value={"monthly"} label={"Monthly"} disabled={true} />
                                    </RadioTileGroup>
                                </Field>
                                <RadioGroup value={notifyBy} onChange={setNotifyBy} aria-label={"Notify"}>
                                    <RadioField>
                                        <Radio value={"silent"} />
                                        <Label>Silent</Label>
                                    </RadioField>
                                    <RadioField>
                                        <Radio value={"push"} />
                                        <Label>Push</Label>
                                        <Description>A notification on every phone.</Description>
                                    </RadioField>
                                    <RadioField disabled={true}>
                                        <Radio value={"alarm"} />
                                        <Label>Alarm</Label>
                                        <Description>No speaker is connected.</Description>
                                    </RadioField>
                                </RadioGroup>
                            </FieldGroup>
                        </Fieldset>
                    </Panel>

                    <Panel title={"Switches"}>
                        <div className={"flex flex-col gap-5"}>
                            <SwitchField>
                                <Label>Lights</Label>
                                <Description>All lights of the living room.</Description>
                                <Switch checked={lights} onChange={setLights} />
                            </SwitchField>
                            <SwitchField>
                                <Label>Heating</Label>
                                <Switch checked={heating} onChange={setHeating} />
                            </SwitchField>
                            <SwitchField disabled={true}>
                                <Label>Shutters</Label>
                                <Description>The controller is offline.</Description>
                                <Switch checked={false} />
                            </SwitchField>
                        </div>
                        <Divider className={"my-4"} soft={true} />
                        <InlineError>The gateway did not answer.</InlineError>
                    </Panel>

                    <Panel title={"Control"}>
                        <FieldGroup>
                            <Field>
                                <Label>Dimmer {dimmer} %</Label>
                                <Slider value={dimmer} onChange={setDimmer} aria-valuetext={`${dimmer} %`} />
                            </Field>
                            <Field>
                                <Label>Thermostat {target.toFixed(1)} °C</Label>
                                <Slider
                                    value={target}
                                    onChange={setTarget}
                                    min={5}
                                    max={30}
                                    step={0.5}
                                    segments={25}
                                    aria-valuetext={`${target.toFixed(1)} °C`}
                                />
                            </Field>
                            <Field disabled={true}>
                                <Label>Shutters</Label>
                                <Slider defaultValue={30} />
                            </Field>
                            <Field>
                                <Label>Heating</Label>
                                <SegmentedControl value={mode} onChange={setMode}>
                                    <Segment value={"off"}>Aus</Segment>
                                    <Segment value={"auto"}>Auto</Segment>
                                    <Segment value={"on"}>An</Segment>
                                </SegmentedControl>
                            </Field>
                            <Field>
                                <Label>Ventilation</Label>
                                <SegmentedControl defaultValue={"low"} disabled={true}>
                                    <Segment value={"low"}>Low</Segment>
                                    <Segment value={"high"}>High</Segment>
                                </SegmentedControl>
                            </Field>
                        </FieldGroup>
                    </Panel>

                    <Panel
                        title={"Profile"}
                        actions={<AvatarButton initials={"EW"} alt={"Elizabeth Weir"} className={"size-8"} />}
                    >
                        <div className={"mb-4 flex items-center gap-3"}>
                            <Avatar initials={"EW"} alt={"Elizabeth Weir"} className={"size-14"} />
                            <Avatar initials={"JS"} square={true} className={"size-10"} />
                            <AvatarButton
                                href={"/profile"}
                                initials={"RM"}
                                alt={"Rodney McKay"}
                                className={"size-10"}
                            />
                            <AvatarButton initials={"TD"} disabled={true} className={"size-8"} />
                        </div>
                        <DescriptionList>
                            <DescriptionTerm>Name</DescriptionTerm>
                            <DescriptionDetails>Elizabeth Weir</DescriptionDetails>
                            <DescriptionTerm>Household</DescriptionTerm>
                            <DescriptionDetails>Atlantis Expedition</DescriptionDetails>
                            <DescriptionTerm>Role</DescriptionTerm>
                            <DescriptionDetails>Admin</DescriptionDetails>
                        </DescriptionList>
                    </Panel>

                    <Panel title={"Household"}>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableHeader
                                        sortable={true}
                                        direction={order}
                                        onSort={() => setOrder(order === "asc" ? "desc" : "asc")}
                                    >
                                        Name
                                    </TableHeader>
                                    <TableHeader>Role</TableHeader>
                                    <TableHeader className={"text-right"}>Chores</TableHeader>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {members.map((member) => (
                                    <TableRow key={member.initials} href={"/profile"} title={member.name}>
                                        <TableCell>
                                            <span className={"flex items-center gap-2.5"}>
                                                <Avatar initials={member.initials} className={"size-7"} />
                                                {member.name}
                                            </span>
                                        </TableCell>
                                        <TableCell>{member.role}</TableCell>
                                        <TableCell className={"text-right"}>
                                            {member.chores === 5 ? (
                                                <Badge color={"red"}>{member.chores} due</Badge>
                                            ) : (
                                                member.chores
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Panel>

                    <Panel title={"Consumption"} className={"lg:col-span-2"}>
                        <Table dense={true} striped={true}>
                            <TableHead>
                                <TableRow>
                                    <TableHeader>Month</TableHeader>
                                    <TableHeader>Power</TableHeader>
                                    <TableHeader>Water</TableHeader>
                                    <TableHeader>Heating</TableHeader>
                                    <TableHeader>Naquadah</TableHeader>
                                    <TableHeader>ZPM</TableHeader>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {["September", "October", "November"].map((month, index) => (
                                    <TableRow key={month}>
                                        <TableCell>{month}</TableCell>
                                        <TableCell>{212 + index * 31} kWh</TableCell>
                                        <TableCell>{8.4 + index} m³</TableCell>
                                        <TableCell>{140 + index * 96} kWh</TableCell>
                                        <TableCell>0.0{index + 1} g</TableCell>
                                        <TableCell>{91 - index * 3} %</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Panel>

                    <Panel title={"Devices"} className={"lg:col-span-2"}>
                        <div className={"mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"}>
                            <Field className={"sm:w-64"}>
                                <Label>Search</Label>
                                <Input
                                    value={deviceSearch}
                                    onChange={(event) => setDeviceSearch(event.target.value)}
                                    placeholder={"Name, room or kind"}
                                />
                            </Field>
                            <SwitchField>
                                <Label>Group by room</Label>
                                <Switch checked={devices.isGrouped} onChange={devices.setGrouping} />
                            </SwitchField>
                        </div>
                        <DataTable
                            table={devices.table}
                            groupBy={devices.isGrouped ? ["room"] : undefined}
                            rowHref={"/devices"}
                        />
                    </Panel>

                    <Panel title={"Filter"}>
                        <FilterTileGroup value={kind} onChange={setKind} aria-label={"Filter devices"}>
                            <FilterTile value={"all"} icon={<Squares2X2Icon />} label={"All"} count={11} />
                            <FilterTile value={"lights"} icon={<LightBulbIcon />} label={"Lights"} count={4} />
                            <FilterTile value={"sensors"} icon={<BoltIcon />} label={"Sensors"} count={5} />
                            <FilterTile
                                value={"offline"}
                                icon={<SignalSlashIcon />}
                                label={"Offline"}
                                count={2}
                                alert={true}
                            />
                        </FilterTileGroup>
                        <Divider className={"my-4"} />
                        <div className={"grid grid-cols-2 gap-3 sm:grid-cols-3"}>
                            <CheckboxFilterTile
                                checked={shown.lights}
                                onChange={(next) => setShown((all) => ({ ...all, lights: next }))}
                                icon={<LightBulbIcon />}
                                label={"Lights"}
                                count={4}
                            />
                            <CheckboxFilterTile
                                checked={shown.sensors}
                                onChange={(next) => setShown((all) => ({ ...all, sensors: next }))}
                                icon={<BoltIcon />}
                                label={"Sensors"}
                                count={5}
                            />
                            <CheckboxFilterTile
                                checked={shown.heating}
                                onChange={(next) => setShown((all) => ({ ...all, heating: next }))}
                                label={"Heating"}
                                count={2}
                                disabled={true}
                            />
                        </div>
                    </Panel>

                    <Panel title={"Shortcuts"}>
                        <div className={"grid gap-3"}>
                            <LinkCard
                                href={"/settings"}
                                icon={<Cog6ToothIcon />}
                                header={"Settings"}
                                description={"Notifications, rooms and the household"}
                            />
                            <LinkCard href={"/devices"} icon={<WrenchScrewdriverIcon />} header={"Devices"} />
                            <LinkCard
                                href={"/power"}
                                icon={<BoltIcon />}
                                header={"Power"}
                                description={"412 W right now"}
                                action={"Open"}
                                color={"amber"}
                            />
                            <LinkCard
                                href={"/alerts"}
                                icon={<ShieldExclamationIcon />}
                                header={"Two devices offline"}
                                description={"Kühlschrank and Heizkörper SZ have not answered since 13:40"}
                                color={"red"}
                                nowrap={true}
                            />
                            <LinkCard href={"/profile"} header={"Profile"} compact={true} />
                        </div>
                    </Panel>

                    <Panel title={"Attachments"}>
                        <Attachments />
                    </Panel>

                    <Panel title={"Outlet"}>
                        <div className={"flex flex-col gap-3"}>
                            <TextLink href={"/gate"}>Load the child route</TextLink>
                            <Outlet label={"Loading"} />
                        </div>
                    </Panel>

                    <Panel title={"Alerts and toasts"}>
                        <div className={"flex flex-wrap gap-2"}>
                            <Button color={"red"} onClick={() => setAlertOpen(true)}>
                                Restart gateway
                            </Button>
                            <Button outline={true} onClick={() => notify.success("Scene saved")}>
                                Success
                            </Button>
                            <Button outline={true} onClick={() => notify.info("Firmware 2.4 is ready")}>
                                Info
                            </Button>
                            <Button outline={true} onClick={() => notify.warning("Battery low")}>
                                Warning
                            </Button>
                            <Button outline={true} onClick={() => notify.error("Gateway offline")}>
                                Error
                            </Button>
                        </div>
                    </Panel>

                    <Panel title={"Menus and dialogs"}>
                        <div className={"flex flex-wrap gap-2"}>
                            <Dropdown>
                                <DropdownButton outline={true}>
                                    Actions
                                    <ChevronDownIcon data-slot={"icon"} />
                                </DropdownButton>
                                <DropdownMenu>
                                    <DropdownHeader>
                                        <Strong>Living room</Strong>
                                    </DropdownHeader>
                                    <DropdownDivider />
                                    <DropdownItem href={"/lights"}>
                                        <LightBulbIcon data-slot={"icon"} />
                                        <DropdownLabel>Lights</DropdownLabel>
                                        <DropdownDescription>4 on</DropdownDescription>
                                    </DropdownItem>
                                    <DropdownItem onClick={() => setDialog(true)}>
                                        <PencilIcon data-slot={"icon"} />
                                        <DropdownLabel>Rename</DropdownLabel>
                                        <DropdownShortcut keys={"⌘R"} />
                                    </DropdownItem>
                                    <DropdownItem disabled={true}>
                                        <DropdownLabel>Move</DropdownLabel>
                                    </DropdownItem>
                                    <DropdownDivider />
                                    <DropdownSection>
                                        <DropdownHeading>Danger zone</DropdownHeading>
                                        <DropdownItem danger={true} onClick={() => setConfirm(true)}>
                                            <TrashIcon data-slot={"icon"} />
                                            <DropdownLabel>Delete room</DropdownLabel>
                                        </DropdownItem>
                                    </DropdownSection>
                                </DropdownMenu>
                            </Dropdown>
                            <Button color={"red"} onClick={() => setConfirm(true)}>
                                Delete room
                            </Button>
                        </div>
                        <Text className={"mt-4"}>
                            Text with a <TextLink href={"/lights"}>link to the lights</TextLink> inside.
                        </Text>
                    </Panel>

                    <Panel title={"Tabs"}>
                        <Tabs>
                            <TabList>
                                <TabItem>Today</TabItem>
                                <TabItem>Week</TabItem>
                                <TabItem>Month</TabItem>
                                <TabItem disabled={true}>Year</TabItem>
                            </TabList>
                            <TabPanels>
                                <TabPanel>
                                    <Meter value={40} aria-label={"Today"} />
                                </TabPanel>
                                <TabPanel>
                                    <Meter value={65} aria-label={"Week"} />
                                </TabPanel>
                                <TabPanel>
                                    <Meter value={85} aria-label={"Month"} />
                                </TabPanel>
                                <TabPanel />
                            </TabPanels>
                        </Tabs>
                    </Panel>

                    <Panel title={"Loading"}>
                        <div className={"flex flex-col gap-3"}>
                            <Skeleton className={"h-16"} />
                            <SkeletonText />
                            <Skeleton variant={"circle"} width={40} height={40} />
                            <CardSkeleton />
                            <Table dense={true}>
                                <TableBody>
                                    <TableBodySkeleton rows={2} cols={3} dense={true} />
                                </TableBody>
                            </Table>
                        </div>
                    </Panel>

                    <Panel title={"Submit"}>
                        <Form className={"flex flex-col gap-4"} onSubmit={() => setSubmitted("Saved")}>
                            <Field>
                                <Label>Scene</Label>
                                <Input name={"scene"} placeholder={"Evening"} />
                            </Field>
                            <div className={"flex items-center gap-3"}>
                                <PrimaryButton type={"submit"}>Save</PrimaryButton>
                                <Text>{submitted}</Text>
                            </div>
                        </Form>
                    </Panel>
                </div>

                <Divider />

                <div className={"grid gap-4 lg:grid-cols-2"}>
                    <Panel title={"Einkauf"}>
                        <Field>
                            <Label>Add item</Label>
                            <Combobox
                                options={SUGGESTIONS}
                                displayValue={(name) => name ?? undefined}
                                create={(query) => query}
                                value={pick}
                                onChange={(name) => {
                                    setPick(null);
                                    if (name) setItems((all) => [...all, { name, amount: "1", done: false }]);
                                }}
                                placeholder={"Milch, Brot, ..."}
                            >
                                {(name) => (
                                    <ComboboxOption value={name}>
                                        <ComboboxLabel>{name}</ComboboxLabel>
                                        {!SUGGESTIONS.includes(name) && <ComboboxDescription>New</ComboboxDescription>}
                                    </ComboboxOption>
                                )}
                            </Combobox>
                        </Field>
                        {items.length === 0 ? (
                            <EmptyState
                                className={"mt-4"}
                                variant={"bare"}
                                icon={<ClipboardDocumentListIcon />}
                                title={"Nothing to buy"}
                                description={"Add an item above, it shows up here."}
                            />
                        ) : (
                            <List className={"mt-4"}>
                                {items.map((item, index) => (
                                    <ListRow key={item.name} done={item.done} alert={item.due && !item.done}>
                                        <Checkbox
                                            aria-label={item.name}
                                            checked={item.done}
                                            onChange={(done) =>
                                                setItems((all) =>
                                                    all.map((it, i) => (i === index ? { ...it, done } : it)),
                                                )
                                            }
                                        />
                                        <ListContent>
                                            <ListTitle>{item.name}</ListTitle>
                                            <ListDetail>{item.amount}</ListDetail>
                                        </ListContent>
                                        <ListActions>
                                            {item.due && !item.done && <Badge color={"red"}>Heute</Badge>}
                                            <Button
                                                plain={true}
                                                aria-label={`Remove ${item.name}`}
                                                onClick={() => setItems((all) => all.filter((_, i) => i !== index))}
                                            >
                                                <TrashIcon data-slot={"icon"} />
                                            </Button>
                                        </ListActions>
                                    </ListRow>
                                ))}
                            </List>
                        )}
                    </Panel>

                    <Panel title={"Aufgaben"}>
                        <ReorderList axis={"y"} values={chores} onReorder={setChores}>
                            {chores.map((chore) => (
                                <ReorderItem key={chore} value={chore} handleLabel={`Move ${chore}`}>
                                    <span className={"truncate text-sm/6 text-zinc-950 dark:text-white"}>{chore}</span>
                                </ReorderItem>
                            ))}
                        </ReorderList>
                        <Field className={"mt-5"}>
                            <Label>Note</Label>
                            <Textarea autoGrow={true} placeholder={"Who does what this week"} />
                        </Field>
                        <Field className={"mt-5"}>
                            <Label>Invalid note</Label>
                            <Textarea invalid={true} defaultValue={"Too long"} />
                            <ErrorMessage>At most 200 characters.</ErrorMessage>
                        </Field>
                        <Fieldset className={"mt-5"}>
                            <Legend>Notify me</Legend>
                            <CheckboxGroup className={"mt-3"}>
                                <CheckboxField>
                                    <Checkbox
                                        checked={alerts.due}
                                        onChange={(due) => setAlerts((all) => ({ ...all, due }))}
                                    />
                                    <Label>When due</Label>
                                    <Description>Once in the morning.</Description>
                                </CheckboxField>
                                <CheckboxField>
                                    <Checkbox
                                        checked={alerts.done}
                                        onChange={(done) => setAlerts((all) => ({ ...all, done }))}
                                    />
                                    <Label>When done</Label>
                                </CheckboxField>
                                <CheckboxField disabled={true}>
                                    <Checkbox indeterminate={true} />
                                    <Label>Everyone</Label>
                                    <Description>Only the owner of the list can change this.</Description>
                                </CheckboxField>
                            </CheckboxGroup>
                        </Fieldset>
                    </Panel>

                    <EmptyState
                        icon={<ClipboardDocumentListIcon />}
                        title={"No lists yet"}
                        description={"A list for shopping, one for chores: everyone in the house sees them."}
                        action={<PrimaryButton>New list</PrimaryButton>}
                    />
                </div>

                <Divider />

                <CatalystExtras />
            </HeadingLayout>

            <Sheet open={more} onClose={() => setMore(false)} title={"More"} closeLabel={"Close"}>
                <div className={"flex flex-col gap-1.5"}>
                    <SidebarItem href={"/profile"}>
                        <UserCircleIcon data-slot={"icon"} />
                        <SidebarLabel>Profile</SidebarLabel>
                    </SidebarItem>
                    <SidebarItem href={"/settings"}>
                        <SunIcon data-slot={"icon"} />
                        <SidebarLabel>Display</SidebarLabel>
                    </SidebarItem>
                </div>
            </Sheet>

            <ConfirmDialog
                open={confirm}
                onClose={() => setConfirm(false)}
                onConfirm={() => new Promise((resolve) => setTimeout(resolve, 1500)).then(() => setConfirm(false))}
                title={"Delete the living room?"}
                description={"Its devices stay paired and move to no room."}
                confirmLabel={"Delete"}
                cancelLabel={"Cancel"}
                confirmColor={"red"}
            />

            <Alert open={alertOpen} onClose={() => setAlertOpen(false)}>
                <AlertTitle>Restart the gateway?</AlertTitle>
                <AlertDescription>Every device is offline for about a minute.</AlertDescription>
                <AlertBody>
                    <Text>The heating controller has not answered for 20 minutes.</Text>
                </AlertBody>
                <AlertActions>
                    <Button plain={true} onClick={() => setAlertOpen(false)}>
                        Cancel
                    </Button>
                    <Button
                        color={"red"}
                        onClick={() => {
                            setAlertOpen(false);
                            notify.info("Gateway restarting");
                        }}
                    >
                        Restart
                    </Button>
                </AlertActions>
            </Alert>

            <Dialog open={dialog} onClose={() => setDialog(false)}>
                <DialogTitle>Seal the doors</DialogTitle>
                <DialogDescription>Every outer door of the house locks at once.</DialogDescription>
                <DialogBody>
                    <Text>Doors that are still open stay open and are reported.</Text>
                </DialogBody>
                <DialogActions>
                    <Button plain={true} onClick={() => setDialog(false)}>
                        Cancel
                    </Button>
                    <PrimaryButton onClick={() => setDialog(false)}>Seal</PrimaryButton>
                </DialogActions>
            </Dialog>
        </SidebarLayout>
    );
}
