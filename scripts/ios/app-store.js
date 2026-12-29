// Preloaded into eas-cli 28.5.0 by .eas/workflows/ios-app-store.yml.
//
// Expo can upload a build but can't send a version to Apple's review. This
// signs in to Apple with the App Store Connect key saved in the Expo account
// and prints what App Store Connect holds. With SUBMIT_VERSION and SUBMIT_BUILD
// set, it first sends that build to review. SUBMIT_NOTE is the id of our note to
// the reviewers: the migration let_apples_reviewers_sign_in explains it. With
// SUBMIT_MEMBERSHIP the subscription goes to review with it. It prints no secrets.

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const root = process.env.EAS_CLI_ROOT;
const APP_ID = "6737863219";
const SITE = "https://numblitz.app";

// One folder for each screen size, named as Apple names it.
const PICTURES = path.join(__dirname, "../../store/pictures");

// The monthly membership, and the picture of its page that only reviewers see.
const MEMBERSHIP_GROUP = "22764872";
const MEMBERSHIP_PICTURE = path.join(__dirname, "../../store/membership.jpg");

// The library's objects carry the private key they were fetched with, also when
// nested inside another object's attributes. Print none of them.
const withoutModels = (_, value) =>
  value && typeof value === "object" && "context" in value
    ? "(not shown)"
    : value;

const show = (label, value) =>
  console.log(`${label}: ${JSON.stringify(value, withoutModels, 2)}`);

async function attempt(label, get) {
  try {
    show(label, await get());
  } catch (error) {
    console.log(`${label}: could not read (${error.message})`);
  }
}

async function inspect(apple, context) {
  const app = await apple.App.infoAsync(context, { id: APP_ID });
  const versions = await app.getAppStoreVersionsAsync();
  for (const version of versions) {
    show("Version", {
      id: version.id,
      ...version.attributes,
      build: undefined,
    });
    await attempt("Version build", async () => {
      const build = await version.getBuildAsync();
      return build && { id: build.id, version: build.attributes.version };
    });
    await attempt("Texts", async () =>
      Promise.all(
        (await version.getLocalizationsAsync()).map(async (text) => ({
          ...text.attributes,
          screenshots: (await text.getAppScreenshotSetsAsync()).map((set) => [
            set.attributes.screenshotDisplayType,
            set.attributes.appScreenshots?.length,
          ]),
        })),
      ),
    );
    await attempt("Review details filled in", async () => {
      const detail = await version.getAppStoreReviewDetailAsync();
      return (
        detail &&
        Object.fromEntries(
          Object.entries(detail.attributes).map(([key, value]) => [
            key,
            typeof value === "boolean" ? value : Boolean(value),
          ]),
        )
      );
    });
  }
  await attempt("Name and subtitle", async () => {
    const info =
      (await app.getEditAppInfoAsync()) ?? (await app.getLiveAppInfoAsync());
    return (await info.getLocalizationsAsync()).map(
      ({ attributes }) => attributes,
    );
  });
  await attempt("Builds", async () =>
    (await app.getBuildsAsync()).map((build) => ({
      id: build.id,
      ...build.attributes,
      iconAssetToken: undefined,
    })),
  );
  await attempt("Age rating", async () => {
    const info =
      (await app.getEditAppInfoAsync()) ?? (await app.getLiveAppInfoAsync());
    return (await info.getAgeRatingDeclarationAsync()).attributes;
  });
  await attempt("Membership", async () => {
    const found = await readMembership(context);
    return {
      product: stateOf(found.product),
      group: found.groupVersions.map(stateOf),
      versions: found.versions.map(stateOf),
      picture: stateOf(found.picture) ?? null,
      onSale: await readSale(context, found.product),
    };
  });
  await attempt("Reviews in progress", async () =>
    (await app.getReviewSubmissionsAsync()).map((review) => review.attributes),
  );
}

const WHATS_NEW = `- Learn has three parts now: mental math, concepts and problem solving, with more than 100 topics.
- For members: weekly competitions in number sense and general math, for grades 3 to 8.
- General math questions can have drawings, such as triangles, clocks and graphs.
- After a test, go over every question and see how to solve it.
- For members: an AI math tutor. Type a problem or take a photo of it, and it guides you to the answer.
- A new look, and an easier keypad.`;

