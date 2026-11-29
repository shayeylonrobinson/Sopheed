// Public settings for Google sign-in and Drive sync.
// These values are public identifiers, not secrets.
//
// Google Cloud setup:
//   1. Enable the Google Drive API.
//   2. Create an OAuth client ID (Web application).
//   3. Authorized JavaScript origin: https://shayeylonrobinson.github.io
//   4. Create an API key restricted to the Google Picker API and your HTTP referrer.
window.APP_CONFIG = {
  googleClientId: "YOUR_GOOGLE_CLIENT_ID",
  googleDriveApiKey: "YOUR_GOOGLE_API_KEY",
  driveFolderName: "Sopheed",
  driveFileName: "feeding-data.json"
};
