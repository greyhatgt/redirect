/**
 * Configuration goes here
 */
// Format: https://api.github.com/repos/{owner}/{repo}/issues
var ISSUES_API = "https://api.github.com/repos/greyhatgt/redirect/issues";
var NEW_ISSUE_URL = "https://github.com/greyhatgt/redirect/issues/new";
var SHORT_BASE = "https://greyhatgt.org/redirect/";
// List of allowed GitHub usernames (will only redirect for issues by these users)
var ALLOWED_USERS = ["SpiritSeal", "Caljorb", "nash-pillai", "Jayden-Richmond"];

/**
 * A link is a GitHub issue:
 *   title             destination URL
 *   body, first line  slug
 *   body, later line  "campaign: <name>" (optional)
 */

var PAGE_SIZE = 100;
// GitHub Pages serves these paths itself, so 404.html never sees them
var RESERVED_SLUGS = ["index", "manage"];
var MAX_SLUG_LENGTH = 64;
// GitHub's limit on issue titles
var MAX_URL_LENGTH = 256;

// Matches what 404.html treats as an issue number, including "1e3" and "0x10"
function isNumeric(text) {
	return !isNaN(text);
}

function isUrl(text) {
	if (!/^https?:\/\/\S+$/i.test(text)) return false;
	try {
		return new URL(text).hostname.includes(".");
	} catch (e) {
		return false;
	}
}

// Returns null for anything that is not a working link, such as feature requests and PRs
function parseLink(issue) {
	var url = issue.title.trim();
	if (issue.pull_request || !ALLOWED_USERS.includes(issue.user.login) || !isUrl(url)) return null;
	var body = issue.body || "";
	var campaign = body.match(/^campaign:[ \t]*(\S.*)$/im);
	return {
		number: issue.number,
		url: url,
		slug: body.split("\n")[0].trim(),
		campaign: campaign ? campaign[1].trim() : "",
		author: issue.user.login,
		editUrl: issue.html_url
	};
}

async function fetchJson(url, options) {
	var response = await fetch(url, options);
	if (response.status === 404 || response.status === 410) return null;
	if (response.status === 403 || response.status === 429) {
		throw new Error("GitHub is limiting requests from this network. Try again later.");
	}
	if (!response.ok) throw new Error("GitHub returned an error (" + response.status + "). Try again later.");
	return response.json();
}

// Oldest first, so a newer issue can never take over a slug that is already in use
async function* linkPages(options) {
	for (var page = 1; ; page++) {
		var issues = await fetchJson(ISSUES_API + "?state=open&sort=created&direction=asc&per_page=" +
			PAGE_SIZE + "&page=" + page, options);
		if (!issues) throw new Error("The link list was not found on GitHub.");
		yield issues.map(parseLink).filter(Boolean);
		if (issues.length < PAGE_SIZE) return;
	}
}

async function findLink(keyword) {
	if (isNumeric(keyword)) {
		var issue = await fetchJson(ISSUES_API + "/" + keyword);
		return issue && parseLink(issue);
	}
	for await (var links of linkPages()) {
		var match = links.find(function (link) { return link.slug === keyword; });
		if (match) return match;
	}
	return null;
}

async function loadLinks() {
	var all = [];
	// Skip the browser cache so a link created a moment ago shows up on refresh
	for await (var links of linkPages({ cache: "no-cache" })) all = all.concat(links);
	return all;
}

function toSlug(text) {
	return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Returns a message, or "" when the slug can be used alongside the given links
function slugError(slug, links) {
	if (!slug) return "The slug is missing.";
	if (slug !== toSlug(slug)) return "Use lowercase letters, digits and single hyphens.";
	if (slug.length > MAX_SLUG_LENGTH) return "Use " + MAX_SLUG_LENGTH + " characters or fewer.";
	if (isNumeric(slug)) return "Slugs that look like a number open that issue number instead. Add a word.";
	if (RESERVED_SLUGS.includes(slug)) return "The site uses this name for a page.";
	if (links.some(function (link) { return link.slug === slug; })) return "Another link already uses this slug.";
	return "";
}

function randomSlug(links) {
	// No i, l, o, 0 or 1, which are easy to misread on a flyer
	var alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
	do {
		var slug = "";
		while (slug.length < 6) slug += alphabet[Math.floor(Math.random() * alphabet.length)];
	} while (slugError(slug, links));
	return slug;
}

function newIssueUrl(url, slug, campaign) {
	var body = slug + (campaign ? "\ncampaign: " + campaign : "");
	return NEW_ISSUE_URL + "?" + new URLSearchParams({ title: url, body: body });
}

// Lets links.test.js load this file in Node
if (typeof module !== "undefined") {
	module.exports = { isUrl, parseLink, findLink, loadLinks, toSlug, slugError, randomSlug, newIssueUrl };
}
