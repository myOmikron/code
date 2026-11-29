import React from "react";
import { Link } from "@tanstack/react-router";
import {
    BellIcon,
    BoltIcon,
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
} from "@heroicons/react/20/solid";
import {
    Alert,
    Avatar,
    AvatarButton,
    Badge,
    Button,
    Checkbox,
    CheckboxField,
    CheckboxGroup,
    Combobox,
    ComboboxDescription,
    ComboboxLabel,
    ComboboxOption,
    ConfirmDialog,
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
    DropdownHeading,
    DropdownItem,
    DropdownLabel,
    DropdownMenu,
    DropdownSection,
    EmptyState,
    ErrorMessage,
    Field,
    FieldGroup,
    Fieldset,
    Form,
    InlineError,
    Input,
    Label,
    Legend,
    List,
    ListActions,
    ListContent,
    ListDetail,
    ListRow,
    ListTitle,
    Link as TextLink,
    Listbox,
    ListboxDescription,
    ListboxLabel,
    ListboxOption,
    Meter,
    PageLayout,
    Panel,
    Radio,
    RadioField,
    RadioGroup,
    RadioTile,
    RadioTileGroup,
    Readout,
    ReorderItem,
    ReorderList,
    Ring,
    Segment,
    SegmentedControl,
    Sidebar,
    SidebarBody,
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
    Stat,
    Strong,
    Switch,
    SwitchField,
    Tab,
    TabBar,
    TabBarButton,
    TabBarGate,
    TabBarItem,
    Table,
    TableBody,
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
    Tile,
    TimeInput,
    toastClassName,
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
 * Every component of the library on one page
 */
export default function App() {
    const [dialog, setDialog] = React.useState(false);
    const [lights, setLights] = React.useState(true);
    const [heating, setHeating] = React.useState(false);
    const [room, setRoom] = React.useState<Room>("living");
    const [loading, setLoading] = React.useState(false);
    const [more, setMore] = React.useState(false);
    const [repeat, setRepeat] = React.useState<Repeat>("weekly");
    const [notify, setNotify] = React.useState<Notify>("push");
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

    return (
        <SidebarLayout
            title={"2563_25 // 14:02:11"}
            left={"Atlantis // Stadtübersicht"}
            right={"Qualität: L M H // Aktuell: Hoch"}
            footer={"Record    Enhance    Track motion"}
            tabBar={
                <TabBar>
                    <TabBarItem to={"/"} exact={true} icon={<HomeIcon data-slot={"icon"} />}>
                        Overview
                    </TabBarItem>
                    <TabBarItem to={"/lights"} icon={<LightBulbIcon data-slot={"icon"} />}>
                        Lights
                    </TabBarItem>
                    <TabBarGate to={"/voice"}>Speak</TabBarGate>
                    <TabBarItem to={"/power"} icon={<BoltIcon data-slot={"icon"} />}>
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
            navbar={<span className={"font-atl-display text-[0.625rem] tracking-[0.22em] uppercase"}>Atlantis</span>}
            sidebar={
                <Sidebar>
                    <SidebarHeader>
                        <Link
                            to={"/"}
                            activeOptions={{ exact: true }}
                            className={
                                "font-atl-display flex items-center gap-3 text-[0.625rem] tracking-[0.2em] uppercase"
                            }
                        >
                            <Ring chevrons={9} className={"size-9"} />
                            Atlantis
                        </Link>
                    </SidebarHeader>
                    <SidebarBody>
                        <SidebarSection>
                            <SidebarItem to={"/"} exact={true}>
                                <HomeIcon data-slot={"icon"} />
                                <SidebarLabel>Overview</SidebarLabel>
                            </SidebarItem>
                            <SidebarItem to={"/lights"}>
                                <LightBulbIcon data-slot={"icon"} />
                                <SidebarLabel>Lights</SidebarLabel>
                            </SidebarItem>
                        </SidebarSection>
                        <SidebarSection>
                            <SidebarHeading>Energy</SidebarHeading>
                            <SidebarItem to={"/power"}>
                                <BoltIcon data-slot={"icon"} />
                                <SidebarLabel>Power</SidebarLabel>
                            </SidebarItem>
                        </SidebarSection>
                        <SidebarSpacer />
                    </SidebarBody>
                    <SidebarFooter>
                        <SidebarItem to={"/profile"}>
                            <UserCircleIcon data-slot={"icon"} />
                            <SidebarLabel>Profile</SidebarLabel>
                        </SidebarItem>
                    </SidebarFooter>
                </Sidebar>
            }
        >
            <PageLayout
                heading={"Control room"}
                description={"Every component of the library on one page."}
                actions={
                    <Button variant={"primary"} onClick={() => setDialog(true)}>
                        Open dialog
                    </Button>
                }
            >
                <div className={"grid gap-3 sm:grid-cols-3"}>
                    <Readout label={"Ortszeit // Lantea"} value={"14:02"} detail={"Sa 29.11."} />
                    <Readout
                        label={"Wohnzimmer // WZ1"}
                        value={"21.4"}
                        unit={"°C"}
                        change={"+0.4 / 1 h"}
                        trend={"up"}
                        detail={"42 % Feuchte"}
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
                        detail={"Feuchte zu hoch"}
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
                        <Stat label={"Strom"} value={"412"} unit={"W"} detail={"Heute 3.1 kWh"} />
                        <Stat label={"Kühlschrank"} value={"--"} detail={"Offline seit 13:40"} alert={true} />
                    </div>
                </Panel>

                <Divider label={"Sensor-Scan //3-09"} />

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
                            <Button variant={"primary"}>Primary</Button>
                            <Button>Secondary</Button>
                            <Button variant={"plain"}>Plain</Button>
                            <Button variant={"danger"}>Danger</Button>
                            <Button variant={"primary"} disabled={true}>
                                Disabled
                            </Button>
                            <Button
                                loading={loading}
                                onClick={() => {
                                    setLoading(true);
                                    setTimeout(() => setLoading(false), 2000);
                                }}
                            >
                                <SunIcon data-slot={"icon"} />
                                Loading
                            </Button>
                        </div>
                    </Panel>

                    <Panel
                        title={"Status"}
                        actions={
                            <Badge on={true} pulse={true}>
                                Live
                            </Badge>
                        }
                    >
                        <div className={"flex flex-wrap gap-1.5"}>
                            <Badge>WZ1 21.4</Badge>
                            <Badge on={true}>KU2 20.1</Badge>
                            <Badge color={"warm"}>Licht 80 %</Badge>
                            <Badge color={"alert"}>Offline</Badge>
                            <Badge color={"muted"}>Unbekannt</Badge>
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
                                <RadioGroup value={notify} onChange={setNotify} aria-label={"Notify"}>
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
                        <Divider className={"my-4"} />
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
                            <AvatarButton to={"/profile"} initials={"RM"} alt={"Rodney McKay"} className={"size-10"} />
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
                        <Table stacked={true}>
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
                                    <TableRow
                                        key={member.initials}
                                        to={"/profile"}
                                        title={member.name}
                                        current={member.initials === "EW"}
                                    >
                                        <TableCell>
                                            <span className={"flex items-center gap-2.5"}>
                                                <Avatar initials={member.initials} className={"size-7"} />
                                                {member.name}
                                            </span>
                                        </TableCell>
                                        <TableCell label={"Role"}>{member.role}</TableCell>
                                        <TableCell label={"Chores"} className={"sm:text-right"}>
                                            {member.chores === 5 ? (
                                                <Badge color={"alert"}>{member.chores} due</Badge>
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

                    <Panel title={"Alerts"}>
                        <div className={"flex flex-col gap-3"}>
                            <Alert title={"Update"}>Firmware 2.4 is ready for the gateway.</Alert>
                            <Alert variant={"warm"} title={"Battery"}>
                                The door sensor in the hall is at 12 %.
                            </Alert>
                            <Alert
                                variant={"alert"}
                                title={"Offline"}
                                actions={<Button variant={"danger"}>Restart gateway</Button>}
                            >
                                The heating controller has not answered for 20 minutes.
                            </Alert>
                        </div>
                    </Panel>

                    <Panel title={"Menus and dialogs"}>
                        <div className={"flex flex-wrap gap-2"}>
                            <Dropdown>
                                <DropdownButton>
                                    Actions
                                    <ChevronDownIcon data-slot={"icon"} />
                                </DropdownButton>
                                <DropdownMenu>
                                    <DropdownItem href={"/lights"}>
                                        <LightBulbIcon data-slot={"icon"} />
                                        <DropdownLabel>Lights</DropdownLabel>
                                        <DropdownDescription>4 on</DropdownDescription>
                                    </DropdownItem>
                                    <DropdownItem onClick={() => setDialog(true)}>
                                        <PencilIcon data-slot={"icon"} />
                                        <DropdownLabel>Rename</DropdownLabel>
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
                            <Button variant={"danger"} onClick={() => setConfirm(true)}>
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
                                <Tab>Today</Tab>
                                <Tab>Week</Tab>
                                <Tab>Month</Tab>
                                <Tab disabled={true}>Year</Tab>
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
                        </div>
                    </Panel>

                    <Panel title={"Submit"}>
                        <Form className={"flex flex-col gap-4"} onSubmit={() => setSubmitted("Saved")}>
                            <Field>
                                <Label>Scene</Label>
                                <Input name={"scene"} placeholder={"Evening"} />
                            </Field>
                            <div className={"flex items-center gap-3"}>
                                <Button type={"submit"} variant={"primary"}>
                                    Save
                                </Button>
                                <Text>{submitted}</Text>
                            </div>
                        </Form>
                    </Panel>

                    <Panel title={"Toasts"}>
                        <Text>Without react-toastify here, only the classes on a stand-in.</Text>
                        <div className={"mt-3 flex flex-col gap-2"}>
                            <div className={toastClassName({ type: "success" }) + " bg-atl-panel p-3"}>Scene saved</div>
                            <div className={toastClassName({ type: "warning" }) + " bg-atl-panel p-3"}>Battery low</div>
                            <div className={toastClassName({ type: "error" }) + " bg-atl-panel p-3"}>
                                Gateway offline
                            </div>
                        </div>
                    </Panel>
                </div>

                <Divider label={"Listen //4-11"} />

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
                                            {item.due && !item.done && <Badge color={"alert"}>Heute</Badge>}
                                            <Button
                                                variant={"plain"}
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
                        <ReorderList values={chores} onReorder={setChores}>
                            {chores.map((chore) => (
                                <ReorderItem key={chore} value={chore} handleLabel={`Move ${chore}`}>
                                    <span className={"truncate text-sm/6"}>{chore}</span>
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
                        action={<Button variant={"primary"}>New list</Button>}
                    />
                </div>
            </PageLayout>

            <Sheet open={more} onClose={() => setMore(false)} title={"More"} closeLabel={"Close"}>
                <div className={"flex flex-col gap-1.5"}>
                    <SidebarItem to={"/profile"}>
                        <UserCircleIcon data-slot={"icon"} />
                        <SidebarLabel>Profile</SidebarLabel>
                    </SidebarItem>
                    <SidebarItem to={"/settings"}>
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
            />

            <Dialog open={dialog} onClose={setDialog}>
                <DialogTitle>Seal the doors</DialogTitle>
                <DialogDescription>Every outer door of the house locks at once.</DialogDescription>
                <DialogBody>
                    <Text>Doors that are still open stay open and are reported.</Text>
                </DialogBody>
                <DialogActions>
                    <Button variant={"plain"} onClick={() => setDialog(false)}>
                        Cancel
                    </Button>
                    <Button variant={"primary"} onClick={() => setDialog(false)}>
                        Seal
                    </Button>
                </DialogActions>
            </Dialog>
        </SidebarLayout>
    );
}
