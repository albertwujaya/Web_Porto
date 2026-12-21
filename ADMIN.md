# Portfolio admin on Vercel

The public page is `index.html`. The build copies only that file into the static output. The server adds the editor to authenticated responses at `/admin`. The GitHub account allowed to sign in is **albertwujaya** (numeric ID 198240033). The integration does not request repository write access.

## One-time setup

1. In Vercel, import or select `albertwujaya/Web_Porto`. Use the repository root, the Other framework preset and the build settings from `vercel.json`. Choose one production domain. Use the same host in every step, including any www prefix.
2. [Register a GitHub OAuth app](https://github.com/settings/applications/new). Set its homepage to your production origin, for example `https://your-domain.example`. Set **Authorization callback URL** to that origin followed by `/api/admin`. Generate a client secret.
3. In Vercel, go to Project Settings → Environment Variables. Add the four values below to **Production**. Mark both secrets sensitive. Keep them out of Git, client code, chat and screenshots.

| Variable | Value |
| --- | --- |
| ADMIN_ORIGIN | Exact HTTPS origin, lowercase, with no trailing slash |
| GITHUB_CLIENT_ID | OAuth app client ID |
| GITHUB_CLIENT_SECRET | OAuth app client secret |
| SESSION_SECRET | An independent random secret. Generate locally using the command below. |

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

4. Deploy the commit containing index.html, build.cjs, vercel.json, api/admin.js and private/editor.html. Redeploy after changing environment variables. The public site still works without configuration. Admin access stays unavailable.
5. Open `/admin` on the production host. Sign in with GitHub. Verify the editor opens. Sign out and confirm the login screen returns. In a private window, confirm that `/private/editor.html` returns 404 and that the homepage has no edit button.

## Editing

Apply each change, then select **Download updated site**. Replace the repository's root index.html with that download. Review the diff and commit it to deploy the edits. The editor never pushes changes itself. Sign out after editing. Sessions last one hour. Unsaved drafts exist only in the open tab.

The public site contains the project data. If the repository is public, anyone can read its source, including the editor implementation. Signing in controls access to the hosted editor. Keep repository write permissions restricted. Only deploy through the Vercel configuration in this project. Do not serve the repository root as a static directory.

[GitHub OAuth flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) · [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json) · [Vercel environment variables](https://vercel.com/docs/environment-variables)
