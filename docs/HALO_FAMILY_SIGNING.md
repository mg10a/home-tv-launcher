# Halo Family automatic signing

Only promote reviewed source to release/halo-family. This is the signing trust boundary. Anyone able to change the workflow on this branch could misuse the key. Restrict write access accordingly. The environment allows only this exact branch. No tags, PR jobs or development builds need signing credentials.

A push matching the Android workflow paths triggers tests and an unsigned Family build. A fresh runner downloads only that run's unsigned artifact, checks the package and manifest, signs with the environment secrets and verifies the 4.3.0 signer before uploading Halo-Family-VERSION-signed. No checkout or project code runs in the signing job. No releases or store publications are made. Never install the unsigned or debug artifacts as Family updates.

For each new version, increment versionCode and versionName in app/build.gradle, test the feature branch, review the workflow diff and promote the approved commit to the release branch. Preserve signing automation when merging future changes. Keep the existing private offline recovery files separate. The environment uses HALO_FAMILY_KEYSTORE_BASE64 and HALO_FAMILY_PASSWORD. Never print their values or put them in the repository. A failed signing check must stop delivery. Restore from the matching backup if necessary, never generate a replacement identity.
