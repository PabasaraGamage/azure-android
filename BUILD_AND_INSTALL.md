# Build and install AZ-900 Practice on an Android phone

## Recommended first test: Android Studio + USB

This is the least confusing route because Android Studio builds and installs the debug APK for you.

1. Install the current Android Studio on Windows.
2. Open the `AZ900_Android_Project` folder.
3. Let Gradle sync finish. If Android Studio offers to install Android SDK Platform 35 or other required SDK tools, install them and accept Google's SDK license prompts.
4. On the phone, enable Developer options:
   - Open **Settings > About phone**.
   - Tap **Build number** seven times (the exact menu name can vary by manufacturer).
5. Open **Developer options** and enable **USB debugging**.
6. Connect the phone to the PC by USB and approve the RSA/USB debugging prompt on the phone.
7. In Android Studio, choose the phone from the device selector and click **Run**.
8. Android Studio builds the app, installs it, and opens **AZ-900 Practice** on the phone.

## Build an APK file

1. In Android Studio choose **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
2. After the build finishes, click **locate**.
3. The debug APK is normally:
   `app/build/outputs/apk/debug/app-debug.apk`

The debug APK is suitable for your own testing. For distribution to friends, generate a signed release APK.

## Create a signed release APK

1. Choose **Build > Generate Signed Bundle / APK**.
2. Select **APK**.
3. Create a new keystore if you do not already have one.
4. Keep that keystore and its password safe. Future updates to the same installed app need compatible signing.
5. Select the **release** build and generate the APK.

## Install an APK manually on the phone

On Android 8.0 and newer, permission to install an APK is granted to the app/source that opens the APK. For example, if you download it in Chrome, allow Chrome to install unknown apps; if you open it from Files/My Files, allow that file manager.

Typical route (wording varies by phone):
**Settings > Apps > Special app access > Install unknown apps > [Chrome or Files] > Allow from this source**.

Then tap the APK again and choose **Install**.

For security, turn **Allow from this source** back off after installation if you do not need it regularly.

Some company-managed phones, carrier builds, parental controls, or manufacturer security settings can block sideloading. In that case the setting may be unavailable or disabled.
