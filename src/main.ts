import { organizeCharacters } from "./application/gm/character-organization";
import { CampaignApplication } from "./application/campaign/campaign-application";
import { BlobCampaignRepository } from "./infrastructure/persistence/blob-campaign-repository";
import { createBrowserExclusiveLock } from "./infrastructure/persistence/exclusive-lock";
import {
  DEFAULT_CAMPAIGN_STORAGE_KEY,
  LocalStorageCampaignRepository,
} from "./infrastructure/persistence/local-storage-campaign-repository";
import {
  detectTaleSpireApi,
  TaleSpireCampaignBlobStore,
  type TaleSpireApiSubset,
} from "./infrastructure/talespire/talespire-campaign-blob-store";
import "./ui/interface-shell.css";
import { browserSymbiotePreferences } from "./ui/symbiote-preferences";
import { hasUnsavedFormFields } from "./ui/interface-switch-guard";
import { startupInterface, type InterfaceRole, type InterfaceVersion } from "./ui/interface-preference";
import { mountInterfaceShell } from "./ui/interface-shell";
import { loadInterfaceViews, type InterfaceViews, type InterfaceView, type PlayerInterfaceView } from "./ui/interface-views";
import { BrowserDiceRoller } from "./infrastructure/dice/browser-dice-roller";
import { TaleSpireDiceRoller } from "./infrastructure/talespire/talespire-dice-roller";
import { TaleSpireMiniatureAdapter } from "./infrastructure/talespire/talespire-miniature";
import { TaleSpirePlayerCollaboration } from "./infrastructure/talespire/talespire-player-collaboration";
import { resolveTaleSpireClientRole } from "./infrastructure/talespire/talespire-client-role";
import { EncounterApplication } from "./application/encounter/encounter-application";
import { TaleSpireGmCollaboration } from "./infrastructure/talespire/talespire-gm-collaboration";
import { GmWorkspaceApplication } from "./application/gm/gm-workspace-application";
import { CombatSessionRepository } from "./infrastructure/persistence/combat-session-repository";
import { configureRemotePersistence, type RemoteCampaignServices } from "./ui/remote-persistence-setup";

declare global {
  interface Window {
    TS?: unknown;
    __taleSpireCallbacks?: {
      connect(handlers: Record<string, (event: unknown) => void>): void;
    };
    onStateChangeEvent?: (event: { kind?: string }) => void;
    handleRollResult?: (event: unknown) => void;
    logSymbioteEvent?: (event: unknown) => void;
    onCreatureStateChange?: (event: unknown) => void;
    handleContentPackEvents?: (event: unknown) => void;
    handleSyncEvents?: (event: unknown) => void;
    handleSyncClientEvents?: (event: unknown) => void;
    handleClientEvents?: (event: unknown) => void;
    handlePlayerPermissionEvents?: (event: unknown) => void;
    handleChatMessage?: (event: unknown) => void;
    handleInitiativeEvents?: (event: unknown) => void;
  }
}

const discoveredAppRoot = document.querySelector<HTMLElement>("#app");
if (!discoveredAppRoot) throw new Error("V2_APP_ROOT_NOT_FOUND");
const appRoot: HTMLElement = discoveredAppRoot;
const interfacePreferences = browserSymbiotePreferences();
let interfaceVersion:InterfaceVersion='classic';
let activeView:InterfaceView|null=null;
let activeListPreferences:import('./ui/symbiote-preferences').SymbiotePreferences|null=null;
const characterSheets=new Set<PlayerInterfaceView>();
const interfaceShell=mountInterfaceShell(appRoot,{current:interfaceVersion,preferences:interfacePreferences,ready:false,beforeChange:async()=>{
  if(!activeView)return false;
  for(const sheet of characterSheets){if(!await sheet.savePendingChanges()||sheet.canChangeInterface?.()===false)return false;}
  if(activeView.canChangeInterface?.()===false)return false;
  if(activeView.savePendingChanges&&!await activeView.savePendingChanges())return false;
  if(hasUnsavedFormFields(document))return false;
  await activeListPreferences?.flush();return true;
}});
function selectInterfaceRole(role:InterfaceRole):void{
  interfaceVersion=startupInterface(interfacePreferences,window.location.search,role);
  appRoot.dataset.interfaceVersion=interfaceVersion;document.body.dataset.interfaceVersion=interfaceVersion;
  if(interfaceVersion==='next'){
    try{document.documentElement.dataset.v2Theme=window.localStorage.getItem('talespire-5e-toolset:v2:theme')==='light'?'light':'dark';}
    catch{document.documentElement.dataset.v2Theme='dark';}
  }
  interfaceShell.setContext(role,interfaceVersion);
}
async function startView(view:InterfaceView):Promise<void>{activeView=view;await view.start();interfaceShell.setReady(true);}
let interfaceViews: Promise<InterfaceViews> | null = null;
const selectedViews = (): Promise<InterfaceViews> => interfaceViews ??= loadInterfaceViews(interfaceVersion);

