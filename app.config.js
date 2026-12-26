const config = require('./app.json');

// Locally the Firebase native config files sit on disk (gitignored). On EAS
// Build, file environment variables (`eas env:create`) supply their paths
// instead — same approach as cheap. See specs/009-ios-deployment.md.
config.expo.ios.googleServicesFile =
  process.env.GOOGLE_SERVICE_INFO_PLIST ?? config.expo.ios.googleServicesFile;
config.expo.android.googleServicesFile =
  process.env.GOOGLE_SERVICES_JSON ?? config.expo.android.googleServicesFile;

module.exports = config;
