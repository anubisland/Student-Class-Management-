# Android release signing — Student Class Management (`org.elwazir.familyclasses`)

Same pattern as `anubisland/english-coach` (`docs/RELEASE_SETUP.md` there).

## Upload key

The upload keystore (RSA 4096, 30-year validity) lives outside the repo in
`~/.config/student-class-management/` (dir `700`, files `600`):
`release.keystore` and `keystore.properties`. **Back both up to the password
manager** — under Play App Signing a lost upload key can be reset through Play
support, but it is slow.

Its certificate SHA-256 is pinned in `mobile-app/android/upload-cert.sha256`
(public, not a secret). `mobile-app/scripts/verify-upload-signature.sh` fails
the release job unless the AAB and APK are signed with exactly that cert.

## Secrets

Set from the files, without a value ever appearing on a command line:

```bash
cd ~/.config/student-class-management
R=anubisland/Student-Class-Management-
base64 -i release.keystore | tr -d '\n' | gh secret set ANDROID_KEYSTORE_BASE64 --repo $R
sed -n 's/^storePassword=//p' keystore.properties | tr -d '\n' | gh secret set ANDROID_KEYSTORE_PASSWORD --repo $R
sed -n 's/^keyPassword=//p'   keystore.properties | tr -d '\n' | gh secret set ANDROID_KEY_PASSWORD --repo $R
sed -n 's/^keyAlias=//p'      keystore.properties | tr -d '\n' | gh secret set ANDROID_KEY_ALIAS --repo $R
```

## Building

`app/build.gradle` signs release builds only from `ANDROID_KEYSTORE_FILE`,
`ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`.
If any is missing, every release task fails — there is no debug-key fallback.
Debug builds need none of them.

- CI: Actions → **Release** → `build_only: true` builds and verifies the signed
  AAB (`android-release-aab` artifact) and APK without creating a GitHub
  release. Tag pushes and scheduled runs still publish the GitHub release.
- `build-android.yml` (push/PR) builds a debug APK only, since fork PRs cannot
  read the signing secrets.

## Google Play (needs a Play Console account, manual)

Not wired yet. The Play app is `org.elwazir.familyclasses` ("Family Classes"; `com.studentapp` is taken on Play). Create it in Play Console, upload the
first `android-release-aab` by hand under Internal testing, and accept Play App
Signing. Automating later uploads needs a `PLAY_SERVICE_ACCOUNT_JSON` secret and
an upload step like english-coach's `deploy-play.yml`.