// Apple changes the name, subtitle, description and keywords only with a new version.
const NAME = "NumBlitz: Competition Math";
const SUBTITLE = "Number sense & mental math";
// Words of the name and subtitle count already. Names of contests aren't allowed.
const KEYWORDS =
  "contest,tricks,practice,quiz,elementary,middle school,fractions,algebra,geometry,word problems,test";
const DESCRIPTION = `Competition math for grades 3 to 8. NumBlitz helps students get ready for number sense and general math contests, one idea at a time.

LEARN STEP BY STEP
More than 100 topics, each with worked examples:
- Mental math: multiply by 11, square numbers ending in 5, add long sums in seconds
- Concepts: fractions, percents, algebra, geometry, probability and more
- Problem solving: strategies for counting, word problems, geometry and equations

PRACTICE WITHOUT LIMITS
Every quiz has new problems. Race the clock, or practice without one. Miss a problem, and see how to solve that exact one.

FIND HELP FAST
Type a problem or a topic, and see how to solve it.

COMPETE EVERY WEEK
For members: take virtual competitions at home in number sense and general math. See your score right away, and your rank after the competition ends. Then go over every question and its solution. A parent signs up their student with an email address.

SEE YOUR PROGRESS
Know which topics are done and which come next.

No ads. Topics and quizzes need no account.

Terms of use: https://www.apple.com/legal/internet-services/itunes/dev/stdeula/`;

// Apple lets this one, above the description, change at any time.
const PROMOTIONAL_TEXT =
  "Competition math for grades 3 to 8: learn mental math, concepts and problem solving, and practice with endless new problems. For members: weekly competitions from home.";

// Apple added these questions after version 1.0. NumBlitz has no ads, chat,
// posts from users, location sharing or web browsing.
const NEW_AGE_RATING_ANSWERS = {
  advertising: false,
  ageAssurance: false,
  datingAndRelationships: false,
  gunsOrOtherWeapons: "NONE",
  healthOrWellnessTopics: false,
  messagingAndChat: false,
  parentalControls: false,
  sharedLocation: false,
  socialMedia: false,
  socialMediaAgeRestricted: false,
  userGeneratedContent: false,
};

// The weekly competitions, which are a small part of the app.
const CONTESTS = "INFREQUENT_OR_MILD";

// For what the library doesn't know, and to change one text without the others.
async function send(context, method, path, data) {
  const response = await fetch(
    `https://api.appstoreconnect.apple.com/v1/${path}`,
    {
      method,
      headers: {
        Authorization: `Bearer ${await context.token.getToken()}`,
        "Content-Type": "application/json",
      },
      body: data && JSON.stringify({ data }),
    },
  );
  const answer = await response.text();
  if (!response.ok) {
    throw Object.assign(
      new Error(`Apple refused ${method} ${path}: ${answer}`),
      { status: response.status },
    );
  }
  return answer ? JSON.parse(answer).data : undefined;
}

const get = (context, path) => send(context, "GET", path);

const patch = (context, type, id, attributes) =>
  send(context, "PATCH", `${type}/${id}`, { type, id, attributes });

/** What the reviewers need to try everything. It works once, so ask for it only when it is used. */
async function takeNote(id) {
  const env = require("../../eas.json").build.production.env;
  const response = await fetch(
    `${env.EXPO_PUBLIC_SUPABASE_API_URL}/rest/v1/rpc/take_review_note`,
    {
      method: "POST",
      headers: {
        apikey: env.EXPO_PUBLIC_SUPABASE_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ note_id: id }),
    },
  );
  const [found] = response.ok ? await response.json() : [];
  if (!found) throw new Error("The note to the reviewers is gone or too old.");
  return found;
}