let started = false;
let activeCollaboration: TaleSpirePlayerCollaboration | null = null;
let activeGmCollaboration: TaleSpireGmCollaboration | null = null;
let activeTaleSpireDiceRoller: TaleSpireDiceRoller | null = null;
let activeMiniatureAdapter: TaleSpireMiniatureAdapter | null = null;

function reportStartupFailure(error: unknown): void {
  const panel = document.createElement("section");
  panel.className = "sheet-empty startup-failure";
  const title = document.createElement("strong");
  title.textContent = "No se pudo iniciar el Symbiote";
  const message = document.createElement("p");
  message.textContent = error instanceof Error ? error.message : String(error);
  panel.append(title, message);
  appRoot.replaceChildren(panel);
  interfaceShell.showRecovery();
  console.error("SYMBIOTE_STARTUP_FAILED", error);
}

async function startBrowserDevelopment(): Promise<void> {
  if (started) return;
  started = true;
  selectInterfaceRole('player');
  const views = await selectedViews();
  const primaryRepository = new LocalStorageCampaignRepository(
    window.localStorage,
    DEFAULT_CAMPAIGN_STORAGE_KEY,
    createBrowserExclusiveLock(),
  );
  let remoteServices: RemoteCampaignServices | null = null;
  const repository = await configureRemotePersistence(primaryRepository, appRoot, (services) => { remoteServices = services; });
  const services = remoteServices as RemoteCampaignServices | null;
  interfaceShell.setLoreReader(services?.lore ?? null);
  interfaceShell.setOracleService(services?.oracle ?? null);
  const campaignContent = services?.content ?? null;
  const application = new CampaignApplication(repository);
  void startView(views.createPlayer(appRoot, application, {
    storageLabel: "Almacenamiento de desarrollo del navegador",
    storageEventKey: primaryRepository.storageKey,
    diceRoller: new BrowserDiceRoller(),
    ...(services ? { subscribeCampaignChanges: services.subscribeCampaignChanges, issueReporter: services.issueReporter } : {}),
    ...(services ? { loreReader: services.lore, playerNotes: services.playerNotes } : {}),
    ...(campaignContent ? { loadCustomContent: () => campaignContent.load(), refreshCustomContent: () => campaignContent.reload(), subscribeCustomContentChanges: (listener: () => void) => services!.subscribeContentChanges(listener), saveShop: (shop: Parameters<typeof campaignContent.saveShop>[0], previousKey?: string | null) => campaignContent.saveShop(shop, previousKey ?? null), saveMonster: (monster: Parameters<typeof campaignContent.saveMonster>[0], previousKey?: string | null) => campaignContent.saveMonster(monster, previousKey ?? null), executeMerchantTrade: (command: Parameters<typeof campaignContent.executeMerchantTrade>[0]) => campaignContent.executeMerchantTrade(command) } : {}),
  }, services?.oracle ? interfaceShell.mountOracle : undefined)).catch(reportStartupFailure);
}

