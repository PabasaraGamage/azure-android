# Build the APK without Android Studio

This project includes a GitHub Actions workflow at `.github/workflows/build-apk.yml`.
The APK is built on GitHub's Ubuntu runner, so Android Studio is not required on your PC.

## Browser-only steps

1. Sign in to GitHub and create a new empty repository, for example `az900-practice`.
2. Upload the CONTENTS of this project folder to the repository root. Make sure `.github/workflows/build-apk.yml` is included.
3. Commit the files to the default branch.
4. Open the repository's **Actions** tab.
5. Open **Build AZ-900 Android APK**.
6. Click **Run workflow** -> **Run workflow**.
7. Wait for the build to finish successfully.
8. Open the completed workflow run.
9. Under **Artifacts**, download **AZ900-Practice-APK**.
10. Extract the downloaded ZIP. It contains `AZ900-Practice-debug.apk`.

## Install on Android

Transfer `AZ900-Practice-debug.apk` to your phone and open it. Android may ask you to allow your browser or file manager to install unknown apps. Allow that source only if you trust this APK, install it, and optionally disable the permission again afterward.

This debug APK is intended for personal testing. For public distribution, create a signed release APK/AAB with a private signing key.
