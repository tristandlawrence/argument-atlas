# Setting up sign-in providers

The code for all five providers is in place. A provider is offered once its settings are in `backend/.env` and the API has restarted. No code change is needed.

## Until then

`npm run local` offers a test version of each provider without credentials, marked "(test)". Its page lets you choose what the provider sends back: a confirmed email, an unconfirmed one, none, or a cancelled sign-in. Everything after that page is the real code.

Test versions need `OAUTH_STUBS=true`, which `npm run local` sets. They never run in production, at any address other than `localhost`, or with `local:phone`.

## For every provider

1. Create an app in the provider's console.
2. Register this callback address, exactly:

   ```text
   <BETTER_AUTH_URL>/api/auth/callback/<provider>
   ```

   With `npm run local` that is `http://localhost:3000/api/auth/callback/google`, for example. The port changes if 3000 is taken. Add a second one for the hosted site.
3. Copy the names from `backend/.env.example` into `backend/.env` and fill them in. If one is missing, the API says which when it starts.
4. Sign in, sign out, sign in again, then link and unlink it from the account page.

Most providers ask for a public privacy policy before strangers can use the app, so publish that first. Use separate credentials for local testing and the hosted site.

## Each provider

Console rules change. These were checked in December 2026, except where marked.

| Provider | `<provider>` | Console | Watch for |
|---|---|---|---|
| Google | `google` | [Google Cloud](https://console.cloud.google.com/auth/clients) | Choose "Web application". Showing your name and logo takes [brand verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification) |
| Microsoft | `microsoft` | [Microsoft Entra](https://entra.microsoft.com) | [Needs an Azure account](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app). Choose "Any Entra ID Tenant + Personal Microsoft accounts". Secrets expire, so note the date (not checked) |
| Apple | `apple` | [Apple Developer](https://developer.apple.com/account/resources/identifiers/list/serviceId) | See below |
| Facebook | `facebook` | [Meta for Developers](https://developers.facebook.com/apps) | Before the public can use it, switch `email` and `public_profile` to [Advanced Access](https://developers.facebook.com/docs/graph-api/overview/access-levels) and put the app in Live mode. Meta may ask for business verification |
| Discord | `discord` | [Discord developers](https://discord.com/developers/applications) | Add the callback under OAuth2 (not checked) |

### Apple

Apple needs paid Developer Program membership, and does not accept `localhost` or plain `http` callbacks (neither checked). Use the test version locally, and the real one only on the hosted site.

1. Create an App ID with Sign in with Apple on, then a [Services ID](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web) linked to it. The Services ID is `APPLE_CLIENT_ID`.
2. Create a key with Sign in with Apple on, and download the `.p8` file. Its Key ID is `APPLE_KEY_ID`, and your Team ID is `APPLE_TEAM_ID`.
3. Put the file's text in `APPLE_PRIVATE_KEY` as one quoted line, with `\n` between its lines.

Apple has no fixed secret. The API signs a new one from the key each time, so nothing needs renewing.

## How accounts behave

- **Same email:** signing in with a provider joins the account that already has that email, if both sides have confirmed it. If either hasn't, the person signs in as usual and links the provider once from their account page. Otherwise someone could put another person's address on a provider account and get into theirs here.
- **Unconfirmed emails:** Microsoft, Facebook and Discord can send one, so a new account made that way has to confirm it by email first.

| Provider | Joins by matching email |
|---|---|
| Google, Apple | Yes |
| Discord | Yes, if they confirmed their email with Discord |
| Microsoft | Only if the token says the email is confirmed. Add the [optional claims](https://learn.microsoft.com/en-us/entra/identity-platform/optional-claims-reference) `verified_primary_email` and `verified_secondary_email` to the ID token to allow it. Microsoft's page doesn't say whether personal accounts get them, so test one |
| Facebook | No, it never says whether an email is confirmed. They link it once |

- **Provider tokens** are encrypted in the database. We use them only to find out who someone is.
