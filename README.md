# Johannes' Personal Website

Built on top of [codewithsadee/vcard-personal-portfolio](https://github.com/codewithsadee/vcard-personal-portfolio)

A SvelteKit app in [`app/`](app), prerendered to static files by `adapter-static` and
deployed to GitHub Pages by [`.github/workflows/pages.yml`](.github/workflows/pages.yml)
on every push to `main`.

## Repository layout

| Path                  | What lives there                                              |
| --------------------- | ------------------------------------------------------------- |
| `app/src/routes`      | Pages — the vCard homepage and the individual post pages       |
| `app/src/lib`         | Shared components (header, cards) and the post index           |
| `app/src/posts`       | Blog posts, one Markdown file per post                         |
| `app/static/blog`     | Images referenced by blog posts                                |
| `notes/`              | Working material that is not published (interview notes, …)    |

## Writing a blog post

See [Adding a blog post](notes/adding-a-blog-post.md).

## Developing

```bash
npm ci --prefix app
```

```bash
npm run dev --prefix app
```

## Updating the project screenshots

After restyling a side project, retake its card on the homepage and check the result:

```bash
npm run screenshots --prefix app
```

See [`app/scripts/screenshots.js`](app/scripts/screenshots.js) for shooting single projects
and the one-time browser install.