async function startTaleSpire(api: TaleSpireApiSubset): Promise<void> {
  if (started) return;
  started = true;
  const clientRole = api.clients ? await resolveTaleSpireClientRole(api.clients) : "player";
  selectInterfaceRole(clientRole);
  const views = await selectedViews();
  // UI preferences belong to this WebView. Reading/writing the native global blob
  // on a filter edit can stall the whole game, even when deferred until after paint.
  const listPreferences = interfacePreferences;
  activeListPreferences=listPreferences;
  const blobStore = new TaleSpireCampaignBlobStore(api.localStorage.campaign);
  const primaryRepository = new BlobCampaignRepository(
    blobStore,
    undefined,
    createBrowserExclusiveLock(),
  );
  let remoteServices: RemoteCampaignServices | null = null;
  const repository = await configureRemotePersistence(primaryRepository, appRoot, (services) => { remoteServices = services; });
  const services = remoteServices as RemoteCampaignServices | null;
  interfaceShell.setLoreReader(services?.lore ?? null);
  interfaceShell.setOracleService(services?.oracle ?? null);
  const campaignContent = services?.content ?? null;
  const application = new CampaignApplication(repository);
  const diceRoller = api.dice ? new TaleSpireDiceRoller(api.dice) : new BrowserDiceRoller();
  const miniature = new TaleSpireMiniatureAdapter(api);
  activeMiniatureAdapter = miniature;
  if (diceRoller instanceof TaleSpireDiceRoller) activeTaleSpireDiceRoller = diceRoller;
  if (clientRole === "gm") {
    if (campaignContent && interfaceVersion === "classic") await campaignContent.seedOfficialContent().catch(() => 0);
    const collaboration = api.sync && api.clients
      ? new TaleSpireGmCollaboration({
          sync: api.sync,
          clients: api.clients,
          ...(api.initiative ? { initiative: api.initiative } : {}),
        })
      : null;
    activeGmCollaboration = collaboration;
    if (collaboration) await collaboration.initialize();
    const combatRepository = new CombatSessionRepository(repository);
    const gmWorkspace = new GmWorkspaceApplication(combatRepository);
    void startView(views.createGm(appRoot, new EncounterApplication(combatRepository), {
      listPreferences,
      ...(api.system?.clipboard ? { copyText: (text: string) => api.system!.clipboard!.setText(text) } : {}),
      ...(services?.canManageCharacters === false ? {} : {
        manageCharacter: (command) => application.administerCharacter(command),
        organizeCharacters: command => organizeCharacters(repository, command),
        openCharacter: async (id: string) => {
          const dialog = document.createElement("dialog"); dialog.className = "gm-character-sheet-dialog";
          const close = document.createElement("button"); close.type = "button"; close.textContent = "Guardar y volver al control GM";
          const body = document.createElement("div"); dialog.append(close, body); document.body.append(dialog); dialog.showModal();
          const sheet = views.createPlayer(body, application, { storageLabel: "Hoja administrada por el GM", listPreferences, diceRoller, allowArchivedCharacters: true, canManageCharacters: true,
            ...(diceRoller instanceof TaleSpireDiceRoller ? {
              subscribeDiceResults: (listener: Parameters<typeof diceRoller.subscribe>[0]) => diceRoller.subscribe(listener),
              subscribeDiceCancellations: (listener: (key: string) => void) => diceRoller.subscribeCancellations(listener),
            } : {}),
            ...(services ? { subscribeCampaignChanges: services.subscribeCampaignChanges } : {}),
            ...(campaignContent ? { loadCustomContent: () => campaignContent.load(), refreshCustomContent: () => campaignContent.reload() } : {}),
            ...(api.creatures ? { selectMiniature: () => miniature.selectFirst(), createMiniatureThumbnail: link => miniature.createThumbnail(link) } : {}),
          });
          characterSheets.add(sheet);
          try{await sheet.start();}catch(error){characterSheets.delete(sheet);sheet.stop();dialog.remove();throw error;}
          const select = body.querySelector<HTMLSelectElement>("#character-title-select");
          if (select) { select.value = id; select.dispatchEvent(new Event("change", { bubbles: true })); }
          const saveAndClose = async () => {
            close.disabled = true;
            if (await sheet.savePendingChanges()) dialog.close();
            else close.disabled = false;
          };
          close.addEventListener("click", () => { void saveAndClose(); });
          dialog.addEventListener("cancel", event => { event.preventDefault(); void saveAndClose(); });
          dialog.addEventListener("close", () => { characterSheets.delete(sheet);sheet.stop(); dialog.remove(); }, { once: true });
        },
      }),
      diceRoller,
      ...(diceRoller instanceof TaleSpireDiceRoller ? { subscribeDiceCancellations: (listener: (key: string) => void) => diceRoller.subscribeCancellations(listener) } : {}),
      ...(services ? { subscribeCampaignChanges: services.subscribeCampaignChanges, issueReporter: services.issueReporter } : {}),
      ...(services ? { loreReader: services.lore, playerNotes: services.playerNotes } : {}),
      ...(diceRoller instanceof TaleSpireDiceRoller ? { subscribeDiceResults: (listener: Parameters<typeof diceRoller.subscribe>[0]) => diceRoller.subscribe(listener) } : {}),
      monsters: [],
      ...(campaignContent ? {
        loadGmContent: () => campaignContent.load(),
        loadCustomMonsters: async () => (await campaignContent.load()).monsters,
        saveCustomMonster: (definition, previousKey) => campaignContent.saveMonster(definition, previousKey),
        deleteCustomMonster: (key) => campaignContent.deleteMonster(key),
        saveCustomSpell: (definition, previousKey) => campaignContent.saveSpell(definition, previousKey),
        deleteCustomSpell: (key) => campaignContent.deleteSpell(key),
        saveCustomEquipment: (definition, previousKey) => campaignContent.saveEquipment(definition, previousKey),
        saveEquipmentPreparation: (value) => campaignContent.saveEquipmentPreparation(value),
        prepareExistingEquipment: (key) => campaignContent.prepareExistingEquipment(key),
        loadEquipmentPreparations: () => campaignContent.loadEquipmentPreparations(true),
        deleteCustomEquipment: (key) => campaignContent.deleteEquipment(key),
        saveShop: (shop, previousKey) => campaignContent.saveShop(shop, previousKey),
        deleteShop: (key) => campaignContent.deleteShop(key),
      } : {}),
      saveGmWorkspace: (workspace, checksum) => gmWorkspace.save(workspace, checksum),
      ...(collaboration ? {
        subscribePlayers: (listener) => collaboration.subscribePlayers(listener),
        subscribeCharacterSummaries: (listener) => collaboration.subscribeCharacterSummaries(listener),
        subscribeInitiative: (listener) => collaboration.subscribeInitiative(listener),
        subscribeNativeInitiative: (listener) => collaboration.subscribeNativeInitiative(listener),
        getNativeInitiative: () => collaboration.getNativeInitiative(),
        refreshPlayers: () => collaboration.refreshClients(),
        requestCharacterSummaries: () => collaboration.requestCharacterSummaries(),
        publishEncounter: (encounter) => collaboration.publishEncounter(encounter),
        subscribeTransferStatus: (listener) => collaboration.subscribeTransferStatus(listener),
      } : {}),
      getMiniatureImageDiagnostics: () => miniature.getImageDiagnostics(),
      ...(api.creatures ? {
        selectMiniature: () => miniature.selectFirst(),
        createMiniatureThumbnail: (creatureId) => miniature.createCreatureThumbnail(creatureId),
        subscribeMiniatureChanges: (listener) => miniature.subscribeChanges(listener),
      } : {}),
    }, application, services?.oracle ? interfaceShell.mountOracle : undefined)).catch(reportStartupFailure);
    return;
  }
  const collaboration = api.sync && api.clients
    ? new TaleSpirePlayerCollaboration({ sync: api.sync, clients: api.clients })
    : null;
  activeCollaboration = collaboration;
  if (collaboration) await collaboration.initialize();
  void startView(views.createPlayer(appRoot, application, {
    storageLabel: "Almacenamiento de campaña de TaleSpire",
    listPreferences,
    loadStorageUsage: () => primaryRepository.getStorageUsage(),
    diceRoller,
    ...(services ? { subscribeCampaignChanges: services.subscribeCampaignChanges, issueReporter: services.issueReporter } : {}),
    ...(services ? { loreReader: services.lore, playerNotes: services.playerNotes } : {}),
    ...(diceRoller instanceof TaleSpireDiceRoller ? {
      subscribeDiceResults: (listener: Parameters<typeof diceRoller.subscribe>[0]) => diceRoller.subscribe(listener),
      subscribeDiceCancellations: (listener: (key: string) => void) => diceRoller.subscribeCancellations(listener),
    } : {}),
    ...(collaboration
      ? {
          requestInitiativeList: () => collaboration.requestInitiativeList(),
          sendInitiative: (value, characterId, context) => collaboration.sendInitiative(value, characterId ?? null, context),
          subscribeInitiativeDelivery: (listener) => collaboration.subscribeInitiativeDelivery(listener),
          sendCharacterSummary: (character: Parameters<typeof collaboration.sendCharacterSummary>[0]) => collaboration.sendCharacterSummary(character),
          subscribeInitiative: (listener: Parameters<typeof collaboration.subscribe>[0]) => collaboration.subscribe(listener),
          runSyncTransportProbe: (messageCharacters: number) => collaboration.runTransportProbe(messageCharacters),
          refreshSyncPeers: () => collaboration.refreshClients(),
          subscribeTransportDiagnostics: (listener: Parameters<typeof collaboration.subscribeTransportDiagnostics>[0]) => collaboration.subscribeTransportDiagnostics(listener),
          subscribeCharacterSummaryRequests: (listener: Parameters<typeof collaboration.subscribeCharacterSummaryRequests>[0]) => collaboration.subscribeCharacterSummaryRequests(listener),
          respondToCharacterSummaryRequest: (character: Parameters<typeof collaboration.respondToCharacterSummaryRequest>[0], request: Parameters<typeof collaboration.respondToCharacterSummaryRequest>[1]) => collaboration.respondToCharacterSummaryRequest(character, request),
          subscribeEncounterSync: (listener: Parameters<typeof collaboration.subscribeEncounterSync>[0]) => collaboration.subscribeEncounterSync(listener),
        }
      : {}),
    ...(campaignContent
      ? {
          loadCustomContent: () => campaignContent.load(),
          refreshCustomContent: () => campaignContent.reload(),
          subscribeCustomContentChanges: (listener: () => void) => services!.subscribeContentChanges(listener),
          saveCustomSpell: (definition: Parameters<typeof campaignContent.saveSpell>[0]) => campaignContent.saveSpell(definition),
          saveCustomEquipment: (definition: Parameters<typeof campaignContent.saveEquipment>[0]) => campaignContent.saveEquipment(definition),
          saveShop: (shop: Parameters<typeof campaignContent.saveShop>[0], previousKey?: string | null) => campaignContent.saveShop(shop, previousKey ?? null),
          saveMonster: (monster: Parameters<typeof campaignContent.saveMonster>[0], previousKey?: string | null) => campaignContent.saveMonster(monster, previousKey ?? null),
          executeMerchantTrade: (command: Parameters<typeof campaignContent.executeMerchantTrade>[0]) => campaignContent.executeMerchantTrade(command),
        }
      : {}),
    ...(api.creatures
      ? {
          selectMiniature: () => miniature.selectFirst(),
          createMiniatureThumbnail: (link: Parameters<typeof miniature.createThumbnail>[0]) => miniature.createThumbnail(link),
        }
      : {}),
  }, services?.oracle ? interfaceShell.mountOracle : undefined)).catch(reportStartupFailure);
}