async function tellReviewers(context, version, live, id) {
  const { note, account, password } = await takeNote(id);
  const attributes = {
    notes: note,
    demoAccountName: account,
    demoAccountPassword: password,
    demoAccountRequired: true,
  };
  const detail = await version.getAppStoreReviewDetailAsync();
  if (detail) {
    await patch(context, "appStoreReviewDetails", detail.id, attributes);
  } else {
    const { contactFirstName, contactLastName, contactPhone, contactEmail } = (
      await live.getAppStoreReviewDetailAsync()
    ).attributes;
    await send(context, "POST", "appStoreReviewDetails", {
      type: "appStoreReviewDetails",
      attributes: {
        contactFirstName,
        contactLastName,
        contactPhone,
        contactEmail,
        ...attributes,
      },
      relationships: {
        appStoreVersion: { data: { type: "appStoreVersions", id: version.id } },
      },
    });
  }
  console.log("Wrote the note to the reviewers.");
}

async function promote(apple, context) {
  const app = await apple.App.infoAsync(context, { id: APP_ID });
  const versions = await app.getAppStoreVersionsAsync();
  const live = versions.find(
    ({ attributes }) => attributes.appStoreState === "READY_FOR_SALE",
  );
  const waiting = versions.find(
    ({ attributes }) => attributes.appStoreState === "WAITING_FOR_REVIEW",
  );
  for (const version of [live, waiting].filter(Boolean)) {
    for (const { id } of await version.getLocalizationsAsync()) {
      await patch(context, "appStoreVersionLocalizations", id, {
        promotionalText: PROMOTIONAL_TEXT,
      });
    }
    const { versionString } = version.attributes;
    console.log(`Changed the promotional text of ${versionString}.`);
  }
}

async function replacePictures(text) {
  const sets = await text.getAppScreenshotSetsAsync();
  for (const size of fs.readdirSync(PICTURES).sort()) {
    const set =
      sets.find((old) => old.attributes.screenshotDisplayType === size) ??
      (await text.createAppScreenshotSetAsync({ screenshotDisplayType: size }));
    for (const picture of set.attributes.appScreenshots ?? []) {
      await picture.deleteAsync();
    }
    // One after the other, because Apple shows them in the order they arrive.
    for (const file of fs.readdirSync(path.join(PICTURES, size)).sort()) {
      await set.uploadScreenshot({ filePath: path.join(PICTURES, size, file) });
    }
    console.log(`Replaced the pictures for ${size}.`);
  }
}

// Only one version can wait at a time. A newer one takes its place, unless Apple
// has already started to look at it.
async function withdrawWaiting(app) {
  const waiting = await app.getInProgressReviewSubmissionAsync();
  if (!waiting) return;
  if (waiting.attributes.state !== "WAITING_FOR_REVIEW") {
    throw new Error(`A review is already ${waiting.attributes.state}.`);
  }
  await waiting.cancelSubmissionAsync();
  // Apple takes a moment. Until then the version can't be changed.
  for (let tries = 0; tries < 30; tries++) {
    await new Promise((resolve) => setTimeout(resolve, 10_000));
    const reviews = await app.getReviewSubmissionsAsync();
    const { state } = reviews.find(({ id }) => id === waiting.id).attributes;
    console.log(`The version that was waiting is now ${state}.`);
    if (state === "COMPLETE") return;
  }
  throw new Error("Apple hasn't withdrawn the version that was waiting.");
}

const PICTURE_TYPE = "subscriptionAppStoreReviewScreenshots";
// The last three are for another try.
const CAN_BE_SENT = [
  "PREPARE_FOR_SUBMISSION",
  "READY_FOR_REVIEW",
  "REJECTED",
  "DEVELOPER_REJECTED",
];

/** The subscription as Apple has it now. */
async function readMembership(context) {
  const group = `subscriptionGroups/${MEMBERSHIP_GROUP}`;
  const products = await get(context, `${group}/subscriptions`);
  if (products.length !== 1) {
    throw new Error(`Expected one subscription, not ${products.length}.`);
  }
  const [product] = products;
  const path = `subscriptions/${product.id}`;
  return {
    product,
    groupVersions: await get(context, `${group}/versions`),
    versions: await get(context, `${path}/versions`),
    picture: await get(context, `${path}/appStoreReviewScreenshot`).catch(
      (error) => {
        if (error.status === 404) return null;
        throw error;
      },
    ),
  };
}

