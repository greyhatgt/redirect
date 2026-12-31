[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)
![Total Lines](https://img.shields.io/tokei/lines/github/nelsontky/gh-pages-url-shortener?color=green)
![GitHub stars](https://img.shields.io/github/stars/nelsontky/gh-pages-url-shortener?style=social)

# 🔗 GitHub Pages URL Shortener

This is a minimal URL shortener that can be entirely hosted on GitHub pages. It
does not need the maintenance of any servers or databases and can be hosted
entirely on GitHub for free!

[Yay! We got to the top of HN!](https://news.ycombinator.com/item?id=25110879)

<img src="https://i.imgur.com/ZfD7XGt.png" alt="Top of HN" width="240px">

And on GitHub trending!

<img src="https://i.imgur.com/OkYCSOx.png" alt="GitHub Trending" width="240px">

## 👨‍🏫 Demo

1. [nlsn.cf/1](https://nlsn.cf/1) should link to this repo.

1. To add a new short link, add an issue with the title being the link you want
   to shorten (including the `http(s)://`) to
   [https://github.com/nelsontky/gh-pages-url-shortener-db/issues](https://github.com/nelsontky/gh-pages-url-shortener-db/issues).

1. The newly created short url can be accessed via `nlsn.cf/{issue_number}`

## 🛠 Managing GreyHat links

Open [greyhatgt.org/redirect/manage](https://greyhatgt.org/redirect/manage) to
create links, filter them by campaign and download QR codes. Only links created
by the users in `ALLOWED_USERS` at the top of `links.js` work.

Each link is an open GitHub issue. The page fills in the issue for you:

- The title is the destination, 256 characters at most.
- The first line of the body is the slug.
- An optional line such as `campaign: fall-workshop` sets the campaign.

To change a link, edit its issue. To remove it, close the issue. If two links
have the same slug, the older one is used.

GitHub allows 60 lookups per hour from one IP address. Many people opening short
links on the same Wi-Fi can reach that limit.

Run the tests with `node --test`. `qrcode.js` is an unmodified copy of
[qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 2.0.4 (MIT).

## ☕️ Features

1. Unlike many URL shorteners, this one ~~does not need a database~~ uses a
   "database" in the form of GitHub issues and can be entirely hosted on GitHub
   pages.

1. There is no need for the pound symbol - short URLs look clean like this:
   `nlsn.cf/1` instead of looking like this: `nlsn.cf/#1`.

## 💡 How does this work?

_Thanks to @kidGodzilla for the pretty neat explanation
[here](https://github.com/nelsontky/gh-pages-url-shortener/issues/5#issuecomment-728040879)._

> 1. 404.html handles all requests
> 1. Small javascript snippet fetches a JSON representation of the GitHub issue
>    via the JSON API, and redirects to the issue title, as a URL.
> 1. Profit?

## 😎 This is so cool! How can I use this with my own domain?!

_Disclaimer: This method of creating a URL shortener is hacky and not meant to
be reliable. Do proceed at your own risk!_

1. Fork the repo before cloning your fork.
1. Set up GitHub pages for your forked repo.
   1. In your forked repo, **click the Settings tab** and scroll down to the
      GitHub Pages section.
   1. Then select the **main branch** source and click on the **Save** button.
   1. <img src="https://i.imgur.com/kjinFX9.png" alt="How to create GitHub page" height="176px">
1. If you are using your own domain:
   1. [Set your domain up for GitHub pages.](https://docs.github.com/en/free-pro-team@latest/github/working-with-github-pages/managing-a-custom-domain-for-your-github-pages-site#configuring-an-apex-domain)
   1. Change the URL in `CNAME` file to your domain.
1. If you are using GitHub page's default domain i.e. Something like
   `https://<username>.github.io/<repo-name>/`
   1. Delete the `CNAME` file.
   1. Change `var PATH_SEGMENTS_TO_SKIP = 0;` in `404.html` to
      `var PATH_SEGMENTS_TO_SKIP = 1;`.
      1. This is as GitHub domains have an additional path segment (the repo
         name) after the host name.
   1. Change the `/redirect/links.js` path in `404.html` to match where your
      site is served.
1. Create a new repo as a database. (Or you could use your forked repo)
   1. Update `ISSUES_API`, `NEW_ISSUE_URL`, `SHORT_BASE` and `ALLOWED_USERS` at
      the top of `links.js` accordingly afterwards.
      1. Format for `ISSUES_API`:
         `https://api.github.com/repos/{owner}/{repo}/issues`
1. Push your changes to your forked repo, and your low cost and cool as heck URL
   shortener will be ready for use!

## 🍴 Featured forks

To feature your fork here, edit this section and open a PR!

- [eexit.github.io/s](https://github.com/eexit/s) - Created a bash script that
  allows for shortening of URLs straight on the command line! Check out his
  script
  [here](https://github.com/nelsontky/gh-pages-url-shortener/issues/49#issue-745134937).
- [gh-short-url](https://github.com/mayandev/gh-short-url) - A npm command line
  tool that uses GitHub pages to convert short URLs.
