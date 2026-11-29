// Public settings for Google sign-in and Drive sync.
// These values are public identifiers, not secrets.
//
// Google Cloud setup:
//   1. Enable the Google Drive API.
//   2. Create an OAuth client ID (Web application).
//   3. Authorized JavaScript origin (for your own project): https://shayeylonrobinson.github.io
//      The values below are from the original demo project, registered for mdrdannyr.github.io.
//   4. Create an API key restricted to the Google Picker API and your HTTP referrer.
window.APP_CONFIG = {
  googleClientId: "1018863696965-np77av63b1l6hdfk63t2h0lkmnnelte9.apps.googleusercontent.com",
  googleDriveApiKey: "AIzaSyBav-jQflfQ8mHj0uJQbRywUebqvQpGIn8",
  driveFolderName: "Sopheed",
  driveFileName: "feeding-data.json"
};