// Where people can buy the subscription, for each way to pay.
async function readSale(context, product) {
  const plans = await get(
    context,
    `subscriptions/${product.id}/planAvailabilities`,
  );
  return Promise.all(
    plans.map(async ({ id, attributes }) => {
      const places = await get(
        context,
        `subscriptionPlanAvailabilities/${id}/availableTerritories?limit=200`,
      );
      return {
        id,
        ...attributes,
        territories: places.map((place) => place.id),
      };
    }),
  );
}

const isOnSale = (plan) =>
  plan.availableInNewTerritories || plan.territories.length > 0;

async function takeOffSale(context) {
  const { product } = await readMembership(context);
  const plans = await readSale(context, product);
  if (!plans.length) {
    throw new Error("Apple doesn't say where the membership is on sale.");
  }
  const type = "subscriptionPlanAvailabilities";
  for (const { id } of plans.filter(isOnSale)) {
    await send(context, "PATCH", `${type}/${id}`, {
      type,
      id,
      attributes: { availableInNewTerritories: false },
      relationships: { availableTerritories: { data: [] } },
    });
  }
  if ((await readSale(context, product)).some(isOnSale)) {
    throw new Error("The membership is still on sale.");
  }
  console.log("The membership is off sale.");
}

// Can't be undone. The price must never show while nobody may buy.
async function release(apple, context, versionString) {
  const app = await apple.App.infoAsync(context, { id: APP_ID });
  const version = (await app.getAppStoreVersionsAsync()).find(
    ({ attributes }) => attributes.versionString === versionString,
  );
  const state = version?.attributes.appStoreState;
  if (state !== "PENDING_DEVELOPER_RELEASE") {
    throw new Error(`${versionString} can't be released: ${state}.`);
  }
  await takeOffSale(context);
  await send(context, "POST", "appStoreVersionReleaseRequests", {
    type: "appStoreVersionReleaseRequests",
    relationships: {
      appStoreVersion: { data: { type: "appStoreVersions", id: version.id } },
    },
  });
  console.log(`${versionString} is released.`);
}

const stateOf = (thing) =>
  thing?.attributes.state ?? thing?.attributes.assetDeliveryState?.state;

/** Gives what has to be in the submission beside the app version. */
async function prepareMembership(context) {
  const found = await readMembership(context);
  const { id } = found.product;

  // Without a picture it can't be reviewed. One that isn't complete is from a
  // try that broke off.
  if (stateOf(found.picture) !== "COMPLETE") {
    const bytes = fs.readFileSync(MEMBERSHIP_PICTURE);
    const type = PICTURE_TYPE;
    if (found.picture) {
      await send(context, "DELETE", `${type}/${found.picture.id}`);
    }
    const picture = await send(context, "POST", type, {
      type,
      attributes: { fileName: "membership.jpg", fileSize: bytes.length },
      relationships: { subscription: { data: { type: "subscriptions", id } } },
    });
    for (const part of picture.attributes.uploadOperations) {
      const { method, url, offset, length, requestHeaders } = part;
      const sent = await fetch(url, {
        method,
        headers: Object.fromEntries(
          requestHeaders.map(({ name, value }) => [name, value]),
        ),
        body: bytes.subarray(offset, offset + length),
      });
      if (!sent.ok) throw new Error(`The picture failed: ${sent.status}`);
    }
    await patch(context, type, picture.id, {
      uploaded: true,
      sourceFileChecksum: crypto.createHash("md5").update(bytes).digest("hex"),
    });
    for (let tries = 0; ; tries++) {
      const state = stateOf(await get(context, `${type}/${picture.id}`));
      if (state === "COMPLETE") break;
      if (state === "FAILED" || tries === 30) {
        throw new Error(`Apple didn't take the picture: ${state}.`);
      }
      await new Promise((resolve) => setTimeout(resolve, 5_000));
    }
    console.log("Sent the picture of the membership page.");
  }

  return [
    [found.groupVersions, "subscriptionGroupVersion"],
    [found.versions, "subscriptionVersion"],
  ].map(([versions, relationship]) => {
    const ready = versions.filter((x) => CAN_BE_SENT.includes(stateOf(x)));
    if (ready.length !== 1) {
      throw new Error(
        `Not one ${relationship} to send: ${JSON.stringify(versions.map(stateOf))}.`,
      );
    }
    return [relationship, { type: `${relationship}s`, id: ready[0].id }];
  });
}