const taleSpireCallbacks = {
  onStateChangeEvent: (event: unknown): void => {
    if (!event || typeof event !== "object" || Reflect.get(event, "kind") !== "hasInitialized" || started) return;
    // Injection happens after HTML scripts in some WebView load orders.
    // Read the API at the event, rather than retaining the pre-injection value.
    const api = detectTaleSpireApi(window.TS);
    if (api) void startTaleSpire(api).catch(reportStartupFailure);
    else reportStartupFailure(new Error("TaleSpire informó la inicialización sin un API de campaña disponible. Recargá el Symbiote."));
  },
  handleRollResult: (event: unknown) => { void activeTaleSpireDiceRoller?.handleRollEvent(event); },
  logSymbioteEvent: () => undefined,
  onCreatureStateChange: (event: unknown) => { activeMiniatureAdapter?.handleStateChange(event); },
  handleContentPackEvents: (event: unknown) => { activeMiniatureAdapter?.handleContentPackChange(event); },
  handleSyncEvents: (event: unknown) => {
    void activeCollaboration?.handleSyncEvent(event);
    void activeGmCollaboration?.handleSyncEvent(event);
  },
  handleSyncClientEvents: () => {
    void activeCollaboration?.refreshClients();
    void activeGmCollaboration?.refreshClients();
  },
  handleClientEvents: () => {
    void activeCollaboration?.refreshClients();
    void activeGmCollaboration?.refreshClients();
  },
  handlePlayerPermissionEvents: () => undefined,
  handleChatMessage: () => undefined,
  handleInitiativeEvents: (event: unknown) => { void activeGmCollaboration?.handleInitiativeEvent(event); },
};
appRoot.innerHTML = '<p class="welcome">Esperando la inicialización del API de TaleSpire…</p>';
if (window.__taleSpireCallbacks) window.__taleSpireCallbacks.connect(taleSpireCallbacks);
else Object.assign(window, taleSpireCallbacks);

function startAfterPageLoad(): void {
  // TaleSpire injects at DOMContentLoaded by default. Absence during module
  // evaluation is not evidence that we are in a standalone browser.
  if (!started && window.TS === undefined) void startBrowserDevelopment().catch(reportStartupFailure);
}
if (document.readyState === "complete") startAfterPageLoad();
else window.addEventListener("load", startAfterPageLoad, { once: true });
