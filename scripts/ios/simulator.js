// Makes a simulated device that is quick from its first start, starts it and prints its id.
//   node scripts/ios/simulator.js "iPhone 17" [runtime]
//
// iOS starts about 380 services on a new device. On GitHub's small Macs they kept every processor busy for over 7
// minutes, in which the app stalled as it never would on a phone. Those below have nothing to do with this app.
// How they are switched off, and what each is for: https://github.com/MobAI-App/simslim
// Needed, so never here: sharingd (share screen), gamed and assistantd (Apple's test tool), assetsd (photos), and
// storekitd, akd and ams… (buying).
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const OFF = `
  PosterBoard chronod liveactivitiesd navd linkd
  assistant_cdmd assistant_service siriactionsd siriinferenced siriknowledged sirittsd siri.context.service
  siri.acousticsignature corespeechd voiced voicebankingd speechmodeltrainingd intelligenceplatformd
  intelligencecontextd intelligenceflowd intelligencetasksd generativeexperiencesd knowledgeconstructiond
  naturallanguaged textunderstandingd modelcatalogd modelmanagerd mlhostd mlruntimed suggestd parsecd parsec-fbf
  proactiveeventtrackerd
  searchd searchtoold spotlightknowledged spotlightknowledged.updater corespotlightservice
  cloudd cloudphotod ckdiscretionaryd cloudsettingssyncagent bird syncdefaultsd cdpd sosd SecureBackupDaemon
  icloudmailagent icloudsubscriptionoptimizerd communicationtrustd
  apsd itunescloudd videosubscriptionsd musicd
  email.maild exchangesyncd dataaccess.dataaccessd calaccessd remindd contactsd contacts.postersyncd peopled
  SafariBookmarksSyncAgent Safari.History Safari.passwordbreachd WebBookmarks.webbookmarksd webkit.adattributiond
  webkit.webpushd
  familycircled FamilyControlsAgent familynotification askpermissiond asktod ScreenTimeAgent
  ScreenTimeSettingsAgent UsageTrackingAgent
  healthd healthappd healthcontentd healtheventsd healthrecordsd finhealthd homed homeeventsd fitcore
  fitcore.session fitnesscoachingd fitnessintelligenced activityawardsd activitysharingd
  photoanalysisd photosface mediaanalysisd mediaanalysisd.service mediastream.mstreamd medialibraryd
  newsd weatherd Maps.mapssyncd Maps.mapspushd Maps.geocorrectiond maps.destinationd MapKit.SnapshotService
  jetpackassetd tipsd gamesaved GameController.gamecontrollerd
  identityservicesd ids_simd imautomatichistorydeletionagent imcore.imtransferagent
  imdpersistence.IMDPersistenceAgent facetimemessagestored telephonyutilities.callservicesd
  rapportd companiond carkitd wcd tvremoted avatarsd stickersd sociallayerd announced findmy.findmylocated
  ap.adprivacyd ap.promotedcontentd diagnosticextensionsd feedbackd rtcreportingd securityuploadd geoanalyticsd
  triald followupd purplebuddy.budd devicecheckd
  remotemanagementd RemoteManagementAgent managedassetsd
  merchantd coreidvd businessservicesd deviceaccessd replicatord ind storagedatad StatusKitAgent countryd
  mobileassetd accessibility.axassetsd ClipServices.clipserviced
`
  .trim()
  .split(/\s+/);

const simctl = (...args) =>
  execFileSync("xcrun", ["simctl", ...args], { encoding: "utf8" });

const newestRuntime = () =>
  JSON.parse(simctl("list", "runtimes", "-j"))
    .runtimes.filter((x) => x.platform === "iOS" && x.isAvailable)
    .at(-1).identifier;

const [device, runtime = newestRuntime()] = process.argv.slice(2);
const started = Date.now();
const udid = simctl("create", "test", device, runtime).trim();

// Where the simulator keeps what `launchctl disable` switched off. It reads this when it starts.
const folder = `/private/var/tmp/com.apple.CoreSimulator.SimDevice.${udid}`;
fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
const entries = OFF.map((x) => `<key>com.apple.${x}</key><true/>`).join("\n");
fs.writeFileSync(
  path.join(folder, "disabled.plist"),
  `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
${entries}
</dict></plist>
`,
);

simctl("bootstatus", udid, "-b");
const running = simctl("spawn", udid, "launchctl", "list")
  .split("\n")
  .map((line) => line.split("\t").at(-1).replace("com.apple.", ""));
const still = OFF.filter((x) => running.includes(x));
console.error(
  `${runtime} started in ${Math.round((Date.now() - started) / 1000)}s with ${running.length} services`,
);
if (still.length)
  console.error(`::warning::Still switched on: ${still.join(" ")}`);
console.log(udid);