/**
 * Makes the submission hold exactly these parts, whatever an earlier try left
 * there. Stops before anything is sent if Apple refuses one.
 */
async function fillReview(context, review, parts) {
  const names = "appStoreVersion,subscriptionGroupVersion,subscriptionVersion";
  const isOf = (item, [name, { id }]) =>
    item.relationships?.[name]?.data?.id === id;
  const read = async () => {
    const items = await get(
      context,
      `reviewSubmissions/${review.id}/items?include=${names}&limit=50`,
    );
    return {
      missing: parts.filter((part) => !items.some((item) => isOf(item, part))),
      extra: items.filter((item) => !parts.some((part) => isOf(item, part))),
    };
  };
  const before = await read();
  for (const { id } of before.extra) {
    await send(context, "DELETE", `reviewSubmissionItems/${id}`);
  }
  for (const [name, data] of before.missing) {
    await send(context, "POST", "reviewSubmissionItems", {
      type: "reviewSubmissionItems",
      relationships: {
        reviewSubmission: {
          data: { type: "reviewSubmissions", id: review.id },
        },
        [name]: { data },
      },
    });
  }
  const { missing, extra } = await read();
  if (missing.length || extra.length) {
    throw new Error(
      `The submission isn't right: ${JSON.stringify({ missing, extra })}.`,
    );
  }
}

async function submit(
  apple,
  context,
  {
    SUBMIT_VERSION: versionString,
    SUBMIT_BUILD: buildNumber,
    SUBMIT_NOTE,
    SUBMIT_MEMBERSHIP,
  },
) {
  const app = await apple.App.infoAsync(context, { id: APP_ID });

  const build = (await app.getBuildsAsync()).find(
    (candidate) => candidate.attributes.version === buildNumber,
  );
  if (build?.attributes.processingState !== "VALID") {
    throw new Error(`Apple hasn't finished processing build ${buildNumber}.`);
  }
  if (build.attributes.usesNonExemptEncryption !== false) {
    throw new Error(
      "The build doesn't say that it uses only exempt encryption.",
    );
  }

  // First, because the product can have a problem of its own.
  const membership = SUBMIT_MEMBERSHIP ? await prepareMembership(context) : [];
  await withdrawWaiting(app);

  // Apple refuses the filters in the library's own helpers for this.
  const versions = await app.getAppStoreVersionsAsync();
  const version =
    versions.find(
      (candidate) => candidate.attributes.versionString === versionString,
    ) ??
    // Apple allows only one version that isn't live, so a withdrawn one gets the new number.
    versions.find(
      ({ attributes }) => attributes.appStoreState === "DEVELOPER_REJECTED",
    ) ??
    (await apple.AppStoreVersion.createAsync(context, {
      id: APP_ID,
      versionString,
      platform: "IOS",
    }));
  if (version.attributes.appStoreState === "READY_FOR_SALE") {
    throw new Error(`${versionString} is already live.`);
  }
  // Once Apple approves the subscription, the App Store can show its price. While
  // nobody may buy it, take it off sale first, then release the version by hand.
  await version.updateAsync({
    versionString,
    releaseType: SUBMIT_MEMBERSHIP ? "MANUAL" : "AFTER_APPROVAL",
  });

  // An update blanks every text it leaves out, so carry over the live ones.
  const live = versions.find(
    ({ attributes }) => attributes.appStoreState === "READY_FOR_SALE",
  );
  const liveTexts = await live.getLocalizationsAsync();
  for (const text of await version.getLocalizationsAsync()) {
    const { locale } = text.attributes;
    const same = liveTexts.find((old) => old.attributes.locale === locale);
    if (!same?.attributes.description) {
      throw new Error(`The live version has no ${locale} description to keep.`);
    }
    await text.updateAsync({
      ...same.attributes,
      description: DESCRIPTION,
      keywords: KEYWORDS,
      promotionalText: PROMOTIONAL_TEXT,
      supportUrl: `${SITE}/support`,
      whatsNew: WHATS_NEW,
    });
    await replacePictures(text);
  }
  await version.updateBuildAsync({ buildId: build.id });
  if (SUBMIT_NOTE) await tellReviewers(context, version, live, SUBMIT_NOTE);

  const info = await app.getEditAppInfoAsync();
  for (const text of await info.getLocalizationsAsync()) {
    await text.updateAsync({
      ...text.attributes,
      name: NAME,
      subtitle: SUBTITLE,
      privacyPolicyUrl: `${SITE}/privacy`,
    });
  }
  const rating = await info.getAgeRatingDeclarationAsync();
  const unanswered = Object.fromEntries(
    Object.entries(NEW_AGE_RATING_ANSWERS).filter(
      ([question]) => rating.attributes[question] === null,
    ),
  );
  if (rating.attributes.contests === "NONE") unanswered.contests = CONTESTS;
  if (Object.keys(unanswered).length) {
    await patch(context, "ageRatingDeclarations", rating.id, unanswered);
  }

  const reviews = await app.getReviewSubmissionsAsync();
  const review =
    reviews.find(({ attributes }) => attributes.state === "READY_FOR_REVIEW") ??
    (await app.createReviewSubmissionAsync({ platform: "IOS" }));
  await fillReview(context, review, [
    ["appStoreVersion", { type: "appStoreVersions", id: version.id }],
    ...membership,
  ]);
  await review.submitForReviewAsync();
  console.log(`Sent ${versionString} (build ${buildNumber}) to review.`);
}

