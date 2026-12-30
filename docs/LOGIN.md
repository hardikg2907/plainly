# Login and saved progress

This is for the owner of the site and for someone who makes a copy of it.

## What it is
The site is static and works fully without an account. A reader can sign in with Google. Their progress is then also saved through `/api` on Vercel, in one Firestore document for each reader. The browser stays the first place where progress is saved.

- `server/` is the code behind `/api`. `npm run build` bundles it into `build-server/api.js`, and `api/index.js` loads it.
- `src/account/` is the part in the browser.
- We store Google's id and the progress. We store no name, email or picture.

Without the keys below, the build has no login: no button, no `/privacy`, `/terms` or `/signed-in`, and `/api/` answers 404.

## Run it on your computer
No keys and no account are needed. Google is pretended, and the accounts live in memory, so they are gone when the server stops.

```sh
PLAINLY_LOGIN=pretend npm run dev
```

For the built site, set it for both commands:

```sh
PLAINLY_LOGIN=pretend npm run build && PLAINLY_LOGIN=pretend npm run preview
```

To sign in as a second person, set the cookie `plainly-pretend-as` in the browser to another short word. `PLAINLY_LOGIN=pretend` stops a build on Vercel.

## The keys
`.env.example` has the same list. Never write a real value into a file of the repo.

| Key | What it is | Where it comes from |
|---|---|---|
| `GOOGLE_CLIENT_ID` | the sign-in client | Google console, the web client |
| `GOOGLE_CLIENT_SECRET` | its secret | the same place |
| `BETTER_AUTH_SECRET` | encrypts the session cookie, at least 32 characters | `openssl rand -base64 32` |
| `GCP_PROJECT_ID` | the project with Firestore | Google console |
| `GCP_WORKLOAD_PROVIDER` | `projects/NUMBER/locations/global/workloadIdentityPools/vercel/providers/vercel` | the commands below |
| `GCP_SERVICE_ACCOUNT` | the email of the service account | the commands below |
| `GCP_KEY` | instead of the two lines above: the JSON of a key file, on one line | the simple way below |
| `VITE_CONTACT` | the public contact address | a Google Group that you manage |
| `LOGIN_ORIGIN` | optional: the address of a test site | you |
| `CRON_SECRET` | lets the daily clean-up run, which deletes accounts that nobody visited for 3 years, and the notes of deleted accounts | `openssl rand -base64 32` |
| `FIRESTORE_EMULATOR_HOST` | tests only | the Firestore emulator |

A build with some of the keys but not all stops and names the missing ones. A Vercel preview without `LOGIN_ORIGIN` has no login, because Google does not know its address.

## Set it up
Nobody has run these steps or commands yet. They follow [Vercel's guide for Google Cloud](https://vercel.com/docs/oidc/gcp) and Google's command reference. Use a private Google account, not one from work.

### 1. A Google Cloud project and the database
Do not add a payment card. Set your own values first:

```sh
PROJECT=plainly-login                 # must be free; this is GCP_PROJECT_ID
TEAM=your-vercel-team-slug            # from the address of your Vercel team
VERCEL_PROJECT=learnplainly

gcloud projects create $PROJECT
gcloud config set project $PROJECT
gcloud services enable firestore.googleapis.com iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com
gcloud firestore databases create --location=asia-south1 --type=firestore-native
gcloud iam service-accounts create vercel --display-name="Vercel"
gcloud projects add-iam-policy-binding $PROJECT \
  --member="serviceAccount:vercel@$PROJECT.iam.gserviceaccount.com" \
  --role=roles/datastore.user \
  --condition="expression=resource.name==\"projects/$PROJECT/databases/(default)\",title=one-database"
```

The region of the database can't change later.

### 2. Login without a key file
Vercel gives each function a short-lived identity, and Google Cloud accepts it. This lets only the production site of one project use the service account. In Vercel, the project's OIDC issuer mode must be "Team".

```sh
NUMBER=$(gcloud projects describe $PROJECT --format='value(projectNumber)')
SUBJECT="owner:$TEAM:project:$VERCEL_PROJECT:environment:production"

gcloud iam workload-identity-pools create vercel --location=global --display-name="Vercel"
gcloud iam workload-identity-pools providers create-oidc vercel \
  --location=global --workload-identity-pool=vercel \
  --issuer-uri="https://oidc.vercel.com/$TEAM" \
  --allowed-audiences="https://vercel.com/$TEAM" \
  --attribute-mapping="google.subject=assertion.sub" \
  --attribute-condition="assertion.sub=='$SUBJECT'"
gcloud iam service-accounts add-iam-policy-binding vercel@$PROJECT.iam.gserviceaccount.com \
  --role=roles/iam.workloadIdentityUser \
  --member="principal://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/vercel/subject/$SUBJECT"

echo "GCP_WORKLOAD_PROVIDER=projects/$NUMBER/locations/global/workloadIdentityPools/vercel/providers/vercel"
echo "GCP_SERVICE_ACCOUNT=vercel@$PROJECT.iam.gserviceaccount.com"
```

Use "Allowed audiences" as above, not the default audience: the server sends the token that Vercel gives it as it is.

**The simple way**, when the steps above fail: a key file in `GCP_KEY`. It is a third secret that does not expire, so delete the file after you have copied it.

```sh
gcloud iam service-accounts keys create key.json --iam-account=vercel@$PROJECT.iam.gserviceaccount.com
tr -d '\n' < key.json    # the value of GCP_KEY
rm key.json
```

### 3. The Google console
In the same project, under "Google Auth Platform":

1. **Branding:** app name `Plainly`, a support email that readers can see (the contact group), home page `https://learnplainly.vercel.app`, privacy link `https://learnplainly.vercel.app/privacy`, terms link `https://learnplainly.vercel.app/terms`, authorised domain `learnplainly.vercel.app`, and your developer contact.
2. **Audience:** "External", and publish it "In production".
3. **Data access:** only `openid` and `email`.
4. **Clients:** a "Web application" client with the redirect address `https://learnplainly.vercel.app/api/auth/callback/google`. Copy the client id and the secret.

The two links work only after the first deploy with the keys.

### 4. Vercel
1. Settings → Environment Variables, for **Production only**: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_SECRET`, `GCP_PROJECT_ID`, `GCP_WORKLOAD_PROVIDER`, `GCP_SERVICE_ACCOUNT`, `VITE_CONTACT` and `CRON_SECRET`. Mark the secrets as sensitive.
2. Firewall → add a rate-limit rule for paths that start with `/api/`.
3. Settings → Data Preferences: choose "Opt-Out".
4. The region `bom1` and the daily clean-up are in `vercel.json` already.
5. Deploy again. Then sign in on two devices and check that progress arrives.

Read `/privacy` and `/terms` once before you share the site. They are not checked by a lawyer.

## A test site
Use a second Google Cloud project, a second client with its own redirect address, and set `LOGIN_ORIGIN` to the fixed address of the test site. The identity above allows only `environment:production`, so change the subject for a preview. A branch gets a preview only when `git.deploymentEnabled` in `vercel.json` has it with `true`.

## Switch it off
In Vercel, remove `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_SECRET`, `GCP_PROJECT_ID`, `GCP_WORKLOAD_PROVIDER`, `GCP_SERVICE_ACCOUNT` and `GCP_KEY`, and deploy again. The other keys can stay. Removing only some of them stops the build. Each reader keeps the progress in the browser. The accounts stay in Firestore until you delete the database.

## Rules for the code of `/api`
They are in `CLAUDE.md`.
