# Contributing

## No human-written code

**We do not accept code written by people.** All code in a pull request, tests included, has to be written by an AI agent. This
also goes for small fixes and edits by hand to what an agent wrote. Pull requests with human-written code are closed.

You are still welcome. Your part is to decide what should change, tell your agent, try the result and answer the review. Bug
reports and ideas can be written by hand.

## Pull requests

- Name the model and the tool that wrote the code in the description, such as `Model used: Claude Opus 5.6 in Claude Code`.
  A pull request without it is closed automatically, and opens again when you add it.
- Say what was wrong or missing, what changed, and how it was checked.
- Run `npm run typecheck` and `npm test`. The [README](README.md#development) explains both.
- Add a test for a new rule. If a site's button is missed or wrongly taken, add its name to the tests. Prefer a general rule
  over an exception for one site.
- Keep the security rules: only a real click or key press starts a recording, pages never get the token, no analytics, no
  network requests and no new permission without a good reason.
- Do not put anything from a real account into the test pages, such as chats, names or email addresses.

`main` only takes squash merges from pull requests.
