# Nexus Gate shared authentication

ForgeFlow uses Nexus Gate as the Wajeeh Codes identity provider. ForgeFlow keeps its own users table and project data; the `nexus_user_id` column links a central identity to the existing local user row.

## Configuration

- Configure Nexus Gate's MySQL database, Google Web Client ID, and server-side `JWT_SECRET`.
- Set ForgeFlow backend `JWT_SECRET` to the exact same value as Nexus Gate's `JWT_SECRET`. It must be at least 32 characters. This integration currently verifies Nexus tokens with the existing ForgeFlow JWT secret setting.
- Set frontend `VITE_NEXUS_AUTH_API_URL` to the public Nexus Gate API origin, for example `https://nexusgate.wajeehcodes.com` if that is where the API is deployed.
- Set frontend `VITE_GOOGLE_CLIENT_ID` to the same public Google Web Client ID configured on Nexus Gate.
- Configure Nexus Gate `CORS_ORIGINS` with the exact ForgeFlow frontend origin and configure the same origin in Google OAuth authorized JavaScript origins.
- Use HTTPS in production. Never expose either JWT signing secret in a `VITE_` variable.

## Database migration

For an existing ForgeFlow database, run exactly once:

```sql
SOURCE backend/database/migrations/20261203_add_nexus_user_id.sql;
```

For a new database, the updated `backend/database/schema.sql` already includes the nullable unique mapping column.

## Existing account linking

When a central account signs in, ForgeFlow first looks up its Nexus user ID. If no mapping exists, it can link an existing ForgeFlow row with the same email only when Nexus Gate marks that email as verified. Google sign-in verifies the Google email and can link the matching existing row. Until password email verification is implemented in Nexus Gate, an unverified password-only account cannot claim an existing ForgeFlow account by email.

The original local user row, role, saved projects, versions, and generated ideas remain intact. New central accounts receive a new local shadow user row. Local password login and registration endpoints now return HTTP 410 because credential management belongs to Nexus Gate. Existing local tokens are still accepted temporarily for compatibility, but the frontend no longer creates them.

## Deployment order

1. Review and merge the Nexus Gate PR only after configuring and testing its API.
2. Apply the ForgeFlow migration.
3. Deploy ForgeFlow backend with the shared JWT secret and frontend with the public Nexus URL and Google Client ID.
4. Confirm existing users can sign in using the verified Google identity whose email matches their existing ForgeFlow account.
