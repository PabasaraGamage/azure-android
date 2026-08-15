# AZ-900 Practice — Android project

This Android project embeds the cleaned offline HTML/CSS/JavaScript AZ-900 practice platform in a native Android WebView.

## What is included
- 524 source question records in the bundled bank.
- 333 exam-ready/scorable records used by the current exam generator.
- Standalone bullet/dot artifacts left by PDF option extraction have been removed from the displayed question prompts.
- All question data and question images are bundled in `app/src/main/assets/www/`; normal practice exams work offline.
- Reference links open in the phone's normal browser and therefore require internet access.

## Build an installable APK with Android Studio
1. Install Android Studio on Windows.
2. Open this `AZ900_Android_Project` folder.
3. Allow Gradle sync to complete. If Android Studio asks to install Android SDK Platform 35, accept the SDK installation and license prompts.
4. Choose **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
5. When the build completes, click **locate** in the Android Studio notification.
6. The debug APK is normally under `app/build/outputs/apk/debug/app-debug.apk`.

## Install directly from Android Studio instead
1. Enable Developer options and USB debugging on the Android phone.
2. Connect the phone by USB and approve the debugging prompt on the phone.
3. Select the phone in Android Studio and click Run.

## Release build
For a shareable release build, use **Build > Generate Signed Bundle / APK**, choose **APK**, create/choose a keystore, and generate a signed release APK. Keep the keystore safe because future updates to the same installed app must be signed consistently.
