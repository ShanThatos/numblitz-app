// Preloaded into eas-cli 28.5.0 by .eas/workflows/renew-ios-signing.yml.
//
// `eas credentials:configure-build` can only replace a missing distribution
// certificate while someone answers its questions. This makes it do so
// unattended, signed in to Apple with the App Store Connect key that is saved
// in the Expo account. It never revokes a certificate and prints no secrets.

const path = require("path");

const root = process.env.EAS_CLI_ROOT;
const isEasCli = root && (process.argv[1] ?? "").includes("eas-cli");

if (isEasCli) {
  const load = (file) => require(path.join(root, "build/credentials", file));
  const { CredentialsContext } = load("context.js");
  const { SetUpDistributionCertificate } = load(
    "ios/actions/SetUpDistributionCertificate.js",
  );
  const { CreateDistributionCertificate } = load(
    "ios/actions/CreateDistributionCertificate.js",
  );
  const { tryAuthenticateAppStoreWithEasAscApiKeyAsync } = load(
    "ios/actions/AscApiKeyUtils.js",
  );
  const { AppleTeamType } = load("ios/appstore/authenticateTypes.js");

  CredentialsContext.prototype.bestEffortAppStoreAuthenticateAsync =
    async function () {
      this.nonInteractive = true;
    };

  SetUpDistributionCertificate.prototype.runNonInteractiveAsync =
    async function (ctx, current) {
      const signedIn = await tryAuthenticateAppStoreWithEasAscApiKeyAsync(
        ctx,
        this.app,
        AppleTeamType.COMPANY_OR_ORGANIZATION,
      );
      if (!signedIn) throw new Error("Could not sign in to Apple.");

      if (await this.isCurrentCertificateValidAsync(ctx, current)) {
        console.log("The current certificate is still valid.");
        return current;
      }
      const [usable] = await this.getValidDistCertsAsync(ctx);
      if (usable) {
        console.log("Using another valid certificate saved in Expo.");
        return usable;
      }
      return await new CreateDistributionCertificate(this.app.account).runAsync(
        ctx,
      );
    };
}