if (root && (process.argv[1] ?? "").includes("eas-cli")) {
  const load = (file) => require(path.join(root, "build/credentials", file));
  const { CredentialsContext } = load("context.js");
  const { SetUpDistributionCertificate } = load(
    "ios/actions/SetUpDistributionCertificate.js",
  );
  const { tryAuthenticateAppStoreWithEasAscApiKeyAsync } = load(
    "ios/actions/AscApiKeyUtils.js",
  );
  const { AppleTeamType } = load("ios/appstore/authenticateTypes.js");
  const { getRequestContext } = load("ios/appstore/authenticate.js");
  const apple = require(
    require.resolve("@expo/apple-utils", { paths: [root] }),
  );

  CredentialsContext.prototype.bestEffortAppStoreAuthenticateAsync =
    async function () {
      this.nonInteractive = true;
    };

  // The first step of the command that needs Apple. Do our work here and stop,
  // so the signing setup itself stays as it is.
  SetUpDistributionCertificate.prototype.runAsync = async function (ctx) {
    try {
      const signedIn = await tryAuthenticateAppStoreWithEasAscApiKeyAsync(
        ctx,
        this.app,
        AppleTeamType.COMPANY_OR_ORGANIZATION,
      );
      if (!signedIn) throw new Error("Could not sign in to Apple.");
      const context = getRequestContext(ctx.appStore.authCtx);
      const { SUBMIT_VERSION, SUBMIT_BUILD, PROMOTE, RELEASE } = process.env;
      try {
        if (PROMOTE) await promote(apple, context);
        if (PROMOTE) {
          // Once: never print the note, it has the reviewers' codes.
          const app = await apple.App.infoAsync(context, { id: APP_ID });
          const version = (await app.getAppStoreVersionsAsync()).find(
            ({ attributes }) => attributes.versionString === "1.4.0",
          );
          const detail = await version.getAppStoreReviewDetailAsync();
          const old =
            "It opens the math tutor, practice tests and a list of tricks to practice.";
          const { notes } = detail.attributes;
          if (notes.split(old).length !== 2) throw new Error("Other note.");
          const better = notes.replace(
            old,
            "It opens the math tutor, the weekly competitions, practice tests and a list of tricks to practice.",
          );
          await patch(context, "appStoreReviewDetails", detail.id, {
            notes: better,
          });
          const now = await version.getAppStoreReviewDetailAsync();
          console.log("Note is new:", now.attributes.notes === better);
        }
        if (RELEASE) await release(apple, context, RELEASE);
        if (SUBMIT_VERSION && SUBMIT_BUILD) {
          await submit(apple, context, process.env);
        }
      } finally {
        await inspect(apple, context);
      }
      process.exit(0);
    } catch (error) {
      // Not the error itself: it can hold objects that carry the key.
      console.error(error.stack);
      console.error(JSON.stringify(error.data?.errors, withoutModels));
      process.exit(1);
    }
  };
}
