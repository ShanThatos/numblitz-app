// Preloaded into eas-cli 28.5.0 by .eas/workflows/ios-app-store.yml.
//
// Expo can upload a build but can't send a version to Apple's review. This
// signs in to Apple with the App Store Connect key saved in the Expo account
// and prints what App Store Connect holds. It prints no secrets.

const path = require("path");

const root = process.env.EAS_CLI_ROOT;
const APP_ID = "6737863219";

const show = (label, value) =>
  console.log(`${label}: ${JSON.stringify(value, null, 2)}`);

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
  await attempt("Reviews in progress", async () =>
    (await app.getReviewSubmissionsAsync()).map((review) => review.attributes),
  );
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
      await inspect(apple, getRequestContext(ctx.appStore.authCtx));
      process.exit(0);
    } catch (error) {
      console.error(error);
      process.exit(1);
    }
  };
}
