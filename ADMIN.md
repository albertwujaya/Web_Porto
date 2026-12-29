# Editing the portfolio

You need Node.js 20 or newer. The editor runs only on your computer and is never deployed.

1. Run `node edit.cjs` and open <http://127.0.0.1:4173>.
2. Edit a project and select **Save project**. This writes straight to `index.html`. Cover images go to `images/`.
3. Review the diff, commit `index.html` and `images/`, then push. Vercel deploys the push.

To undo a save, use Git. Stop the editor with Ctrl+C.

Run the tests with `node --test`. The link preview picture is `images/og.png`.
